"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { destroyRoom } from "@/app/salle/actions";
import { fr } from "@/lib/i18n/fr";

const t = fr.room;

/** « Détruire la salle », réservé à l'hôte, avec une confirmation sur place. */
export function DestroyRoomButton({ roomId }: { roomId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function destroy() {
    setError(null);
    startTransition(async () => {
      // En cas de succès, le serveur renvoie directement vers le classement.
      const result = await destroyRoom(roomId);
      if (result.reason === "too_late") {
        setError(t.destroyTooLate);
        router.refresh();
      } else {
        setError(t.destroyError);
      }
    });
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="btn w-full btn-ghost text-error"
      >
        <Trash2 className="size-5" aria-hidden /> {t.destroy}
      </button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-label={t.destroy}
      className="flex flex-col gap-2 rounded-box border-2 border-error/40 bg-error/5 p-3 text-left"
    >
      <p className="text-sm">{t.destroyConfirm}</p>
      <div className="flex gap-2">
        <button type="button" onClick={destroy} disabled={pending} className="btn btn-error btn-sm">
          {pending ? (
            <span className="loading loading-xs loading-spinner" aria-hidden />
          ) : (
            <Trash2 className="size-4" aria-hidden />
          )}
          {t.destroyYes}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={pending}
          className="btn btn-ghost btn-sm"
        >
          {t.clearNo}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
