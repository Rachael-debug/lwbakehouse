'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { bakes, naira } from '@/lib/menu';
import { between, clamp, onScreen, prefersStill, useFrame } from '@/lib/motion';
import { site } from '@/lib/site';
import { useTravel } from '@/lib/travel';
import { AddButton } from './AddButton';
import { Label } from './Label';

const tilt = [-1.2, 1.6, 0];
const tape = [
  { left: '38%', top: -16, rotate: '-3deg' },
  { left: -26, top: 22, rotate: '-42deg' },
  null,
];
const star =
  Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2,
      r = i % 2 ? 88 : 99;
    return `${i ? 'L' : 'M'}${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
  }).join('') + 'Z';

export function Favourites() {
  const { go } = useTravel();
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const eye = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('seen')),
      { threshold: 0.25 },
    );
    grid.current!.querySelectorAll('.b').forEach((b) => eye.observe(b));
    return () => eye.disconnect();
  }, []);

  useFrame(() => {
    if (!grid.current || prefersStill()) return;
    const vh = innerHeight;
    grid.current.querySelectorAll<HTMLElement>('.ph').forEach((frame, i) => {
      if (!onScreen(frame, 50)) return;
      const r = frame.getBoundingClientRect();
      (frame.firstElementChild as HTMLElement).style.transform =
        `translateY(${-10.5 * clamp((vh - r.top) / (vh + r.height))}%)`;
      if (i === 2) {
        // The banana bread opens to the full width of the screen.
        const shut = 1 - between((vh - r.top) / (vh * 0.95), 0.12, 1);
        frame.style.clipPath = `inset(${shut * 7}% ${shut * (innerWidth < 700 ? 7 : 17)}%)`;
      }
    });
  });

  return (
    <section id="favourites">
      <div className="top">
        <h2>Three bakes, all of them favourites</h2>
        {!site.confirmed && <p>Sample prices, to be confirmed with the bakery.</p>}
      </div>
      <div id="grid" ref={grid}>
        {bakes.map((b, i) => (
          <article className="b" key={b.id}>
            {tape[i] && (
              <i
                className="tape"
                style={{
                  left: tape[i].left,
                  top: tape[i].top,
                  transform: `rotate(${tape[i].rotate})`,
                }}
              />
            )}
            <Link
              className="ph"
              href={`/bakes/${b.id}`}
              data-cur={b.cursor}
              aria-label={`More about our ${b.name.toLowerCase()}`}
              style={{ '--r': `${tilt[i]}deg` } as React.CSSProperties}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                go(`/bakes/${b.id}`, e.currentTarget.querySelector('img'));
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.image} alt={b.alt} loading="lazy" />
            </Link>
            {i === 0 && (
              <div className="note" style={{ right: '6%', top: '7%', width: 190 }}>
                <span className="brush" style={{ transform: 'rotate(-5deg)' }}>
                  someone already
                  <br />
                  had a bite
                </span>
                <svg viewBox="0 0 120 90" width="104" style={{ margin: '6px 0 0 6px' }}>
                  <path
                    className="draw"
                    pathLength="1"
                    d="M88 4C108 34 84 66 30 78M52 62L28 79L56 88"
                  />
                </svg>
              </div>
            )}
            {i === 2 && (
              <div style={{ position: 'relative' }}>
                <div id="seal">
                  <svg viewBox="0 0 200 200" aria-hidden="true">
                    <path fill="#c4161f" d={star} />
                    <g fill="#ffe9a8" textAnchor="middle" transform="rotate(-9 100 100)">
                      <text x="100" y="86" fontFamily="Brush" fontSize="27">
                        best with
                      </text>
                      <text x="100" y="124" fontFamily="Molle" fontStyle="italic" fontSize="41">
                        butter
                      </text>
                    </g>
                  </svg>
                </div>
              </div>
            )}
            <div className="in">
              <h3>{b.name}</h3>
              <b>
                {naira(b.price)} {b.unit}
              </b>
              <p>{b.short}</p>
              <div className="acts">
                <AddButton bake={b} />
                <Link
                  className="pill alt"
                  href={`/bakes/${b.id}`}
                  aria-label={`Learn more about our ${b.name.toLowerCase()}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    go(
                      `/bakes/${b.id}`,
                      e.currentTarget.closest('.b')!.querySelector<HTMLElement>('.ph img'),
                    );
                  }}
                >
                  <Label>Learn more</Label>
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
