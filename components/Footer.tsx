'use client';
import { useOrder } from '@/lib/order';
import { site, whatsappLink } from '@/lib/site';
import { Label } from './Label';

export function Footer() {
  const { setOpen } = useOrder();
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
      {/* eslint-disable @next/next/no-img-element */}
      <div id="sig" aria-hidden="true">
        <img src="/images/logo-cream.svg" alt="" width={759} height={350} loading="lazy" />
        {/* the rest of the street */}
        {[62, 44, 70, 38, 54, 74, 46].map((size, i) => (
          <img
            key={i}
            src="/images/house.svg"
            alt=""
            loading="lazy"
            style={{ height: `${size}%`, '--d': `${i * 70}ms` } as React.CSSProperties}
          />
        ))}
      </div>
      {/* eslint-enable @next/next/no-img-element */}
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
