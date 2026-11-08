import { beforeEach, describe, expect, it, vi } from "vitest";

const ROOM_ID = "11111111-1111-4111-8111-111111111111";

const filters: [string, string, unknown][] = [];
let deleted: { data: { id: string }[] | null; error: { message: string } | null };

const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const revalidatePath = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (path: string) => revalidatePath(path) }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("@/lib/auth/session", () => ({
  requireProfile: async () => ({ id: "hote" }),
}));
vi.mock("@/lib/game/engine", () => ({ awardXp: vi.fn(), xpEarnedToday: vi.fn() }));
vi.mock("@/lib/rooms/load", () => ({ historyRoomIds: vi.fn(), lessonsWithTerms: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => {
    const query = {
      delete: () => query,
      eq: (column: string, value: unknown) => {
        filters.push(["eq", column, value]);
        return query;
      },
      is: (column: string, value: unknown) => {
        filters.push(["is", column, value]);
        return query;
      },
      select: async () => deleted,
    };
    return { from: () => query };
  },
}));

const { destroyRoom } = await import("./actions");

describe("destroyRoom", () => {
  beforeEach(() => {
    filters.length = 0;
    redirect.mockClear();
    revalidatePath.mockClear();
    deleted = { data: [{ id: ROOM_ID }], error: null };
  });

  it("ne supprime que la salle de l'hôte, et seulement si elle n'est pas lancée", async () => {
    await expect(destroyRoom(ROOM_ID)).rejects.toThrow("REDIRECT:/leaderboard");
    expect(filters).toEqual([
      ["eq", "id", ROOM_ID],
      ["eq", "creator_id", "hote"],
      ["is", "started_at", null],
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/leaderboard");
  });

  it("partie déjà lancée ou salle d'un autre : rien n'est supprimé, pas de redirection", async () => {
    deleted = { data: [], error: null };
    expect(await destroyRoom(ROOM_ID)).toEqual({ ok: false, reason: "too_late" });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("identifiant invalide : refusé sans toucher à la base", async () => {
    expect(await destroyRoom("pas-un-uuid")).toEqual({ ok: false, reason: "error" });
    expect(filters).toEqual([]);
  });

  it("erreur de la base : signalée, pas de redirection", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    deleted = { data: null, error: { message: "panne" } };
    expect(await destroyRoom(ROOM_ID)).toEqual({ ok: false, reason: "error" });
    expect(redirect).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
