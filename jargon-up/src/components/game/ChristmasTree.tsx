"use client";

import { useId } from "react";
import * as m from "motion/react-m";
import { useReducedMotion } from "motion/react";
import { useChristmas } from "@/lib/useChristmas";
import { fr } from "@/lib/i18n/fr";

const t = fr.christmas;
const INK = "#2b2240";
const GOLD = "#ffd25c";

/** Boules : [x, y, rayon, couleur]. */
const BALLS: [number, number, number, string][] = [
  [86, 84, 6, "#e23b3b"],
  [118, 104, 6, "#3fa9f5"],
  [76, 130, 6.5, "#ffc93c"],
  [126, 146, 6.5, "#e23b3b"],
  [98, 122, 6, "#b06cff"],
  [62, 178, 7, "#3fa9f5"],
  [104, 170, 7, "#e23b3b"],
  [144, 190, 7, "#ffc93c"],
  [84, 196, 6, "#b06cff"],
];

/** Petites lumières qui scintillent chacune à son rythme : [x, y, couleur]. */
const LIGHTS: [number, number, string][] = [
  [100, 64, "#fff6b0"],
  [110, 92, "#ff9ebb"],
  [70, 144, "#7cc7ff"],
  [138, 136, "#fff6b0"],
  [56, 188, "#ff9ebb"],
  [122, 188, "#fff6b0"],
  [136, 172, "#7cc7ff"],
];

/** Flocons du bandeau : [position horizontale en %, durée de chute, départ différé]. */
const FLAKES: [number, number, number][] = [
  [8, 6, 0],
  [22, 8, 2.5],
  [38, 7, 1],
  [55, 9, 3.5],
  [68, 6.5, 0.5],
  [82, 8.5, 2],
  [94, 7.5, 4],
];

/** Sapin de Noël décoré : étoile qui brille, guirlande, boules, lumières et cadeaux. */
export function ChristmasTree({ size = 120 }: { size?: number }) {
  const reduce = useReducedMotion();
  const glowId = useId();
  return (
    <svg
      viewBox="0 0 200 240"
      width={size}
      height={Math.round(size * 1.2)}
      role="img"
      aria-label={t.treeLabel}
      className="shrink-0"
    >
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0%" stopColor={GOLD} stopOpacity="0.9" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>

      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <rect x="88" y="196" width="24" height="24" rx="3" fill="#8a5a33" />
        <path d="M100 120 L170 200 Q100 214 30 200 Z" fill="#1f8a4c" />
        <path d="M100 78 L156 152 Q100 166 44 152 Z" fill="#26a35a" />
        <path d="M100 36 L140 104 Q100 116 60 104 Z" fill="#2fbf6a" />
      </g>

      <g fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round">
        <path d="M70 96 Q102 112 128 90" />
        <path d="M56 142 Q100 162 146 134" />
        <path d="M44 188 Q100 210 160 182" />
      </g>

      <g stroke={INK} strokeWidth="2">
        {BALLS.map(([cx, cy, r, fill]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r} fill={fill} />
            <circle
              cx={cx - r / 3}
              cy={cy - r / 3}
              r={r / 4}
              fill="#fff"
              stroke="none"
              opacity="0.8"
            />
          </g>
        ))}
      </g>

      {LIGHTS.map(([cx, cy, fill], i) => (
        <m.circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="3.2"
          fill={fill}
          animate={reduce ? undefined : { opacity: [1, 0.25, 1] }}
          transition={{ duration: 1.2 + (i % 3) * 0.4, repeat: Infinity, delay: i * 0.25 }}
        />
      ))}

      {/* Étoile : un halo doré pulse derrière elle. */}
      <m.circle
        cx="100"
        cy="33"
        r="26"
        fill={`url(#${glowId})`}
        style={{ originX: "100px", originY: "33px" }}
        initial={{ opacity: 0.7 }}
        animate={reduce ? undefined : { opacity: [0.45, 1, 0.45], scale: [0.85, 1.1, 0.85] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      />
      <path
        d="M100 14 L106 28 L121 29 L109 38 L113 53 L100 45 L87 53 L91 38 L79 29 L94 28 Z"
        fill={GOLD}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
        <rect x="34" y="204" width="34" height="26" rx="3" fill="#e23b3b" />
        <path d="M51 204 V230 M34 216 H68" stroke={GOLD} strokeWidth="4" />
        <rect x="132" y="208" width="30" height="22" rx="3" fill="#3fa9f5" />
        <path d="M147 208 V230" stroke="#fff" strokeWidth="4" />
      </g>
    </svg>
  );
}

/** Bandeau des fêtes en haut de l'accueil : sapin, vœux et neige qui tombe. */
export function ChristmasBanner() {
  const christmas = useChristmas();
  const reduce = useReducedMotion();
  if (!christmas) return null;
  return (
    <section
      aria-label={t.title}
      className="relative flex items-center gap-4 overflow-hidden rounded-box bg-linear-to-br from-[#1d1640] to-[#2b2a6b] p-4 text-white"
    >
      {!reduce &&
        FLAKES.map(([left, duration, delay]) => (
          <m.span
            key={left}
            aria-hidden
            className="pointer-events-none absolute -top-2 size-1.5 rounded-full bg-white/80"
            style={{ left: `${left}%` }}
            animate={{ y: [0, 180], opacity: [0, 1, 0] }}
            transition={{ duration, delay, repeat: Infinity, ease: "linear" }}
          />
        ))}
      <ChristmasTree size={96} />
      <div className="relative flex min-w-0 flex-col gap-1">
        <h2 className="font-display text-xl font-bold text-[#ffd25c]">{t.title}</h2>
        <p className="text-sm text-white/85">{t.text}</p>
      </div>
    </section>
  );
}
