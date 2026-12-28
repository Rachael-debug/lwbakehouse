'use client';
import { useRef } from 'react';
import { film } from '@/lib/film';
import { between, mix, useFrame } from '@/lib/motion';
import { OrderButton } from './OrderButton';

export function Header() {
  const logo = useRef<HTMLAnchorElement>(null);
  const bar = useRef<HTMLElement>(null);

  // The logo starts as wide as the screen and tucks into the header.
  useFrame(() => {
    const el = logo.current;
    if (!el) return;
    const W = document.documentElement.clientWidth,
      H = innerHeight,
      w = el.offsetWidth,
      h = el.offsetHeight;
    const tall = W < H * 0.75,
      q = between(film.p, 0.02, 0.2);
    const pad = Math.max(20, Math.min(84, W * 0.05)),
      wide = (W - pad * 1.6) / w;
    const from = wide * (tall ? 1 : Math.min(1, (H * 0.33) / (h * wide))),
      to = (tall ? 27 : 34) / 100;
    const x = mix((W - w * from) / 2, pad - 4, q),
      y = mix(tall ? H * 0.095 : 62, (tall ? 66 : 76) / 2 - (h * to) / 2, q);
    el.style.transform = `translate(${x}px,${y}px) scale(${mix(from, to, q)})`;
    el.style.visibility = 'visible';
    bar.current?.classList.toggle('on', film.p > 0.6);
  });

  return (
    <>
      <a id="logo" ref={logo} href="#film" aria-label="La Weekend Bakehouse, back to the top">
        La Weekend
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
