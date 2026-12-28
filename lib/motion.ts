'use client';
import { useEffect, useRef } from 'react';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Ease in and out between two points of a longer timeline. */
export const between = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const blend = (a: string, b: string, t: number) => {
  const y = rgb(b);
  return `rgb(${rgb(a)
    .map((v, i) => Math.round(mix(v, y[i], t)))
    .join(',')})`;
};
export const prefersStill = () =>
  typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How far a tall section with a sticky stage inside it has been scrolled, 0 to 1. */
export const progress = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
};
export const onScreen = (el: HTMLElement, margin = 0) => {
  const r = el.getBoundingClientRect();
  return r.bottom > -margin && r.top < innerHeight + margin;
};

type Frame = (ms: number) => void;
const frames = new Set<Frame>();
let raf = 0;
const loop: Frame = (ms) => {
  frames.forEach((f) => f(ms));
  raf = frames.size ? requestAnimationFrame(loop) : 0;
};
/** Every moving part shares one animation loop. */
export function useFrame(fn: Frame) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const f: Frame = (ms) => ref.current(ms);
    frames.add(f);
    if (!raf) raf = requestAnimationFrame(loop);
    return () => {
      frames.delete(f);
    };
  }, []);
}
