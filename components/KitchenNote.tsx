'use client';
import { useRef } from 'react';
import { onScreen, prefersStill, useFrame } from '@/lib/motion';

export function KitchenNote() {
  const section = useRef<HTMLElement>(null);
  useFrame((ms) => {
    const el = section.current;
    if (!el || prefersStill() || !onScreen(el, 200)) return;
    const top = el.getBoundingClientRect().top * (innerWidth > 860 ? 1 : 0.25);
    el.querySelectorAll<HTMLElement>('.fl').forEach((f, i) => {
      f.style.transform = `translateY(${top * Number(f.dataset.s)}px) rotate(${top * 0.03 * (i ? -1 : 1) + Math.sin(ms / 1300 + i) * 3}deg)`;
    });
  });
  /* eslint-disable @next/next/no-img-element */
  return (
    <section id="kitchen" ref={section}>
      <img
        className="fl"
        data-s=".22"
        src="/images/cherries.webp"
        alt=""
        loading="lazy"
        style={{ width: 'clamp(104px,11vw,176px)', left: '30%', top: '9%' }}
      />
      <img
        className="fl"
        data-s="-.16"
        src="/images/chocolate.webp"
        alt=""
        loading="lazy"
        style={{ width: 'clamp(104px,10vw,160px)', left: '31%', bottom: '9%' }}
      />
      <h2>A note from the kitchen</h2>
      <div id="card">
        <i
          className="tape"
          style={{ left: '40%', top: '-18px', '--t': '-4deg' } as React.CSSProperties}
        ></i>
        <p>Hello you,</p>
        <p>
          We only make three things, and we’d like to keep it that way. A short menu means we can
          fuss over every tray.
        </p>
        <p>
          So if it’s been a long week, this is for you. Put the kettle on, cut the loaf too thick,
          and let the messages wait till Monday.
        </p>
        <p>See you at the weekend.</p>
      </div>
    </section>
  );
}
