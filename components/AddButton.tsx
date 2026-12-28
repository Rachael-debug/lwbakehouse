'use client';
import { pieces } from '@/lib/menu';
import type { Bake } from '@/lib/menu';
import { useOrder } from '@/lib/order';
import { Label } from './Label';

export function AddButton({ bake }: { bake: Bake }) {
  const { state, dispatch, fly } = useOrder();
  const n = state.qty[bake.id];
  return (
    <button
      className="pill"
      onClick={(e) => {
        dispatch({ type: 'add', id: bake.id });
        fly(pieces[bake.piece].image, e.currentTarget);
      }}
    >
      <Label>{n ? `${n} added, one more?` : `Add ${bake.name.toLowerCase()}`}</Label>
    </button>
  );
}
