import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { Mascot } from "@/components/game/Mascot";
import { BuyPremiumButton } from "@/components/premium/BuyPremiumButton";
import { PromoCodeForm } from "@/components/premium/PromoCodeForm";
import { requireProfile } from "@/lib/auth/session";
import { fr } from "@/lib/i18n/fr";
import { isGeniusPayConfigured } from "@/lib/payments/geniuspay";
import { PREMIUM_PRICE } from "@/lib/payments/premium";

const t = fr.upgrade;

export const metadata: Metadata = { title: t.title };

/** Hopi Premium : paiement unique (GeniusPay) qui débloque à vie les cours payants. */
export default function UpgradePage() {
  return (
    <main className="mx-auto flex w-full app-width flex-1 flex-col items-center gap-6 px-4 py-8 text-center">
      <Mascot mood="proud" size={140} />
      <h1 className="font-display text-3xl font-bold">{t.title}</h1>
      <p className="text-base-content/70">{t.intro}</p>

      <ul className="grid w-full gap-2 text-left md:grid-cols-2">
        {t.perks.map((perk) => (
          <li
            key={perk}
            className="flex items-center gap-3 rounded-box border-2 border-base-300 p-3"
          >
            <Sparkles className="size-5 shrink-0 text-warning" aria-hidden />
            {perk}
          </li>
        ))}
      </ul>

      <Suspense fallback={<div className="h-48 w-full skeleton" />}>
        <Offer />
      </Suspense>
    </main>
  );
}

/** Prix et bouton d'achat, ou confirmation si le compte est déjà Premium. */
async function Offer() {
  const profile = await requireProfile();
  const premium = profile.plan === "premium";

  return (
    <>
      {premium ? (
        <div role="status" className="alert w-full alert-success">
          <Sparkles className="size-5" aria-hidden />
          <span>{t.active}</span>
        </div>
      ) : (
        <>
          <section className="flex w-full flex-col items-center gap-3 rounded-box border-2 border-warning bg-warning/10 p-4">
            <p>
              <span className="font-display text-3xl font-bold">{t.price(PREMIUM_PRICE)}</span>
              <br />
              <span className="text-sm text-base-content/70">{t.once}</span>
            </p>
            {isGeniusPayConfigured() ? (
              <BuyPremiumButton />
            ) : (
              <p className="text-sm text-base-content/70">{t.unavailable}</p>
            )}
            <p className="flex items-center gap-2 text-xs text-base-content/60">
              <Lock className="size-4 shrink-0" aria-hidden /> {t.secure}
            </p>
          </section>
          <PromoCodeForm />
        </>
      )}

      <Link href={premium ? "/learn" : "/settings"} className="btn btn-ghost">
        {premium ? t.result.continue : t.back}
      </Link>
    </>
  );
}
