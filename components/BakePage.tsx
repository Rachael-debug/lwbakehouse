'use client';
import Link from 'next/link';
import { bakes, naira } from '@/lib/menu';
import type { Bake } from '@/lib/menu';
import { useTravel } from '@/lib/travel';
import { AddButton } from './AddButton';
import { OrderButton } from './OrderButton';

const plain = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey);

export function BakePage({ bake }: { bake: Bake }) {
  const { go, home } = useTravel();
  const next = bakes[(bakes.indexOf(bakes.find((b) => b.id === bake.id)!) + 1) % bakes.length];
  const facts = [
    ['What’s in it', bake.inside],
    ['Allergens', bake.allergens],
    ['Keeping it', bake.keep],
    ['Warming it', bake.warm],
  ];
  /* eslint-disable @next/next/no-img-element */
  return (
    <main id="pg" style={{ background: bake.background }}>
      <div className="pi">
        <img
          src={bake.image}
          alt={bake.alt}
          style={{ objectPosition: bake.focus, viewTransitionName: 'bake' }}
        />
      </div>
      <div className="pt">
        <nav aria-label="Page">
          <Link
            className="back"
            href="/#favourites"
            onClick={(e) => {
              if (plain(e)) {
                e.preventDefault();
                home();
              }
            }}
          >
            Back to the table
          </Link>
          <OrderButton />
        </nav>
        <h1>{bake.name}</h1>
        <p className="lg">{bake.long}</p>
        <div className="buy">
          <b>
            {naira(bake.price)} <span>{bake.unit}</span>
          </b>
          <AddButton bake={bake} />
        </div>
        <dl>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <Link
          className="nx"
          href={`/bakes/${next.id}`}
          data-cur="next bake"
          onClick={(e) => {
            if (plain(e)) {
              e.preventDefault();
              go(`/bakes/${next.id}`);
            }
          }}
        >
          <img src={next.image} alt="" />
          <span>Next, {next.name.toLowerCase()}</span>
        </Link>
      </div>
    </main>
  );
}
