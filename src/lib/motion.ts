/**
 * Motion tokens.
 *
 * Entrances use ease-out curves: they decelerate into place. ease-in-out is
 * only correct for elements already on screen moving to a new position.
 */

export type Bezier = [number, number, number, number];

export const ease = {
  outExpo: [0.16, 1, 0.3, 1] as Bezier,
  outQuint: [0.22, 1, 0.36, 1] as Bezier,
  outQuart: [0.25, 1, 0.5, 1] as Bezier,
  inQuart: [0.5, 0, 0.75, 0] as Bezier,
};

export const dur = {
  tap: 0.1,
  hover: 0.18,
  tile: 0.38,
  reveal: 0.65,
  line: 0.9,
};

/**
 * The selection bar's spring.
 *
 * SwiftUI's default is response 0.55 / dampingFraction 0.825, which converts to
 * roughly { stiffness: 130, damping: 19 }. That reads too floaty for a bar that
 * should feel decisive, so this is the same 0.8 damping ratio at ~1.75× the
 * speed. Exits use a tween — springs on exit feel sloppy.
 */
export const barSpring = { type: "spring", stiffness: 400, damping: 32, mass: 1 } as const;
export const barExit = { duration: 0.15, ease: ease.inQuart };

/** Counter roll inside the selection bar. */
export const countSpring = { type: "spring", stiffness: 500, damping: 34 } as const;

/** Hero: per-line clip reveal. Transform-only, so it stays on the compositor. */
export const heroLine = {
  hidden: { y: "110%" },
  show: (i: number) => ({
    y: "0%",
    transition: { duration: dur.line, ease: ease.outQuint, delay: 0.1 + i * 0.08 },
  }),
};

/** Sub-heading: per-word blur-in. Blur forces paint, so only ~8 words of it. */
export const heroWord = {
  hidden: { opacity: 0, y: 16, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: dur.reveal,
      ease: ease.outExpo,
      opacity: { duration: 0.45, ease: "linear" as const },
    },
  },
};
