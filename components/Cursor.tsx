'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { clamp, useFrame } from '@/lib/motion';

/** A small dot that follows the mouse and says what you can do with the thing under it. */
export function Cursor() {
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const c = useRef({ x: -99, y: -99, tx: -99, ty: -99, size: 0, mode: 'off' });

  useEffect(() => {
    const read = (target: Element | null) => {
      if (!ref.current) return;
      const hit = target?.closest<HTMLElement>('[data-cur],.pill,a,button,input,summary');
      const words = hit?.dataset.cur;
      c.current.mode = words ? 'big' : hit ? 'off' : 'dot';
      if (words) ref.current.firstElementChild!.textContent = words;
      ref.current.classList.toggle('big', !!words);
      ref.current.classList.toggle('light', !!target?.closest('#foot'));
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const s = c.current;
      if (s.tx < 0) {
        s.x = e.clientX;
        s.y = e.clientY;
      }
      s.tx = e.clientX;
      s.ty = e.clientY;
      read(e.target as Element);
    };
    // The page can move under a mouse that stays still.
    const again = () => {
      if (c.current.tx >= 0 && c.current.mode !== 'gone')
        read(document.elementFromPoint(c.current.tx, c.current.ty));
    };
    const timer = setTimeout(again, 700);
    const leave = () => {
      c.current.mode = 'gone';
    };
    addEventListener('pointermove', move);
    addEventListener('scroll', again, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      clearTimeout(timer);
      removeEventListener('pointermove', move);
      removeEventListener('scroll', again);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [path]);

  useFrame(() => {
    const s = c.current,
      big = s.mode === 'big',
      k = big ? 0.2 : 0.34,
      off = s.mode === 'dot' ? 17 : 0;
    s.x += (s.tx - s.x) * k;
    s.y += (s.ty - s.y) * k;
    s.size += ((big ? 1 : s.mode === 'dot' ? 0.13 : 0) - s.size) * 0.2;
    const stretch = clamp(Math.hypot(s.tx - s.x, s.ty - s.y) / 220, 0, 0.25),
      a = Math.atan2(s.ty - s.y, s.tx - s.x);
    if (ref.current)
      ref.current.style.transform = `translate(${s.x + off}px,${s.y + off}px) rotate(${a}rad) scale(${s.size * (1 + stretch)},${s.size * (1 - stretch)}) rotate(${-a}rad)`;
  });
  return (
    <div id="cur" ref={ref} aria-hidden="true">
      <span />
    </div>
  );
}
