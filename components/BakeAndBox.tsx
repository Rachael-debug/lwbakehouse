'use client';
import { useEffect, useRef, useState } from 'react';
import { BOX_PRICE, naira, pieces } from '@/lib/menu';
import type { Piece } from '@/lib/menu';
import { between, blend, clamp, mix, prefersStill, progress, useFrame } from '@/lib/motion';
import { useOrder } from '@/lib/order';
import { loadStrips } from '@/lib/strips';
import type { Strips } from '@/lib/strips';
import { Label } from './Label';

const line = 'Nobody has ever been sad while holding a warm cookie';
/** Share of the scroll spent on the sentence, before the baking starts. */
const INTRO = 0.15;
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

/** The full stop of a sentence is a ball of dough: it rolls out, bakes, gets labelled,
    then drops into the first space of the box. */
export function BakeAndBox() {
  const { state, dispatch, fly } = useOrder();
  const filled = state.box.filter(Boolean).length,
    full = filled === 6;
  const section = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    words = useRef<HTMLParagraphElement>(null),
    dot = useRef<HTMLElement>(null);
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
    dx: 0,
    dy: 0,
    ds: 0.05,
    p: 0,
    last: '',
    still: false,
    strips: null as Strips | null,
  });
  const [filling, setFilling] = useState(false);

  useEffect(() => {
    const s = g.current;
    s.still = prefersStill();
    const lay = () => {
      const st = stage.current!,
        w = st.clientWidth,
        // the part that stays visible while a phone's toolbars are showing
        h = box.current!.offsetTop + box.current!.offsetHeight,
        small = w <= 860,
        d = small ? Math.min(w * 0.76, h * 0.38) : Math.min(h * 0.61, w * 0.4);
      const middle = (el: HTMLElement) => {
        let x = el.offsetWidth / 2,
          y = el.offsetHeight / 2;
        for (
          let e: HTMLElement | null = el;
          e && e !== st;
          e = e.offsetParent as HTMLElement | null
        ) {
          x += e.offsetLeft;
          y += e.offsetTop;
        }
        return [x, y];
      };
      const first = slots.current!.children[0] as HTMLElement,
        [tx, ty] = middle(first),
        [dx, dy] = middle(dot.current!);
      Object.assign(s, {
        h,
        small,
        d,
        css: ((d * 640) / 616) * 1.25,
        cx: small ? w * 0.5 : w * 0.63,
        cy: small ? h * 0.565 : h * 0.54,
        tx,
        ty,
        dx,
        dy,
        // raw dough fills two thirds of the finished cookie
        ds: dot.current!.offsetWidth / (d * 0.66),
        ts: (first.offsetWidth * 0.82) / d,
        last: '',
      });
      const c = canvas.current!;
      c.style.width = c.style.height = `${s.css}px`;
      c.width = c.height = Math.round(Math.min(1000, s.css * Math.min(devicePixelRatio || 1, 2)));
      const at = small
        ? [
            [0.02, -1 - 216 / d],
            [0.06, 1.05],
            [-1.16, 1.1],
          ]
        : [
            [0.94, -0.98],
            [1.1, -0.22],
            [0.98, 0.55],
          ];
      st.querySelectorAll<HTMLElement>('.lab').forEach((l, i) => {
        l.style.left = small
          ? `${[w * 0.5, w * 0.535, w * 0.06][i]}px`
          : `${Math.min(w - 236, s.cx + (at[i][0] * d) / 2)}px`;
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

  function dough(frame: number, lift: number, turn: number) {
    const s = g.current,
      want = Math.min(FRAMES - 1, Math.round(frame)),
      found = s.strips?.near(Math.floor(want / PER_STRIP));
    if (!found) return;
    const [strip, n] = found,
      i = clamp(want, n * PER_STRIP, n * PER_STRIP + PER_STRIP - 1),
      key = `${i}|${lift.toFixed(2)}|${lift > 0.01 ? turn.toFixed(0) : 0}`;
    if (key === s.last) return;
    s.last = key;
    const c = canvas.current!,
      x = c.getContext('2d')!,
      W = c.width,
      z = W / 1.25,
      o = (W - z) / 2,
      t = i / (FRAMES - 1);
    const R = (z * (205 + 103 * t * t * (3 - 2 * t))) / 640,
      shift = R * mix(0.36, 0.13, t) * (1 + lift * 1.6),
      // the canvas spins but the sun does not
      back = (-turn * Math.PI) / 180,
      sx = shift * (0.8 * Math.cos(back) - Math.sin(back)),
      sy = shift * (0.8 * Math.sin(back) + Math.cos(back));
    x.clearRect(0, 0, W, W);
    x.globalAlpha = 1 - lift * 0.6;
    x.fillStyle = 'rgba(122,70,0,.42)';
    x.beginPath();
    x.arc(W / 2 + sx, W / 2 + sy, R * 0.985, 0, 7);
    x.fill();
    x.globalAlpha = 1;
    x.drawImage(strip, 0, (i % PER_STRIP) * 640, 640, 640, o, o, z, z);
  }

  useFrame(() => {
    const el = section.current,
      s = g.current;
    if (!el || !stage.current) return;
    const r = el.getBoundingClientRect();
    // fetched when the reader is getting close, so the opening photo has the connection to itself
    if (!s.strips && r.top < innerHeight * 3)
      s.strips = loadStrips(
        Array.from({ length: FRAMES / PER_STRIP }, (_, i) => `/images/bake${i}.webp`),
        [0, 5, 2, 4, 1, 3],
      );
    if (r.top > innerHeight || r.bottom < 0) return;
    // the words light up while the sentence rises into view
    const lit = s.still ? 1 : clamp((innerHeight * 0.72 - r.top) / (innerHeight * 0.72)),
      spans = words.current!.children,
      n = spans.length;
    const want = progress(el);
    s.p += (want - s.p) * (s.still ? 1 : 0.14);
    if (Math.abs(want - s.p) < 0.0002) s.p = want;
    const raw = s.p,
      a = 0.07 + (Math.max(0, raw - INTRO) / (1 - INTRO)) * 0.93,
      // out of the sentence, up in an arc, and down into the middle
      roll = s.still ? (raw > INTRO / 2 ? 1 : 0) : between(raw, 0.03, INTRO),
      leave = clamp((raw - 0.02) / 0.075),
      q = between(a, 0.66, 0.82),
      up = between(a, 0.63, 0.8);
    stage.current.style.background =
      a < 0.6
        ? blend('#f3a3ab', '#fbe07a', clamp((roll - 0.25) / 0.6))
        : blend('#fbe07a', '#a9cfe4', clamp((a - 0.62) / 0.12));
    const turn = (1 - roll) * -200 + q * 352;
    dough(
      clamp((a - 0.09) / 0.33) * (FRAMES - 1),
      Math.sin((roll < 1 ? roll : q) * Math.PI) * 0.7,
      turn,
    );

    const squash =
        roll >= 1 || s.still ? 0 : Math.sin(clamp((roll - 0.86) / 0.14) * Math.PI) * 0.07,
      size = mix(mix(s.ds, 1, roll), s.ts, q),
      c = canvas.current!;
    const X = mix(mix(s.dx, s.cx, roll), s.tx, q),
      Y =
        mix(mix(s.dy, s.cy, roll), s.ty, q) -
        (Math.sin(q * Math.PI) + Math.sin(roll * Math.PI)) * s.h * 0.1;
    c.style.transform = `translate(${X - s.css / 2}px,${Y - s.css / 2}px) rotate(${turn}deg) scale(${size * (1 + squash)},${size * (1 - squash)})`;
    c.style.visibility = q >= 1 ? 'hidden' : 'visible';
    (slots.current!.children[0] as HTMLElement).style.opacity = q >= 1 ? '1' : '0';

    dot.current!.style.opacity = s.last ? '0' : '1';
    for (let i = 0; i < n; i++) {
      const w = spans[i] as HTMLElement,
        // top line first, so nothing rises through the words above it
        go = s.still ? (roll ? 1 : 0) : between(leave, (i / n) * 0.5, 0.5 + (i / n) * 0.5);
      w.style.opacity = String((0.2 + 0.8 * clamp(lit * (n + 1.5) - i)) * (1 - go));
      w.style.transform = s.still ? '' : `translateY(${-go * 70}px) rotate(${-go * 5}deg)`;
    }
    words.current!.style.visibility = raw > INTRO ? 'hidden' : 'visible';

    const t = title.current!,
      m = mins.current!;
    t.style.opacity = String(
      clamp((raw - INTRO * 0.72) / (INTRO * 0.28)) * (1 - clamp((a - 0.6) / 0.05)),
    );
    t.style.visibility = a > 0.66 ? 'hidden' : 'visible';
    if (!s.still) t.style.transform = `translateY(${-clamp((a - 0.58) / 0.1) * 60}px)`;
    const minute = Math.round(clamp((a - 0.09) / 0.33) * 12);
    m.style.opacity = String(
      clamp((a - 0.075) / 0.03) *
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
        <p id="line" ref={words} aria-label={`${line}.`}>
          {line.split(' ').map((w, i, all) => (
            <span key={i} aria-hidden="true">
              {w}
              {i === all.length - 1 && <i ref={dot} />}
            </span>
          ))}
        </p>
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
            <p className="lede">
              Six spaces, any mix you like. <span>We’ve started you off.</span>
            </p>
            {/* eslint-disable @next/next/no-img-element */}
            <div id="pick">
              {kinds.map((k) => (
                <button key={k} data-cur="pop it in" onClick={() => put(k)}>
                  <img src={pieces[k].image} alt="" loading="lazy" />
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
                      loading="lazy"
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
