'use client';
import { useEffect, useRef, useState } from 'react';
import { bakes, BOX_PRICE, naira, WRAP_PRICE } from '@/lib/menu';
import { describeBox, useOrder } from '@/lib/order';
import { whatsappLink } from '@/lib/site';
import { Label } from './Label';

export function Cart() {
  const { state, dispatch, count, total, message, open, setOpen } = useOrder();
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    const d = dialog.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const row = (key: string, name: string, detail: string, price: number, remove: () => void) => (
    <li key={key}>
      <span>
        {name}
        {detail && <small>{detail}</small>}
      </span>
      <b>{naira(price)}</b>
      <button aria-label={`Remove one: ${name}`} onClick={remove}>
        −
      </button>
    </li>
  );
  const copy = () =>
    navigator.clipboard
      .writeText(message)
      .then(
        () => setCopied('Copied'),
        () => setCopied('Copying was blocked'),
      )
      .then(() => setTimeout(() => setCopied(''), 2000));

  return (
    <dialog
      id="cart"
      ref={dialog}
      aria-labelledby="ct"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left) setOpen(false);
        }
      }}
    >
      <div>
        <header>
          <h2 id="ct">Your order</h2>
          <button className="x" aria-label="Close" onClick={() => setOpen(false)}>
            ×
          </button>
        </header>
        <ul id="lines">
          {!count && !state.wrap && (
            <li className="none">Nothing yet. The oven is warm, though.</li>
          )}
          {bakes
            .filter((b) => state.qty[b.id])
            .map((b) =>
              row(b.id, `${state.qty[b.id]} × ${b.name}`, '', b.price * state.qty[b.id], () =>
                dispatch({ type: 'less', id: b.id }),
              ),
            )}
          {state.boxes.map((b, i) =>
            row(`box${i}`, 'Box of six', describeBox(b), BOX_PRICE, () =>
              dispatch({ type: 'removeBox', index: i }),
            ),
          )}
          {state.wrap &&
            row(
              'wrap',
              'Ribbon and card',
              state.to.trim() && `for ${state.to.trim()}`,
              WRAP_PRICE,
              () => dispatch({ type: 'wrap', on: false }),
            )}
        </ul>
        <div className="tot">
          <span>Total</span>
          <span>{naira(total)}</span>
        </div>
        <a
          className="pill"
          id="send"
          target="_blank"
          rel="noopener"
          href={count ? whatsappLink(message) : undefined}
          aria-disabled={!count}
        >
          <Label>Send on WhatsApp</Label>
        </a>
        <button className="back" disabled={!count} onClick={copy}>
          {copied || 'Copy the message instead'}
        </button>
        <p id="hint">
          You’ll see the message before it goes. We reply with the delivery fee and how to pay.
        </p>
      </div>
    </dialog>
  );
}
