import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { Mascot } from "@/components/game/Mascot";
import { requireProfile } from "@/lib/auth/session";
import { fr } from "@/lib/i18n/fr";
import type { PaymentOutcome } from "@/lib/payments/premium";
import { syncPayment } from "@/lib/payments/sync";
import { createAdminClient } from "@/lib/supabase/admin";

const t = fr.upgrade.result;

export const metadata: Metadata = { title: fr.upgrade.title };

/**
 * Retour depuis GeniusPay (succès comme échec). Le résultat affiché vient TOUJOURS de l'API
 * GeniusPay, relue côté serveur : modifier l'URL de retour ne débloque rien.
 */
export default function PaymentReturnPage({ searchParams }: PageProps<"/upgrade/retour">) {
  return (
    <Suspense fallback={<Checking />}>
      <PaymentResult searchParams={searchParams} />
    </Suspense>
  );
}

function Checking() {
  return (
    <main className="mx-auto flex w-full app-width flex-1 flex-col items-center justify-center gap-4 px-4 py-8">
      <span className="loading loading-lg loading-spinner text-primary" aria-label={t.checking} />
    </main>
  );
}

async function PaymentResult({ searchParams }: Pick<PageProps<"/upgrade/retour">, "searchParams">) {
  const { paiement } = await searchParams;
  const profile = await requireProfile();
  const id = z.uuid().safeParse(paiement);

  const payment = id.success
    ? (
        await createAdminClient()
          .from("payments")
          .select("reference, amount, status")
          .eq("id", id.data)
          .eq("user_id", profile.id)
          .maybeSingle()
      ).data
    : null;
  if (!payment) return <Result mood="sad" title={t.notFoundTitle} text={t.notFoundText} />;

  let outcome: PaymentOutcome | "error";
  try {
    outcome = await syncPayment(payment);
  } catch (error) {
    console.error("Vérification du paiement :", error);
    outcome = "error";
  }

  switch (outcome) {
    case "completed":
      return (
        <Result mood="proud" title={t.successTitle} text={t.successText}>
          <Link href="/learn" className="btn btn-pop btn-primary">
            {t.continue}
          </Link>
        </Result>
      );
    case "failed":
      return (
        <Result mood="sad" title={t.failedTitle} text={t.failedText}>
          <Link href="/upgrade" className="btn btn-pop btn-warning">
            {t.retry}
          </Link>
        </Result>
      );
    default:
      return (
        <Result
          mood="neutral"
          title={t.pendingTitle}
          text={outcome === "error" ? t.checkError : t.pendingText}
        >
          <Link href={`/upgrade/retour?paiement=${id.data}`} className="btn btn-pop btn-primary">
            {t.refresh}
          </Link>
        </Result>
      );
  }
}

function Result({
  mood,
  title,
  text,
  children,
}: {
  mood: "proud" | "sad" | "neutral";
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full app-width flex-1 flex-col items-center justify-center gap-4 px-4 py-8 text-center">
      <Mascot mood={mood} size={140} />
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      <p className="text-base-content/70">{text}</p>
      {children}
    </main>
  );
}
