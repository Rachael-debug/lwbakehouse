'use client';
import { useRef } from 'react';
import { clamp, useFrame } from '@/lib/motion';

const line = 'Nobody has ever been sad while holding a warm cookie.';
/** One sentence that lights up word by word. */
export function LitLine() {
  const ref = useRef<HTMLParagraphElement>(null);
  useFrame(() => {
    const el = ref.current;
    if (!el) return;
    const t = clamp((innerHeight * 0.9 - el.getBoundingClientRect().top) / (innerHeight * 0.5)),
      n = el.children.length;
    for (let i = 0; i < n; i++)
      (el.children[i] as HTMLElement).style.opacity = String(0.2 + 0.8 * clamp(t * (n + 1.5) - i));
  });
  return (
    <section id="line">
      <p ref={ref} aria-label={line}>
        {line.split(' ').map((w, i) => (
          <span key={i} aria-hidden="true">
            {w}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}
