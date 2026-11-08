import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const destroyRoom = vi.fn();
const refresh = vi.fn();
vi.mock("@/app/salle/actions", () => ({
  destroyRoom: (...args: unknown[]) => destroyRoom(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const { DestroyRoomButton } = await import("./DestroyRoomButton");

function askToDestroy() {
  render(<DestroyRoomButton roomId="room-1" />);
  fireEvent.click(screen.getByRole("button", { name: /Détruire la salle/ }));
}

describe("DestroyRoomButton", () => {
  beforeEach(() => {
    destroyRoom.mockReset();
    refresh.mockReset();
  });

  it("demande confirmation ; « Annuler » ne détruit rien", () => {
    askToDestroy();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(destroyRoom).not.toHaveBeenCalled();
  });

  it("« Oui, détruire » détruit cette salle", async () => {
    destroyRoom.mockResolvedValue({ ok: false, reason: "error" });
    askToDestroy();
    fireEvent.click(screen.getByRole("button", { name: /Oui, détruire/ }));
    await waitFor(() => expect(destroyRoom).toHaveBeenCalledWith("room-1"));
  });

  it("partie lancée entre-temps : message clair et page relue", async () => {
    destroyRoom.mockResolvedValue({ ok: false, reason: "too_late" });
    askToDestroy();
    fireEvent.click(screen.getByRole("button", { name: /Oui, détruire/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("déjà commencé");
    expect(refresh).toHaveBeenCalled();
  });

  it("erreur : message affiché, la page reste en place", async () => {
    destroyRoom.mockResolvedValue({ ok: false, reason: "error" });
    askToDestroy();
    fireEvent.click(screen.getByRole("button", { name: /Oui, détruire/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("Réessaie");
    expect(refresh).not.toHaveBeenCalled();
  });
});
