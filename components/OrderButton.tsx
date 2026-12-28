'use client';
import { useOrder } from '@/lib/order';
import { Label } from './Label';

export function OrderButton() {
  const { count, setOpen, bag } = useOrder();
  return (
    <button
      ref={bag}
      className="pill"
      id="bag"
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
    >
      <Label>{count ? `Order (${count})` : 'Order'}</Label>
    </button>
  );
}
