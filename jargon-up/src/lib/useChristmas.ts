"use client";

import { useSyncExternalStore } from "react";
import { isChristmasSeason } from "@/lib/season";

const subscribeNever = () => () => {};

/**
 * Vrai pendant les fêtes, d'après l'horloge de l'appareil. Toujours faux dans le HTML du serveur :
 * les pages sont préparées à l'avance et ne connaissent pas la date du visiteur.
 */
export function useChristmas(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => isChristmasSeason(new Date()),
    () => false,
  );
}
