'use client';
import { useEffect, useRef } from 'react';
import { useOrder } from '@/lib/order';
import { site, whatsappLink } from '@/lib/site';
import { Label } from './Label';

export function Footer() {
  const { setOpen } = useOrder();
  const sig = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    // Fit the signature to the width of the screen.
    const fit = () => {
      const s = sig.current;
      if (!s) return;
      s.style.fontSize = '100px';
      s.style.fontSize = `${((document.documentElement.clientWidth * 0.9) / s.offsetWidth) * 100}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);
  return (
    <footer id="foot">
      <div className="up">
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
      </div>
      <p id="sig" aria-hidden="true">
        <span ref={sig}>La Weekend</span>
      </p>
      <div>
        <nav aria-label="Footer">
          <a href="#favourites">Our bakes</a>
          <a href="#build">Build a box</a>
          <a href="#gift">Gifts</a>
          <a href="#steps">How to order</a>
          <a href="#questions">Questions</a>
        </nav>
        <small>
          <span>{site.name}</span>
          {!site.confirmed && <span>Sample menu, prices and order times.</span>}
        </small>
      </div>
    </footer>
  );
}
