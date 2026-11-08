"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { usePathname } from "next/navigation";
import * as m from "motion/react-m";
import { useReducedMotion } from "motion/react";
import { Crown } from "lucide-react";
import { markChampionCelebrated } from "@/app/actions/champion";
import { ChampionCard } from "@/components/champion/ChampionCard";
import { Confetti } from "@/components/game/Confetti";
import { ShareButton } from "@/components/share/ShareDialog";
import { playSound } from "@/lib/sound";
import { fr } from "@/lib/i18n/fr";

const t = fr.champion;

/** Pas d'interruption pendant une leçon ou une révision : la fête attend la fin. */
const QUIET_PATHS = ["/lesson", "/review"];

// Déroulé (secondes) : couronne, carte retournée, compteur d'XP, reflet doré, boutons.
const CROWN_AT = 0.2;
const CARD_AT = 0.9;
const COUNT_AT_MS = 1400;
const COUNT_DURATION_MS = 1400;
const SHINE_AT_MS = 2500;
const ACTIONS_AT_MS = 2800;
/** Une pluie de confettis à l'arrivée de la carte, une autre à la fin du compteur. */
const CONFETTI_AT_MS = [1100, 2900];

type Props = {
  name: string | null;
  firstName: string;
  weeklyXp: number;
  weekStart: string;
  soundEnabled: boolean;
};

const subscribeNever = () => () => {};

/** Le champion ne voit l'animation qu'une fois : elle revient seulement s'il ne l'a pas fermée. */
export function ChampionCelebration(props: Props) {
  const pathname = usePathname();
  const [closed, setClosed] = useState(false);
  // Rien dans le HTML du serveur : la carte apparaîtrait terminée avant de s'animer.
  const inBrowser = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const quiet = QUIET_PATHS.some((p) => pathname.startsWith(p));
  if (!inBrowser || closed || quiet) return null;
  return <Show {...props} onClose={() => setClosed(true)} />;
}

function Show({
  name,
  firstName,
  weeklyXp,
  weekStart,
  soundEnabled,
  onClose,
}: Props & { onClose: () => void }) {
  const reduce = useReducedMotion();
  const [shownXp, setShownXp] = useState(0);
  const [burst, setBurst] = useState(0);
  const [shining, setShining] = useState(false);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const timers = CONFETTI_AT_MS.map((delay, i) =>
      window.setTimeout(() => {
        setBurst(i + 1);
        if (i === 0) playSound("complete", soundEnabled);
      }, delay),
    );
    timers.push(
      window.setTimeout(() => setShining(true), SHINE_AT_MS),
      window.setTimeout(() => setActionsVisible(true), ACTIONS_AT_MS),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [soundEnabled]);

  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    let startTime: number | undefined;
    const step = (time: number) => {
      startTime ??= time;
      const progress = Math.min(1, (time - startTime) / COUNT_DURATION_MS);
      setShownXp(Math.round(weeklyXp * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(step);
    }, COUNT_AT_MS);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [reduce, weeklyXp]);

  function close() {
    onClose();
    startTransition(async () => {
      await markChampionCelebrated(weekStart);
    });
  }

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="champion-title"
      data-celebration
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 flex flex-col items-center overflow-x-hidden overflow-y-auto overscroll-contain bg-[#120d2b] px-4 py-6 text-center text-white"
    >
      {/* Rayons dorés qui tournent derrière la carte. */}
      <m.div
        aria-hidden
        className="pointer-events-none fixed top-1/2 left-1/2 size-[220vmax] -translate-x-1/2 -translate-y-1/2"
        style={{
          background:
            "repeating-conic-gradient(from 0deg, rgba(255,210,92,0.16) 0deg 12deg, transparent 12deg 30deg)",
          maskImage: "radial-gradient(circle, black 0%, transparent 35%)",
          WebkitMaskImage: "radial-gradient(circle, black 0%, transparent 35%)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
      />

      {burst > 0 && <Confetti key={burst} count={90} />}

      <div className="relative m-auto flex w-full max-w-sm flex-col items-center gap-4">
        <m.div
          initial={{ y: -160, opacity: 0, rotate: -25 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{ delay: CROWN_AT, type: "spring", stiffness: 260, damping: 13 }}
          aria-hidden
        >
          <Crown className="size-16 text-[#ffd25c]" fill="currentColor" />
        </m.div>

        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: CROWN_AT + 0.25 }}
          className="flex flex-col gap-1"
        >
          <p className="text-sm font-bold text-[#ffd25c]">{t.frozenEyebrow}</p>
          <h2 id="champion-title" className="font-display text-3xl font-bold">
            {t.celebrateTitle(firstName)}
          </h2>
        </m.div>

        <div className="flex w-full justify-center" style={{ perspective: 1000 }}>
          <m.div
            className="relative flex w-full max-w-xs justify-center overflow-hidden rounded-box"
            initial={{ rotateY: -90, scale: 0.6, opacity: 0 }}
            animate={{ rotateY: 0, scale: 1, opacity: 1 }}
            transition={{ delay: CARD_AT, type: "spring", stiffness: 130, damping: 12 }}
          >
            <ChampionCard
              name={name}
              weeklyXp={weeklyXp}
              weekStart={weekStart}
              displayedXp={reduce ? weeklyXp : shownXp}
            />
            {/* Reflet doré qui balaie la carte une fois le compteur arrêté. */}
            <m.span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/50 to-transparent"
              initial={{ x: "-150%" }}
              animate={{ x: shining ? "320%" : "-150%" }}
              transition={{ duration: 0.9, ease: "easeInOut" }}
            />
          </m.div>
        </div>

        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={actionsVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          className={`flex w-full max-w-xs flex-col gap-3 ${
            actionsVisible ? "" : "pointer-events-none"
          }`}
        >
          <p className="text-sm text-white/80">{t.celebrateText}</p>
          <ShareButton
            title={t.shareTitle}
            text={t.shareText(weeklyXp)}
            path="/"
            label={t.share}
            className="btn w-full btn-pop font-display text-lg btn-warning"
          />
          <button
            type="button"
            onClick={close}
            className="btn w-full border-white/40 bg-transparent btn-outline font-display text-lg text-white"
          >
            {t.continue}
          </button>
        </m.div>
      </div>
    </m.div>
  );
}
