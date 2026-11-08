import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/learn";
const markChampionCelebrated = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/app/actions/champion", () => ({
  markChampionCelebrated: (...args: unknown[]) => markChampionCelebrated(...args),
}));

const { ChampionCelebration } = await import("./ChampionCelebration");

function renderIt() {
  return render(
    <ChampionCelebration
      name="Koffi Adokou"
      firstName="Koffi"
      weeklyXp={420}
      weekStart="2026-11-02"
      soundEnabled={false}
    />,
  );
}

describe("ChampionCelebration", () => {
  beforeEach(() => {
    pathname = "/learn";
    markChampionCelebrated.mockReset();
    markChampionCelebrated.mockResolvedValue({ ok: true });
  });

  it("présente la carte : nom, XP de la semaine et titre", () => {
    renderIt();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Koffi/ })).toBeTruthy();
    const card = screen.getByRole("article");
    expect(card.getAttribute("aria-label")).toBe(
      "Maître Hopi de la semaine : Koffi Adokou, 420 XP, Semaine du 2 au 8 novembre 2026",
    );
    expect(card.textContent).toContain("Koffi Adokou");
  });

  it("n'est marquée comme vue qu'à la fermeture", async () => {
    renderIt();
    expect(markChampionCelebrated).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(markChampionCelebrated).toHaveBeenCalledWith("2026-11-02"));
  });

  it("n'interrompt pas une leçon en cours", () => {
    pathname = "/lesson/abc";
    renderIt();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(markChampionCelebrated).not.toHaveBeenCalled();
  });
});
