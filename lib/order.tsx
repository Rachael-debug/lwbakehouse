'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { bakes, BOX_PRICE, naira, pieces, WRAP_PRICE } from './menu';
import type { BakeId, Piece } from './menu';
import { prefersStill } from './motion';

export type Slot = Piece | null;
type State = {
  qty: Record<BakeId, number>;
  box: Slot[];
  boxes: Piece[][];
  wrap: boolean;
  to: string;
};
type Action =
  | { type: 'add'; id: BakeId }
  | { type: 'less'; id: BakeId }
  | { type: 'put'; piece: Piece }
  | { type: 'take'; slot: number }
  | { type: 'empty' }
  | { type: 'addBox' }
  | { type: 'removeBox'; index: number }
  | { type: 'wrap'; on: boolean }
  | { type: 'to'; name: string }
  | { type: 'load'; state: State };

const EMPTY: Slot[] = [null, null, null, null, null, null];
const start: State = {
  qty: { cookies: 0, brownies: 0, 'banana-bread': 0 },
  box: ['cookie', null, null, null, null, null],
  boxes: [],
  wrap: false,
  to: '',
};

function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'add':
      return { ...s, qty: { ...s.qty, [a.id]: s.qty[a.id] + 1 } };
    case 'less':
      return { ...s, qty: { ...s.qty, [a.id]: Math.max(0, s.qty[a.id] - 1) } };
    case 'put': {
      const i = s.box.indexOf(null);
      return i < 0 ? s : { ...s, box: s.box.map((x, j) => (j === i ? a.piece : x)) };
    }
    case 'take':
      return { ...s, box: s.box.map((x, j) => (j === a.slot ? null : x)) };
    case 'empty':
      return { ...s, box: EMPTY };
    case 'addBox':
      return s.box.every(Boolean) ? { ...s, boxes: [...s.boxes, s.box as Piece[]] } : s;
    case 'removeBox':
      return { ...s, boxes: s.boxes.filter((_, i) => i !== a.index) };
    case 'wrap':
      return { ...s, wrap: a.on };
    case 'to':
      return { ...s, to: a.name };
    case 'load':
      return a.state;
  }
}

export const describeBox = (box: Piece[]) =>
  (Object.keys(pieces) as Piece[])
    .map((k) => [k, box.filter((x) => x === k).length] as const)
    .filter(([, n]) => n)
    .map(([k, n]) => `${n} ${n > 1 ? pieces[k].many : pieces[k].one}`)
    .join(', ');

const KEY = 'lwb-order-v1';
const valid = (d: unknown): d is State => {
  const s = d as State;
  const piece = (x: unknown) => typeof x === 'string' && x in pieces;
  return (
    !!s &&
    !!s.qty &&
    bakes.every((b) => Number.isInteger(s.qty[b.id]) && s.qty[b.id] >= 0) &&
    Array.isArray(s.box) &&
    s.box.length === 6 &&
    s.box.every((x) => x === null || piece(x)) &&
    Array.isArray(s.boxes) &&
    s.boxes.every((b) => Array.isArray(b) && b.length === 6 && b.every(piece)) &&
    typeof s.wrap === 'boolean' &&
    typeof s.to === 'string'
  );
};

function useOrderValue() {
  const [state, dispatch] = useReducer(reduce, start);
  const [open, setOpen] = useState(false);
  const bag = useRef<HTMLButtonElement | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (valid(saved)) dispatch({ type: 'load', state: saved });
    } catch {}
  }, []);
  useEffect(() => {
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const count = bakes.reduce((n, b) => n + state.qty[b.id], 0) + state.boxes.length;
  const total =
    bakes.reduce((n, b) => n + b.price * state.qty[b.id], 0) +
    BOX_PRICE * state.boxes.length +
    (state.wrap ? WRAP_PRICE : 0);
  const message = useMemo(
    () =>
      [
        'Hello La Weekend, I’d like to order:',
        ...bakes
          .filter((b) => state.qty[b.id])
          .map((b) => `${state.qty[b.id]} × ${b.name} (${naira(b.price)} ${b.unit})`),
        ...state.boxes.map((b) => `1 × box of six: ${describeBox(b)}`),
        ...(state.wrap
          ? [`Ribbon and card${state.to.trim() ? ` for ${state.to.trim()}` : ''}`]
          : []),
        `Total before delivery: ${naira(total)}`,
      ].join('\n'),
    [state, total],
  );

  /** Throws a bake from the button that was pressed into the order button. */
  const fly = useCallback((image: string, from: HTMLElement) => {
    if (!bag.current || prefersStill()) return;
    const a = from.getBoundingClientRect(),
      b = bag.current.getBoundingClientRect();
    const img = Object.assign(new Image(), { src: image, alt: '' });
    img.style.cssText = `position:fixed;z-index:55;left:${a.left + a.width / 2 - 36}px;top:${a.top - 20}px;width:72px;height:72px;object-fit:contain;pointer-events:none`;
    document.body.append(img);
    const x = b.left + b.width / 2 - a.left - a.width / 2,
      y = b.top - a.top + 4;
    img.animate(
      [
        { transform: 'none' },
        {
          transform: `translate(${x * 0.45}px,${Math.min(y * 0.5, -60) - 70}px) scale(1.15) rotate(120deg)`,
          offset: 0.5,
        },
        { transform: `translate(${x}px,${y}px) scale(.25) rotate(300deg)` },
      ],
      { duration: 680, easing: 'cubic-bezier(.45,.05,.55,.95)' },
    ).onfinish = () => {
      img.remove();
      bag.current?.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.14) rotate(-3deg)' },
          { transform: 'scale(1)' },
        ],
        { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' },
      );
    };
  }, []);

  return { state, dispatch, count, total, message, open, setOpen, bag, fly };
}

const Context = createContext<ReturnType<typeof useOrderValue> | null>(null);
export function OrderProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useOrderValue()}>{children}</Context.Provider>;
}
export function useOrder() {
  const v = useContext(Context);
  if (!v) throw new Error('useOrder needs OrderProvider');
  return v;
}
