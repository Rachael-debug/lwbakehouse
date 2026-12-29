'use client';
import { useRef } from 'react';
import { useFrame } from '@/lib/motion';
import { useOrder } from '@/lib/order';
import { site, whatsappLink } from '@/lib/site';
import { Label } from './Label';

export function Footer() {
  const { setOpen } = useOrder();
  const chips = useRef<HTMLDivElement>(null);
  // The chips drop once the page has been pulled up far enough to show them.
  useFrame(() => {
    const el = chips.current;
    if (!el || el.classList.contains('down')) return;
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (left < el.offsetHeight * 0.6) el.classList.add('down');
  });
  return (
    <footer id="foot">
      <div className="main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="mark"
          src="/images/logo-cream.svg"
          alt="La Weekend Bakehouse"
          width={759}
          height={350}
          loading="lazy"
        />
        <div className="side">
          <h2>Saturday’s nearly here.</h2>
          <div className="acts">
            <button className="pill" onClick={() => setOpen(true)}>
              <Label>See your order</Label>
            </button>
            <a
              className="pill line"
              target="_blank"
              rel="noopener"
              href={whatsappLink('Hello La Weekend, I have a question.')}
            >
              <Label>{`WhatsApp ${site.whatsappLabel}`}</Label>
            </a>
          </div>
          <nav aria-label="Footer">
            <a href="#favourites">Our bakes</a>
            <a href="#build">Build a box</a>
            <a href="#gift">Gifts</a>
            <a href="#steps">How to order</a>
            <a href="#questions">Questions</a>
          </nav>
        </div>
      </div>
      {!site.confirmed && <small>Sample menu, prices and order times.</small>}
      <div id="chips" ref={chips} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </footer>
  );
}
