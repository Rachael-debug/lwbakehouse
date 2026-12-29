'use client';
import { useRef } from 'react';
import { film, LOGO, openingLogo } from '@/lib/film';
import { between, mix, useFrame } from '@/lib/motion';
import { OrderButton } from './OrderButton';

export function Header() {
  const logo = useRef<HTMLAnchorElement>(null);
  const bar = useRef<HTMLElement>(null);

  // The logo starts big in the middle of the snapshots and tucks into the header.
  useFrame(() => {
    const el = logo.current;
    if (!el) return;
    const W = document.documentElement.clientWidth,
      open = openingLogo(W, innerHeight),
      q = between(film.p, 0.02, 0.2);
    const barHeight = open.tall ? 66 : 76,
      h = open.tall ? 50 : 58,
      pad = Math.max(20, Math.min(84, W * 0.05));
    const x = mix(open.x, pad, q),
      y = mix(open.y, (barHeight - h) / 2, q),
      scale = mix(open.w, h * LOGO, q) / el.offsetWidth;
    el.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    el.style.visibility = 'visible';
    bar.current?.classList.toggle('on', film.p > 0.6);
  });

  return (
    <>
      <a id="logo" ref={logo} href="#film" aria-label="La Weekend Bakehouse, back to the top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo-red.svg" alt="" width={759} height={350} fetchPriority="high" />
      </a>
      <header id="bar" ref={bar}>
        <a href="#favourites">Our bakes</a>
        <a href="#build">Build a box</a>
        <a href="#gift">Gifts</a>
        <a href="#questions">Questions</a>
        <OrderButton />
      </header>
    </>
  );
}
