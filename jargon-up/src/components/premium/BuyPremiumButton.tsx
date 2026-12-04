"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crown } from "lucide-react";
import { startCheckout } from "@/app/(app)/upgrade/actions";
import { fr } from "@/lib/i18n/fr";

const t = fr.upgrade;

const ERRORS = {
  unavailable: t.unavailable,
  in_progress: t.inProgress,
  too_many: t.tooMany,
  error: t.error,
} as const;

/** Achat de Hopi Premium : ouvre la page de paiement GeniusPay (mobile money ou carte). */
export function BuyPremiumButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function buy() {
    setError(null);
    startTransition(async () => {
      // En cas de succès, le serveur redirige vers GeniusPay : on ne revient ici qu'en cas d'échec.
      const result = await startCheckout();
      if (result.reason === "already") router.refresh();
      else setError(ERRORS[result.reason]);
    });
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button
        type="button"
        onClick={buy}
        disabled={pending}
        className="btn w-full btn-pop btn-lg btn-warning"
      >
        {pending ? (
          <>
            <span className="loading loading-sm loading-spinner" aria-hidden />
            {t.redirecting}
          </>
        ) : (
          <>
            <Crown className="size-5" aria-hidden /> {t.buy}
          </>
        )}
      </button>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
