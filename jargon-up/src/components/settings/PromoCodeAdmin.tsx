"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Power, TicketPercent, Trash2 } from "lucide-react";
import {
  createPromoCode,
  deletePromoCode,
  togglePromoCode,
  type PromoCodeRow,
} from "@/app/(app)/settings/promo-actions";
import { fr } from "@/lib/i18n/fr";
import { PROMO_VALIDITY_OPTIONS, promoCodeStatus, type PromoStatus } from "@/lib/payments/promo";

const t = fr.settings.promoAdmin;

const STATUS_BADGE: Record<PromoStatus, string> = {
  active: "badge-success",
  inactive: "badge-neutral",
  expired: "badge-warning",
  exhausted: "badge-error",
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function PromoCodeAdmin({ initialCodes }: { initialCodes: PromoCodeRow[] }) {
  const [codes, setCodes] = useState<PromoCodeRow[]>(initialCodes);
  const [customCode, setCustomCode] = useState("");
  const [maxUses, setMaxUses] = useState(10);
  const [validityDays, setValidityDays] = useState<number>(7);
  const [error, setError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedCode(null);
    startTransition(async () => {
      const result = await createPromoCode({
        customCode: customCode || undefined,
        maxUses,
        validityDays,
      });
      if (!result.ok) {
        setError(t.errors[result.reason]);
        return;
      }
      setCodes((prev) => [result.promo, ...prev]);
      setCreatedCode(result.promo.code);
      setCustomCode("");
    });
  }

  function handleToggle(promo: PromoCodeRow) {
    setError(null);
    startTransition(async () => {
      const next = !promo.is_active;
      const result = await togglePromoCode(promo.id, next);
      if (!result.ok) {
        setError(t.errors.error);
        return;
      }
      setCodes((prev) => prev.map((c) => (c.id === promo.id ? { ...c, is_active: next } : c)));
    });
  }

  function handleDelete(promo: PromoCodeRow) {
    if (!window.confirm(t.confirmDelete(promo.code))) return;
    setError(null);
    startTransition(async () => {
      const result = await deletePromoCode(promo.id);
      if (!result.ok) {
        setError(t.errors.error);
        return;
      }
      setCodes((prev) => prev.filter((c) => c.id !== promo.id));
    });
  }

  async function handleCopy(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      // Presse-papiers indisponible (navigateur non HTTPS ou permission refusée).
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-box border-2 border-primary/40 bg-primary/5 p-4">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <TicketPercent className="size-5 text-primary" aria-hidden />
          {t.title}
        </h2>
        <p className="text-sm text-base-content/70">{t.hint}</p>
      </div>

      <form onSubmit={handleCreate} className="flex flex-col gap-3">
        <label className="form-control w-full gap-1">
          <span className="label-text text-sm font-medium">{t.customCode}</span>
          <input
            type="text"
            value={customCode}
            onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
            placeholder={t.customPlaceholder}
            maxLength={32}
            className="input-bordered input w-full font-mono uppercase"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="form-control w-full gap-1">
            <span className="label-text text-sm font-medium">{t.maxUses}</span>
            <input
              type="number"
              min={1}
              max={10000}
              required
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className="input-bordered input w-full"
            />
          </label>

          <label className="form-control w-full gap-1">
            <span className="label-text text-sm font-medium">{t.validity}</span>
            <select
              value={validityDays}
              onChange={(e) => setValidityDays(Number(e.target.value))}
              className="select-bordered select w-full"
            >
              {PROMO_VALIDITY_OPTIONS.map((days) => (
                <option key={days} value={days}>
                  {t.durations[days] ?? `${days} j`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button type="submit" disabled={pending} className="btn w-full btn-primary">
          {pending ? t.creating : t.create}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      {createdCode && (
        <div role="status" className="alert flex items-center justify-between gap-2 alert-success">
          <span className="font-mono text-sm font-bold">{t.created(createdCode)}</span>
          <button
            type="button"
            onClick={() => handleCopy(createdCode, "new")}
            className="btn btn-ghost btn-sm"
          >
            {copiedId === "new" ? (
              <>
                <Check className="size-4" aria-hidden /> {t.copied}
              </>
            ) : (
              <>
                <Copy className="size-4" aria-hidden /> {t.copy}
              </>
            )}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {codes.length === 0 ? (
          <p className="text-sm text-base-content/60">{t.empty}</p>
        ) : (
          codes.map((promo) => {
            const status = promoCodeStatus(promo);
            return (
              <div
                key={promo.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-box border border-base-300 bg-base-100 p-3"
              >
                <div className="flex flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">{promo.code}</span>
                    <span className={`badge badge-sm ${STATUS_BADGE[status]}`}>
                      {t.status[status]}
                    </span>
                  </div>
                  <span className="text-xs text-base-content/70">
                    {t.uses(promo.used_count, promo.max_uses)} · {t.expiresOn(formatDate(promo.expires_at))}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(promo.code, promo.id)}
                    aria-label={t.copy}
                    title={copiedId === promo.id ? t.copied : t.copy}
                    className="btn btn-square btn-ghost btn-sm"
                  >
                    {copiedId === promo.id ? (
                      <Check className="size-4 text-success" aria-hidden />
                    ) : (
                      <Copy className="size-4" aria-hidden />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggle(promo)}
                    disabled={pending}
                    aria-label={promo.is_active ? t.deactivate : t.activate}
                    title={promo.is_active ? t.deactivate : t.activate}
                    className="btn btn-square btn-ghost btn-sm"
                  >
                    <Power
                      className={`size-4 ${promo.is_active ? "text-success" : "text-base-content/40"}`}
                      aria-hidden
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(promo)}
                    disabled={pending}
                    aria-label={t.delete}
                    title={t.delete}
                    className="btn btn-square btn-ghost btn-sm text-error"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
