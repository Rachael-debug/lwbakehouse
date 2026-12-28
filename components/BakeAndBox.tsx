'use client';
import { useEffect, useRef, useState } from 'react';
import { BOX_PRICE, naira, pieces } from '@/lib/menu';
import type { Piece } from '@/lib/menu';
import { between, blend, clamp, mix, prefersStill, progress, useFrame } from '@/lib/motion';
import { useOrder } from '@/lib/order';
import { Label } from './Label';

const FRAMES = 36,
  PER_STRIP = 6,
  tilts = [-8, 14, -20, 10, -6, 22];
const kinds = Object.keys(pieces) as Piece[];
const labels = [
  [
    'crisp at the edge',
    'Brown sugar and butter do this bit.',
    'M86 8C62 2 30 10 8 40M8 18L7 41L30 37',
  ],
  [
    'soft in the middle',
    'Out of the oven while it still looks too early.',
    'M86 26C60 14 34 16 8 28M26 12L7 28L28 40',
  ],
  [
    'puddles, not chips',
    'Dark chocolate, chopped by hand.',
    'M84 44C60 48 30 40 8 12M30 13L7 11L9 33',
  ],
];

/** One ball of dough: it bakes, gets labelled, then drops into the first space of the box. */
export function BakeAndBox() {
  const { state, dispatch, fly } = useOrder();
  const filled = state.box.filter(Boolean).length,
    full = filled === 6;
  const section = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null),
    mins = useRef<HTMLDivElement>(null),
    box = useRef<HTMLDivElement>(null),
    slots = useRef<HTMLDivElement>(null);
  const g = useRef({
    h: 1,
    small: false,
    d: 1,
    css: 1,
    cx: 0,
    cy: 0,
    tx: 0,
    ty: 0,
    ts: 0.2,
    p: 0,
    last: '',
    still: false,
    strips: [] as HTMLImageElement[],
  });
  const [filling, setFilling] = useState(false);

  useEffect(() => {
    const s = g.current;
    s.still = prefersStill();
    [5, 0, 2, 4, 1, 3].forEach((i) => {
      s.strips[i] = Object.assign(new Image(), { src: `/images/bake${i}.webp` });
    });
    const lay = () => {
      const st = stage.current!,
        w = st.clientWidth,
        h = st.clientHeight,
        small = w <= 860,
        d = small ? Math.min(w * 0.8, h * 0.42) : Math.min(h * 0.61, w * 0.4);
      const first = slots.current!.children[0] as HTMLElement;
      let x = 0,
        y = 0;
      for (
        let e: HTMLElement | null = first;
        e && e !== st;
        e = e.offsetParent as HTMLElement | null
      ) {
        x += e.offsetLeft;
        y += e.offsetTop;
      }
      Object.assign(s, {
        h,
        small,
        d,
        css: ((d * 640) / 616) * 1.25,
        cx: small ? w * 0.5 : w * 0.63,
        cy: small ? h * 0.53 : h * 0.54,
        tx: x + first.offsetWidth / 2,
        ty: y + first.offsetHeight / 2,
        ts: (first.offsetWidth * 0.82) / d,
        last: '',
      });
      const c = canvas.current!;
      c.style.width = c.style.height = `${s.css}px`;
      c.width = c.height = Math.round(Math.min(1000, s.css * Math.min(devicePixelRatio || 1, 2)));
      const at = small
        ? [
            [0.02, -1.66],
            [0.06, 1.04],
            [-1.16, 1.1],
          ]
        : [
            [0.94, -0.98],
            [1.1, -0.22],
            [0.98, 0.55],
          ];
      st.querySelectorAll<HTMLElement>('.lab').forEach((l, i) => {
        l.style.left = `${Math.min(w - (small ? 166 : 236), s.cx + (at[i][0] * d) / 2)}px`;
        l.style.top = `${s.cy + (at[i][1] * d) / 2}px`;
      });
    };
    lay();
    document.fonts.ready.then(() => {
      if (stage.current) lay();
    });
    addEventListener('resize', lay);
    return () => removeEventListener('resize', lay);
  }, []);

  function dough(frame: number, lift: number) {
    const s = g.current,
      i = Math.min(FRAMES - 1, Math.round(frame)),
      key = `${i}|${lift.toFixed(2)}`,
      strip = s.strips[Math.floor(i / PER_STRIP)];
    if (key === s.last || !strip?.complete || !strip.naturalWidth) return;
    s.last = key;
    const c = canvas.current!,
      x = c.getContext('2d')!,
      W = c.width,
      z = W / 1.25,
      o = (W - z) / 2,
      t = i / (FRAMES - 1);
    const R = (z * (205 + 103 * t * t * (3 - 2 * t))) / 640,
      shift = R * mix(0.36, 0.13, t) * (1 + lift * 1.6);
    x.clearRect(0, 0, W, W);
    x.globalAlpha = 1 - lift * 0.6;
    x.fillStyle = 'rgba(122,70,0,.42)';
    x.beginPath();
    x.arc(W / 2 + shift * 0.8, W / 2 + shift, R * 0.985, 0, 7);
    x.fill();
    x.globalAlpha = 1;
    x.drawImage(strip, 0, (i % PER_STRIP) * 640, 640, 640, o, o, z, z);
  }

  useFrame(() => {
    const el = section.current,
      s = g.current;
    if (!el || !stage.current) return;
    const r = el.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0) return;
    const want = progress(el);
    s.p += (want - s.p) * (s.still ? 1 : 0.14);
    if (Math.abs(want - s.p) < 0.0002) s.p = want;
    const a = s.p,
      fall = s.still ? 1 : clamp(a / 0.07),
      land = 1 - Math.pow(1 - fall, 3),
      q = between(a, 0.66, 0.82),
      up = between(a, 0.63, 0.8);
    stage.current.style.background =
      a < 0.6
        ? blend('#f3a3ab', '#fbe07a', clamp(a / 0.09))
        : blend('#fbe07a', '#a9cfe4', clamp((a - 0.62) / 0.12));
    dough(
      clamp((a - 0.09) / 0.33) * (FRAMES - 1),
      fall < 1 ? 1 - land : Math.sin(q * Math.PI) * 0.7,
    );

    const squash =
        fall >= 1 || s.still ? 0 : Math.sin(clamp((fall - 0.72) / 0.28) * Math.PI) * 0.07,
      size = mix(1, s.ts, q),
      c = canvas.current!;
    const X = mix(s.cx, s.tx, q),
      Y = mix(mix(-s.d * 0.6, s.cy, land), s.ty, q) - Math.sin(q * Math.PI) * s.h * 0.1;
    c.style.transform = `translate(${X - s.css / 2}px,${Y - s.css / 2}px) rotate(${(1 - land) * -150 + q * 352}deg) scale(${size * (1 + squash)},${size * (1 - squash)})`;
    c.style.visibility = q >= 1 ? 'hidden' : 'visible';
    (slots.current!.children[0] as HTMLElement).style.opacity = q >= 1 ? '1' : '0';

    const t = title.current!,
      m = mins.current!;
    t.style.opacity = String(clamp(a / 0.05) * (1 - clamp((a - 0.6) / 0.05)));
    t.style.visibility = a > 0.66 ? 'hidden' : 'visible';
    if (!s.still) t.style.transform = `translateY(${-clamp((a - 0.58) / 0.1) * 60}px)`;
    const minute = Math.round(clamp((a - 0.09) / 0.33) * 12);
    m.style.opacity = String(
      clamp((a - 0.07) / 0.03) *
        (1 - clamp((a - 0.44) / 0.03) * (s.small ? 1 : 0)) *
        (1 - clamp((a - 0.6) / 0.04)),
    );
    m.textContent =
      minute < 12 ? `${minute} minute${minute === 1 ? '' : 's'} in` : 'ding. twelve minutes';
    stage.current
      .querySelectorAll('.lab')
      .forEach((l, i) => l.classList.toggle('on', a > 0.45 + i * 0.045 && a < 0.62));
    box.current!.style.transform = `translateY(${(1 - up) * 105}%)`;
    box.current!.style.visibility = up ? 'visible' : 'hidden';
  });

  const put = (piece: Piece) => {
    if (full)
      slots.current!.animate(
        [
          { transform: 'none' },
          { transform: 'translateX(-7px)' },
          { transform: 'translateX(6px)' },
          { transform: 'none' },
        ],
        { duration: 240 },
      );
    else dispatch({ type: 'put', piece });
  };
  const surprise = () => {
    if (full) return dispatch({ type: 'empty' });
    setFilling(true);
    let left = 6 - filled;
    const next = () => {
      dispatch({ type: 'put', piece: kinds[Math.floor(Math.random() * kinds.length)] });
      if (--left > 0) setTimeout(next, 110);
      else setFilling(false);
    };
    next();
  };

  return (
    <section id="act" ref={section} aria-label="Watch a cookie bake, then build a box">
      <span id="build" aria-hidden="true" />
      <div id="as" ref={stage}>
        <h2 id="at" ref={title}>
          Watch one bake
        </h2>
        <div id="mins" className="brush" ref={mins} aria-hidden="true" />
        <canvas
          id="dc"
          ref={canvas}
          role="img"
          aria-label="A ball of cookie dough spreads, browns at the edge and becomes a cookie as you scroll"
        />
        {labels.map(([t, d, path]) => (
          <div className="lab" key={t}>
            <svg viewBox="0 0 90 50" aria-hidden="true">
              <path className="draw" pathLength="1" d={path} />
            </svg>
            <div className="brush">{t}</div>
            <p>{d}</p>
          </div>
        ))}
        <div id="box" ref={box}>
          <div className="t">
            <h2>Now build your box</h2>
            <p className="lede">Six spaces, any mix you like. We’ve started you off.</p>
            {/* eslint-disable @next/next/no-img-element */}
            <div id="pick">
              {kinds.map((k) => (
                <button key={k} data-cur="pop it in" onClick={() => put(k)}>
                  <img src={pieces[k].image} alt="" />
                  {pieces[k].name}
                </button>
              ))}
            </div>
            <p className="brush" id="left" role="status">
              {full
                ? 'That’s a very good box.'
                : filled === 5
                  ? 'Room for one more.'
                  : `${6 - filled} spaces left.`}
            </p>
            <div id="row">
              <button
                className="pill"
                disabled={!full}
                onClick={(e) => {
                  dispatch({ type: 'addBox' });
                  fly(pieces.cookie.image, e.currentTarget);
                }}
              >
                <Label>{`${full ? 'Add this box' : 'Fill the box'}, ${naira(BOX_PRICE)}`}</Label>
              </button>
              <button className="pill alt" disabled={filling} onClick={surprise}>
                <Label>{full ? 'Start again' : 'Surprise me'}</Label>
              </button>
            </div>
          </div>
          <div id="tray">
            <div id="slots" ref={slots}>
              {state.box.map((k, i) => (
                <button
                  key={i}
                  data-cur={k ? 'take it out' : undefined}
                  aria-label={k ? `Take out the ${pieces[k].name.toLowerCase()}` : 'Empty space'}
                  onClick={() => k && dispatch({ type: 'take', slot: i })}
                >
                  {k && (
                    <img
                      key={k}
                      src={pieces[k].image}
                      alt=""
                      className={i ? 'drop' : ''}
                      style={{ '--a': `${tilts[i]}deg` } as React.CSSProperties}
                    />
                  )}
                </button>
              ))}
              {/* eslint-enable @next/next/no-img-element */}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
