'use client';
import { useRef } from 'react';
import { prefersStill, progress, useFrame } from '@/lib/motion';

/** Scrolling down moves the four steps sideways. */
export function Steps() {
  const section = useRef<HTMLElement>(null),
    track = useRef<HTMLDivElement>(null),
    spin = useRef<HTMLImageElement>(null);
  useFrame(() => {
    const el = section.current,
      row = track.current;
    if (!el || !row) return;
    const r = el.getBoundingClientRect();
    if (r.top > innerHeight || r.bottom < 0) return;
    const t = progress(el);
    row.style.transform = `translateX(${-t * (row.scrollWidth - document.documentElement.clientWidth)}px)`;
    if (spin.current && !prefersStill()) spin.current.style.transform = `rotate(${t * 420}deg)`;
  });
  /* eslint-disable @next/next/no-img-element */
  return (
    <section id="steps" ref={section} aria-label="How to order">
      <div id="ss">
        <div id="track" ref={track}>
          <h2>From us to your sofa</h2>
          <div
            className="st"
            style={{ '--r': '-2deg', background: 'var(--pink)' } as React.CSSProperties}
          >
            <em>1</em>
            <h3>Pick your bakes</h3>
            <p>By Thursday evening, so we know how much butter to buy.</p>
            <img
              src="/images/k-brownie.webp"
              alt=""
              loading="lazy"
              style={{ width: '54%', right: '33%', bottom: '-9%', transform: 'rotate(-12deg)' }}
            />
            <img
              src="/images/k-slice.webp"
              alt=""
              loading="lazy"
              style={{ width: '56%', right: '-13%', bottom: '3%', transform: 'rotate(16deg)' }}
            />
          </div>
          <div
            className="st"
            style={{ '--r': '1.5deg', background: 'var(--sky)' } as React.CSSProperties}
          >
            <em>2</em>
            <h3>Send it over</h3>
            <p>We write the message for you. One tap opens it in WhatsApp.</p>
            <div id="chat">
              Hello La Weekend, I’d like to order:
              <br />1 × Cookies
              <br />1 × Banana bread
              <br />
              Thank you, and hurry.
            </div>
          </div>
          <div
            className="st"
            style={{ '--r': '-1deg', background: 'var(--sun)' } as React.CSSProperties}
          >
            <em>3</em>
            <h3>We bake it fresh</h3>
            <p>For your weekend, from your order. Nothing waits on a shelf.</p>
            <img
              src="/images/ck.webp"
              id="spin"
              ref={spin}
              alt=""
              loading="lazy"
              style={{ width: '82%', left: '37%', bottom: '-24%' }}
            />
          </div>
          <div
            className="st"
            style={
              { '--r': '2deg', background: 'var(--red)', color: '#fff0cf' } as React.CSSProperties
            }
          >
            <em style={{ color: '#ffe08a' }}>4</em>
            <h3 style={{ color: '#fff0cf' }}>Open the door</h3>
            <p>Delivered to you, or collected from us. Phone on silent.</p>
            <img
              src="/images/bow.webp"
              alt=""
              loading="lazy"
              style={{
                width: '78%',
                left: '31%',
                bottom: '-7%',
                transform: 'rotate(-7deg)',
                border: '9px solid #fffaf0',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
