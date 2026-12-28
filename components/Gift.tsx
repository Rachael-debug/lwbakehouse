'use client';
import { useRef } from 'react';
import { naira, WRAP_PRICE } from '@/lib/menu';
import { between, clamp, mix, prefersStill, useFrame } from '@/lib/motion';
import { useOrder } from '@/lib/order';
import { Label } from './Label';

/** The ribbon ties itself as you scroll, and the tag shows the name you type. */
export function Gift() {
  const { state, dispatch } = useOrder();
  const section = useRef<HTMLElement>(null),
    lid = useRef<HTMLDivElement>(null);

  useFrame(() => {
    const el = section.current,
      box = lid.current;
    if (!el || !box) return;
    const r = el.getBoundingClientRect(),
      vh = innerHeight;
    if (r.top > vh || r.bottom < 0) return;
    const t = prefersStill() ? 1 : clamp((vh * 0.35 - r.top) / (r.height - vh * 0.95));
    const part = (s: string) => box.querySelector<HTMLElement>(s)!;
    part('.v').style.transform = `scaleY(${between(t, 0, 0.3)})`;
    part('.h').style.transform = `scaleX(${between(t, 0.2, 0.5)})`;
    const b = between(t, 0.46, 0.74),
      g = between(t, 0.7, 0.9),
      tails = part('.tl'),
      loops = part('.lp');
    tails.style.transformOrigin = loops.style.transformOrigin = '200px 126px';
    loops.style.transform = `scale(${mix(0.55, 1, b)},${mix(0.3, 1, b)})`;
    tails.style.transform = `scale(${mix(0.7, 1, b)})`;
    part('#bow').style.opacity = String(clamp(b * 3));
    part('#tag').style.opacity = String(clamp(g * 2));
    part('#tag').style.transform = `rotate(${mix(-34, 5, g)}deg)`;
    box.style.transform = `rotate(${mix(-7, -2, t)}deg)`;
  });

  return (
    <section id="gift" ref={section} aria-label="Gifts">
      <div id="gs">
        <div id="lid" ref={lid} aria-hidden="true">
          <i className="v" />
          <i className="h" />
          <svg id="bow" viewBox="0 0 400 260">
            <defs>
              <linearGradient id="bg1" x1="0" x2="1">
                <stop stopColor="#a30e17" />
                <stop offset=".55" stopColor="#e2323b" />
                <stop offset="1" stopColor="#b3121b" />
              </linearGradient>
              <linearGradient id="bg2" x1="1" x2="0">
                <stop stopColor="#a30e17" />
                <stop offset=".55" stopColor="#e2323b" />
                <stop offset="1" stopColor="#b3121b" />
              </linearGradient>
            </defs>
            <g transform="translate(0 -120)">
              <g className="tl">
                <path
                  d="M190 128C160 170 120 210 74 246L104 244L112 268C160 226 196 180 212 136Z"
                  fill="#b8131d"
                />
                <path
                  d="M210 128C240 170 280 210 326 246L296 244L288 268C240 226 204 180 188 136Z"
                  fill="#c4161f"
                />
              </g>
              <g className="lp">
                <path d="M196 122C150 66 64 34 34 74C8 110 62 158 196 130Z" fill="url(#bg1)" />
                <path d="M190 122C150 92 98 78 82 94C72 108 110 128 190 126Z" fill="#7f0a11" />
                <path d="M204 122C250 66 336 34 366 74C392 110 338 158 204 130Z" fill="url(#bg2)" />
                <path d="M210 122C250 92 302 78 318 94C328 108 290 128 210 126Z" fill="#7f0a11" />
                <rect x="174" y="98" width="52" height="56" rx="15" fill="#d8232d" />
                <path
                  d="M188 102C184 118 184 134 188 150M211 102C215 118 215 134 211 150"
                  stroke="#a30e17"
                  strokeWidth="3"
                  fill="none"
                />
              </g>
            </g>
          </svg>
          <div id="tag">
            for <span>{state.to.trim() || 'someone lovely'}</span>
          </div>
        </div>
        <div className="t">
          <h2>Give someone their weekend back</h2>
          <p>
            Any box can go as a gift. We tie the ribbon, write the card by hand and leave the price
            out.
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
