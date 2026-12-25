import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { InstallButton } from "@/components/pwa/InstallButton";
import { DeleteAccount } from "@/components/settings/DeleteAccount";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { PromoCodeAdmin } from "@/components/settings/PromoCodeAdmin";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { getPromoAdminUser } from "@/lib/auth/promo-admin";
import { requireProfile } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { DAILY_GOALS, type DailyGoal } from "@/lib/learn/options";
import { fr } from "@/lib/i18n/fr";
import { Settings, Sparkles } from "lucide-react";

const t = fr.settings;

export const metadata: Metadata = { title: t.title };

export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-6 md:max-w-xl">
      <h1 className="flex items-center gap-2 font-display text-3xl font-bold">
        <Settings className="size-8 text-primary" aria-hidden /> {t.title}
      </h1>

      <Suspense fallback={<div className="h-96 w-full skeleton" />}>
        <SettingsLoader />
      </Suspense>

      <Suspense fallback={<div className="h-28 w-full skeleton" />}>
        <NotificationsLoader />
      </Suspense>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">{t.field}</h2>
        <Link href="/onboarding" className="btn btn-outline">
          {t.changeField}
        </Link>
      </section>

      <InstallButton />

      <Suspense fallback={null}>
        <PromoAdminLoader />
      </Suspense>

      <section className="flex flex-col gap-2 rounded-box border-2 border-warning bg-warning/10 p-4">
        <h2 className="font-display text-xl font-bold">
          <Sparkles className="mr-1 inline size-5 text-warning" aria-hidden />
          {t.premium}
        </h2>
        <p className="text-sm">{t.premiumText}</p>
        <Link href="/upgrade" className="btn self-start btn-sm btn-warning">
          {t.premiumCta}
        </Link>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">{t.account}</h2>
        <form action="/auth/signout" method="post">
          <button type="submit" className="btn w-full btn-outline btn-error">
            {fr.auth.signOut}
          </button>
        </form>
        <DeleteAccount />
        <nav className="flex justify-center gap-4 pt-2 text-sm">
          <Link href="/cgu" className="link link-hover">
            {fr.legal.terms}
          </Link>
          <Link href="/confidentialite" className="link link-hover">
            {fr.legal.privacy}
          </Link>
        </nav>
      </section>
    </main>
  );
}

async function SettingsLoader() {
  const profile = await requireProfile();
  const goal = (DAILY_GOALS as readonly number[]).includes(profile.daily_goal_xp)
    ? (profile.daily_goal_xp as DailyGoal)
    : 20;

  return (
    <SettingsForm
      initial={{
        displayName: profile.display_name ?? "",
        dailyGoal: goal,
        level: profile.level,
        soundEnabled: profile.sound_enabled,
      }}
    />
  );
}

async function PromoAdminLoader() {
  const adminUser = await getPromoAdminUser();
  if (!adminUser) return null;

  const { data, error } = await createAdminClient()
    .from("promo_codes")
    .select("id, code, max_uses, used_count, expires_at, is_active, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Lecture codes promo :", error);
    return null;
  }

  return <PromoCodeAdmin initialCodes={data ?? []} />;
}

async function NotificationsLoader() {
  const profile = await requireProfile();
  const supabase = await createClient();
  // Si les migrations des notifications ne sont pas encore appliquées, les colonnes n'existent
  // pas : on affiche un message au lieu de casser la page.
  const { data, error } = await supabase
    .from("profiles")
    .select("notify_word_of_day, notify_reviews, reminder_hours")
    .eq("id", profile.id)
    .single();

  return (
    <NotificationSettings
      initialPrefs={
        error || !data
          ? null
          : {
              word: data.notify_word_of_day,
              reviews: data.notify_reviews,
              hours: data.reminder_hours,
            }
      }
    />
  );
}
