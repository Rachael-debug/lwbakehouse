'use client';
import { useRef } from 'react';
import { naira, WRAP_PRICE } from '@/lib/menu';
import { clamp, prefersStill, useFrame } from '@/lib/motion';
import { useOrder } from '@/lib/order';
import { Label } from './Label';

// A 3D box filmed in 30 frames, three to a strip: lid on, ribbon round, bow tied, tag down.
const FRAMES = 30,
  PER_STRIP = 3,
  W = 1080,
  H = 918;

/** The box shuts and ties itself as you scroll, and the tag shows the name you type. */
export function Gift() {
  const { state, dispatch } = useOrder();
  const section = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    tag = useRef<HTMLDivElement>(null);
  const strips = useRef<HTMLImageElement[]>([]),
    shown = useRef(-1);
  const name = state.to.trim() || 'someone lovely';

  useFrame(() => {
    const el = section.current;
    if (!el || !canvas.current || !tag.current) return;
    const r = el.getBoundingClientRect(),
      vh = innerHeight;
    if (r.top > vh * 3 || r.bottom < -vh) return;
    if (!strips.current.length)
      [0, 9, 1, 2, 5, 3, 4, 7, 6, 8].forEach((i) => {
        strips.current[i] = Object.assign(new Image(), { src: `/images/gift-shine${i}.webp` });
      });
    if (r.top > vh || r.bottom < 0) return;
    const t = prefersStill() ? 1 : clamp((-vh * 0.06 - r.top) / (r.height - vh * 1.25)),
      f = Math.round(t * (FRAMES - 1)),
      strip = strips.current[Math.floor(f / PER_STRIP)];
    if (f !== shown.current && strip?.complete && strip.naturalWidth) {
      shown.current = f;
      canvas.current
        .getContext('2d', { alpha: false })!
        .drawImage(strip, 0, (f % PER_STRIP) * H, W, H, 0, 0, W, H);
      canvas.current.style.opacity = '1';
      tag.current.classList.toggle('on', f >= FRAMES - 1);
    }
  });

  return (
    <section id="gift" ref={section} aria-label="Gifts">
      <div id="gs">
        <div id="present" aria-hidden="true">
          <canvas ref={canvas} width={W} height={H} />
          <div id="tag" ref={tag} className={name.length > 14 ? 'long' : ''}>
            <span>for {name}</span>
          </div>
        </div>
        <div className="t">
          <h2>Give someone their weekend back</h2>
          <p>
            Any box can go as a gift. We tie the ribbon, write the card and leave the price out.
          </p>
          <label>
            Who’s it for?
            <input
              id="to"
              maxLength={24}
              autoComplete="off"
              placeholder="someone lovely"
              value={state.to}
              onChange={(e) => dispatch({ type: 'to', name: e.target.value })}
            />
          </label>
          <button
            className="pill"
            aria-pressed={state.wrap}
            onClick={() => dispatch({ type: 'wrap', on: !state.wrap })}
          >
            <Label>
              {state.wrap ? 'Ribbon and card added' : `Add ribbon and card, ${naira(WRAP_PRICE)}`}
            </Label>
          </button>
        </div>
      </div>
    </section>
  );
}
