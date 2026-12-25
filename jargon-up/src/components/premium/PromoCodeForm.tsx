"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TicketPercent } from "lucide-react";
import { redeemPromoCode } from "@/app/(app)/upgrade/promo-actions";
import { fr } from "@/lib/i18n/fr";

const t = fr.upgrade.promo;

/** Champ de code promo sur la page d'activation de Hopi Premium. */
export function PromoCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setError(null);
    setSuccess(false);
    startTransition(async () => {
      const result = await redeemPromoCode(code);
      if (result.ok) {
        setSuccess(true);
        setCode("");
        router.refresh();
        return;
      }
      if (result.reason === "already_premium") router.refresh();
      setError(t.errors[result.reason]);
    });
  }

  return (
    <section className="flex w-full flex-col gap-2 rounded-box border-2 border-base-300 bg-base-100 p-4 text-left">
      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <TicketPercent className="size-5 text-primary" aria-hidden />
        {t.title}
      </h2>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t.placeholder}
          maxLength={32}
          autoComplete="off"
          aria-label={t.title}
          className="input-bordered input min-w-0 flex-1 font-mono uppercase"
        />
        <button type="submit" disabled={pending || !code.trim()} className="btn btn-primary">
          {pending ? t.checking : t.apply}
        </button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-sm font-medium text-success">
          {t.success}
        </p>
      )}
    </section>
  );
}
