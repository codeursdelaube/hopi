import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChristmasBanner } from "./ChristmasTree";
import { Mascot } from "./Mascot";

afterEach(() => {
  vi.useRealTimers();
});

function at(date: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(date));
}

describe("décor de Noël", () => {
  it("pendant les fêtes : bandeau avec le sapin, et Hopi porte son bonnet", () => {
    at("2026-12-20T12:00:00");
    render(
      <>
        <ChristmasBanner />
        <Mascot />
      </>,
    );
    expect(screen.getByRole("region", { name: "Joyeuses fêtes !" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Sapin de Noël décoré" })).toBeTruthy();
    expect(screen.getByTestId("santa-hat")).toBeTruthy();
  });

  it("le reste de l'année : ni bandeau ni bonnet", () => {
    at("2026-10-15T12:00:00");
    const { container } = render(
      <>
        <ChristmasBanner />
        <Mascot />
      </>,
    );
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.queryByTestId("santa-hat")).toBeNull();
    expect(container.querySelector("[data-christmas]")).toBeNull();
  });
});
