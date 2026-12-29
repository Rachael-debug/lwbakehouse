'use client';
import { useEffect, useRef } from 'react';
import { chips, CHIPS_H, CHIPS_W } from '@/lib/chips';
import { prefersStill, useFrame } from '@/lib/motion';

type Crumb = {
  hx: number;
  hy: number;
  r: number;
  shape: Path2D;
  angle: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  turn: number;
  /** A big chip is slower to get going than a small one. */
  light: number;
};

/** A lumpy little chip, always the same one for the same number. */
function lump(r: number, seed: number) {
  let s = (seed * 7919 + 13) % 2147483647;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  rnd();
  const pts = Array.from({ length: 7 }, (_, k) => {
    const t = (k / 7) * Math.PI * 2,
      q = r * (0.82 + rnd() * 0.3);
    return [q * Math.cos(t) * 1.08, q * Math.sin(t) * 0.9];
  });
  const p = new Path2D(),
    mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  p.moveTo(...mid(pts[6], pts[0]));
  pts.forEach((a, k) => p.quadraticCurveTo(a[0], a[1], ...mid(a, pts[(k + 1) % 7])));
  p.closePath();
  return { shape: p, angle: rnd() * 6.28 };
}

/** Chocolate chips along the foot of the page. Brush them aside, or tap to make them jump. */
export function Crumbs() {
  const band = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef({
    crumbs: [] as Crumb[],
    down: false,
    awake: true,
    last: 0,
    // pointer, in canvas pixels, and how fast it is moving
    px: -999,
    py: -999,
    mx: 0,
    my: 0,
    seen: 0,
  });

  useEffect(() => {
    const w = world.current,
      el = band.current!,
      c = canvas.current!,
      foot = el.closest('footer')!,
      still = prefersStill();
    let width = 0;
    const lay = () => {
      const r = el.getBoundingClientRect();
      if (r.width === width) return;
      width = r.width;
      // the canvas covers the whole footer, so a chip can fall or jump without being cut off
      const top = foot.offsetHeight - r.height,
        k = r.height / CHIPS_H,
        d = Math.min(devicePixelRatio || 1, 2);
      c.width = r.width * d;
      c.height = (r.height + top) * d;
      c.style.height = `${r.height + top}px`;
      const tiles = Math.ceil(r.width / (CHIPS_W * k)) + 1,
        shift = (r.width - tiles * CHIPS_W * k) / 2;
      w.crumbs = [];
      for (let t = 0; t < tiles; t++)
        chips.forEach(([x, y, size], i) => {
          const hx = shift + (t * CHIPS_W + x) * k,
            hy = top + y * k;
          if (hx < -40 || hx > r.width + 40) return;
          const dropped = w.down || still;
          w.crumbs.push({
            hx,
            hy,
            r: size * k,
            ...lump(size * k, i + 1),
            x: 0,
            y: dropped ? 0 : -(hy + 30 + ((i * 53) % 260)),
            vx: 0,
            vy: 0,
            spin: 0,
            turn: 0,
            light: Math.min(1.5, Math.max(0.6, 11 / (size * k + 3))),
          });
        });
      w.awake = true;
    };
    lay();
    addEventListener('resize', lay);
    if (still) {
      w.down = true;
      return () => removeEventListener('resize', lay);
    }
    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const move = (e: PointerEvent) => {
      const [x, y] = at(e),
        now = performance.now(),
        dt = Math.max(8, now - w.seen);
      // a pointer that has just arrived has no speed yet
      const fresh = dt > 120 || w.px < -900;
      w.mx = fresh ? 0 : ((x - w.px) / dt) * 1000;
      w.my = fresh ? 0 : ((y - w.py) / dt) * 1000;
      w.px = x;
      w.py = y;
      w.seen = now;
      w.awake = true;
    };
    const away = () => {
      w.px = w.py = -999;
    };
    const lift = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') away();
    };
    const tap = (e: MouseEvent) => {
      if (!w.down || (e.target as HTMLElement).closest('a,button')) return;
      const r = c.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      const reach = Math.max(170, r.width * 0.2);
      for (const p of w.crumbs) {
        const dx = p.hx + p.x - x,
          d = Math.hypot(dx, (p.hy + p.y - y) * 0.6);
        if (d > reach) continue;
        const f = 1 - d / reach;
        p.vy -= (320 + 520 * f) * Math.sqrt(f) * p.light;
        p.vx += (dx / (d + 20)) * 420 * f * p.light;
        p.turn += (dx < 0 ? -1 : 1) * 14 * f * p.light;
      }
      w.awake = true;
    };
    foot.addEventListener('pointermove', move);
    foot.addEventListener('pointerdown', move);
    foot.addEventListener('pointerleave', away);
    foot.addEventListener('pointercancel', away);
    foot.addEventListener('pointerup', lift);
    foot.addEventListener('click', tap);
    return () => {
      removeEventListener('resize', lay);
      foot.removeEventListener('pointermove', move);
      foot.removeEventListener('pointerdown', move);
      foot.removeEventListener('pointerleave', away);
      foot.removeEventListener('pointercancel', away);
      foot.removeEventListener('pointerup', lift);
      foot.removeEventListener('click', tap);
    };
  }, []);

  useFrame((ms) => {
    const w = world.current,
      c = canvas.current;
    if (!c || !w.crumbs.length) return;
    if (!w.down) {
      // hold the chips until the page has been pulled up far enough to show them
      const left = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (left > band.current!.offsetHeight * 0.6) return;
      w.down = true;
      w.last = ms;
    }
    if (!w.awake) {
      w.last = ms;
      return;
    }
    const dt = Math.min(0.032, Math.max(0.001, (ms - w.last) / 1000));
    w.last = ms;
    if (performance.now() - w.seen > 60) w.mx = w.my = 0;
    const reach = Math.max(58, Math.min(96, c.clientWidth * 0.07)),
      speed = Math.min(1600, Math.hypot(w.mx, w.my));
    const g = c.getContext('2d')!,
      d = c.width / c.clientWidth;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = '#3a140c';
    let busy = false;
    for (const p of w.crumbs) {
      const dx = p.hx + p.x - w.px,
        dy = p.hy + p.y - w.py,
        near = Math.hypot(dx, dy),
        zone = reach + p.r;
      if (near < zone) {
        const f = (1 - near / zone) * p.light;
        p.vx += ((dx / (near + 1)) * 8800 + w.mx * 11) * f * dt;
        p.vy += ((dy / (near + 1)) * 7000 + w.my * 8) * f * dt;
        p.turn += (w.mx / 90) * f * dt * 10;
      }
      // far from home a chip just falls; close to home it settles like something on a table
      const far = p.y < -26;
      p.vx += (-p.x * 34 - p.vx * 5.2) * dt;
      p.vy += (far ? 1900 - p.vy * 0.4 : -p.y * 95 - p.vy * 9.5) * dt;
      p.turn += (-p.spin * 16 - p.turn * 4.4) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += p.turn * dt;
      if (Math.abs(p.vx) + Math.abs(p.vy) > 1.5 || Math.abs(p.x) + Math.abs(p.y) > 0.4) busy = true;
      const a = p.angle + p.spin,
        co = Math.cos(a) * d,
        si = Math.sin(a) * d;
      g.setTransform(co, si, -si, co, (p.hx + p.x) * d, (p.hy + p.y) * d);
      g.fill(p.shape);
    }
    w.awake = busy || speed > 0;
  });

  return (
    <div id="chips" ref={band} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
