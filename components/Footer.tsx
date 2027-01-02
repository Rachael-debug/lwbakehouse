'use client';
import { useOrder } from '@/lib/order';
import { site, whatsappLink } from '@/lib/site';
import { askTilt, useTilt } from '@/lib/tilt';
import { Crumbs } from './Crumbs';
import { Label } from './Label';

export function Footer() {
  const { setOpen } = useOrder(),
    tilt = useTilt();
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
        </div>
      </div>
      <div className="base">
        <nav aria-label="Footer">
          <a href="#favourites">Our bakes</a>
          <a href="#build">Build a box</a>
          <a href="#gift">Gifts</a>
          <a href="#steps">How to order</a>
          <a href="#questions">Questions</a>
        </nav>
        {!site.confirmed && <small>Sample menu, prices and order times.</small>}
        {tilt === 'ask' && (
          <button className="tip" onClick={askTilt}>
            Tilt to play
          </button>
        )}
        {tilt === 'on' && (
          <p className="tip" aria-hidden="true">
            Turn your phone upside down
          </p>
        )}
      </div>
      <Crumbs />
    </footer>
  );
}
