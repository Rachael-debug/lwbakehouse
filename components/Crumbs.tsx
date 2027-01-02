'use client';
import type Matter from 'matter-js';
import { useEffect, useRef } from 'react';
import { prefersStill, useFrame } from '@/lib/motion';

const STEP = 1000 / 60;
/** Size of the fingertip that pushes the crumbs about, in pixels. */
const TIP = 20;
// chocolate in three shades so a pile reads as separate pieces, and a little cookie
const CHOC = ['#3a140c', '#4a1c10', '#2b0d07'],
  COOKIE = ['#ffd95e', '#f2bd63'];

type Crumb = { body: Matter.Body; shape: Path2D; colour: string; wait: number };

function dice(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Crumbs that fall to the foot of the page, pile up, and stay wherever you brush them. */
export function Crumbs() {
  const band = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef({
    M: null as typeof Matter | null,
    engine: null as Matter.Engine | null,
    asked: false,
    crumbs: [] as Crumb[],
    tip: null as Matter.Body | null,
    tipSize: 0,
    target: null as { x: number; y: number } | null,
    width: 0,
    height: 0,
    falling: false,
    awake: false,
    quiet: 0,
    owed: 0,
    last: 0,
    steps: 0,
    since: 0,
  });

  /** Lays the table: floor, sides, and the crumbs waiting above it. */
  const set = useRef(() => {});
  const draw = useRef(() => {});
  const step = useRef(() => {});

  useEffect(() => {
    const w = world.current,
      el = band.current!,
      c = canvas.current!,
      foot = el.closest('footer')!;

    set.current = () => {
      const M = w.M;
      if (!M) return;
      const width = el.offsetWidth,
        height = foot.offsetHeight,
        deep = el.offsetHeight,
        d = Math.min(devicePixelRatio || 1, 2);
      w.width = width;
      w.height = height;
      c.width = width * d;
      c.height = height * d;
      c.style.height = `${height}px`;
      const engine = M.Engine.create({ positionIterations: 8, velocityIterations: 6 });
      engine.gravity.y = 1.5;
      w.engine = engine;
      const wall = { isStatic: true, friction: 1, frictionStatic: 2, restitution: 0 };
      M.Composite.add(engine.world, [
        M.Bodies.rectangle(width / 2, height + 60, width + 600, 120, wall),
        M.Bodies.rectangle(-60, height / 2 - 900, 120, height + 2400, wall),
        M.Bodies.rectangle(width + 60, height / 2 - 900, 120, height + 2400, wall),
      ]);
      const rnd = dice(4711),
        k = Math.min(1.35, Math.max(0.72, deep / 104));
      // more of them under the bitten house than anywhere else
      const house = foot.querySelector('.mark')!.getBoundingClientRect(),
        bite = house.left + house.width * 0.8;
      let room = width * deep * 0.36;
      w.crumbs = [];
      while (room > 0 && w.crumbs.length < 250) {
        const roll = rnd(),
          cookie = rnd() < 0.24,
          r =
            k *
            (cookie
              ? 2.6 + rnd() * 4.2
              : roll < 0.3
                ? 10 + rnd() * 5
                : roll < 0.68
                  ? 5.5 + rnd() * 3.5
                  : 2.6 + rnd() * 2);
        const corners = 5 + Math.floor(rnd() * 3),
          flat = 0.58 + rnd() * 0.4;
        const pts = M.Vertices.hull(
          Array.from({ length: corners }, (_, i) => {
            const a = ((i + rnd() * 0.7) / corners) * Math.PI * 2,
              q = r * (0.8 + rnd() * 0.42);
            return { x: q * Math.cos(a), y: q * Math.sin(a) * flat } as Matter.Vector;
          }) as Matter.Vertex[],
        );
        const near = rnd() < 0.3,
          x = near ? bite + (rnd() + rnd() + rnd() - 1.5) * width * 0.16 : rnd() * width;
        const body = M.Body.create({
          vertices: pts,
          position: { x: Math.min(width - r - 2, Math.max(r + 2, x)), y: -r - 10 - rnd() * 90 },
          // heavy for their size, rough, and with no bounce in them at all
          density: 0.004,
          restitution: 0,
          friction: 0.85,
          frictionStatic: 1.4,
          frictionAir: 0.012,
          slop: 0.04,
        });
        // broken edges: straight sides, with only the very corners worn off
        const shape = new Path2D(),
          v = body.vertices.map((p) => [
            (p.x - body.position.x) * 1.04,
            (p.y - body.position.y) * 1.04,
          ]),
          along = (a: number[], b: number[], t: number) =>
            [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;
        v.forEach((a, i) => {
          const before = v[(i + v.length - 1) % v.length],
            after = v[(i + 1) % v.length];
          if (i) shape.lineTo(...along(a, before, 0.26));
          else shape.moveTo(...along(a, before, 0.26));
          shape.quadraticCurveTo(a[0], a[1], ...along(a, after, 0.26));
        });
        shape.closePath();
        M.Body.setAngle(body, rnd() * 6.28);
        M.Body.setAngularVelocity(body, (rnd() - 0.5) * 0.12);
        const colours = cookie ? COOKIE : CHOC;
        w.crumbs.push({
          body,
          shape,
          colour: colours[Math.floor(rnd() * colours.length)],
          // poured out over a second or so, the big pieces first
          wait: Math.floor(rnd() * 55 + (r < 5 * k ? 22 : 0)),
        });
        room -= r * r * 2.9 * flat;
      }
      w.steps = 0;
      w.quiet = 0;
      w.tip = null;
    };

    step.current = () => {
      const { M, engine } = w;
      if (!M || !engine) return;
      for (const p of w.crumbs) if (p.wait === w.steps) M.Composite.add(engine.world, p.body);
      w.steps++;
      if (w.target) {
        if (!w.tip) {
          // the fingertip grows from nothing, so arriving in a pile parts it instead of blasting it
          w.tipSize = 2;
          w.tip = M.Bodies.circle(w.target.x, w.target.y, 2, { isStatic: true, friction: 0.5 });
          M.Composite.add(engine.world, w.tip);
        }
        if (w.tipSize < TIP) {
          const next = Math.min(TIP, w.tipSize + 1.4);
          M.Body.scale(w.tip, next / w.tipSize, next / w.tipSize);
          w.tipSize = next;
        }
        const dx = w.target.x - w.tip.position.x,
          dy = w.target.y - w.tip.position.y,
          far = Math.hypot(dx, dy),
          go = far > 15 ? 15 / far : 1;
        M.Body.setPosition(
          w.tip,
          { x: w.tip.position.x + dx * go, y: w.tip.position.y + dy * go },
          // @ts-expect-error the types are behind: this makes the move count as a push
          true,
        );
      } else if (w.tip) {
        M.Composite.remove(engine.world, w.tip);
        w.tip = null;
      }
      M.Engine.update(engine, STEP);
      let most = 0,
        sum = 0;
      for (const { body, wait } of w.crumbs) {
        if (wait >= w.steps) {
          most = 9;
          continue;
        }
        // nothing that is pushed shoots off upwards
        if (body.velocity.y < -5.5) M.Body.setVelocity(body, { x: body.velocity.x, y: -5.5 });
        most = Math.max(most, body.speed);
        sum += body.speed;
      }
      // a tight pile always trembles a hair, so judge the whole heap and not its worst crumb
      w.quiet = most < 0.9 && sum / w.crumbs.length < 0.1 ? w.quiet + 1 : 0;
      w.since++;
    };

    draw.current = () => {
      const g = c.getContext('2d')!,
        d = c.width / w.width;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      for (const { body, shape, colour, wait } of w.crumbs) {
        if (wait >= w.steps) continue;
        const co = Math.cos(body.angle) * d,
          si = Math.sin(body.angle) * d;
        g.setTransform(co, si, -si, co, body.position.x * d, body.position.y * d);
        g.fillStyle = colour;
        g.fill(shape);
      }
    };

    /** Runs the pour out of sight, for a resize or for people who have motion turned off. */
    const settle = () => {
      set.current();
      for (let i = 0; i < 320; i++) step.current();
      w.awake = false;
      draw.current();
    };
    const resize = () => {
      if (w.engine && el.offsetWidth !== w.width && (w.falling || prefersStill())) settle();
      else if (w.engine && el.offsetWidth !== w.width) set.current();
    };
    addEventListener('resize', resize);

    // fetched only when someone is on their way down here
    const fetchIt = () => {
      if (w.asked) return;
      const left = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (left > innerHeight * 3) return;
      w.asked = true;
      import('matter-js').then((m) => {
        w.M = (m.default ?? m) as typeof Matter;
        if (prefersStill()) settle();
        else set.current();
      });
    };
    fetchIt();
    addEventListener('scroll', fetchIt, { passive: true });
    const stop = () => {
      removeEventListener('resize', resize);
      removeEventListener('scroll', fetchIt);
    };
    if (prefersStill()) return stop;

    const wake = () => {
      w.awake = w.falling;
      w.quiet = w.since = 0;
    };
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      w.target = { x: e.clientX - r.left, y: e.clientY - r.top };
      // only matters once it is near the pile
      if (w.target.y > w.height - el.offsetHeight - TIP * 2) wake();
    };
    const away = () => {
      w.target = null;
      if (w.tip) wake();
    };
    const lift = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') away();
    };
    // a knock on the table: the nearest crumbs hop a little and drop
    const tap = (e: MouseEvent) => {
      if (!w.M || !w.falling || (e.target as HTMLElement).closest('a,button')) return;
      const r = c.getBoundingClientRect(),
        x = e.clientX - r.left,
        reach = Math.max(110, w.width * 0.13);
      for (const { body, wait } of w.crumbs) {
        const d = Math.abs(body.position.x - x);
        if (d > reach || wait >= w.steps) continue;
        const f = (1 - d / reach) ** 1.5,
          own = 0.7 + ((body.id * 37) % 60) / 100;
        w.M.Body.setVelocity(body, {
          x: body.velocity.x + (((body.id * 53) % 100) / 100 - 0.5) * 1.4 * f,
          y: body.velocity.y - 4.4 * f * own,
        });
        w.M.Body.setAngularVelocity(body, (((body.id * 71) % 100) / 100 - 0.5) * 0.16 * f);
      }
      wake();
    };
    foot.addEventListener('pointermove', move);
    foot.addEventListener('pointerleave', away);
    foot.addEventListener('pointercancel', away);
    foot.addEventListener('pointerup', lift);
    foot.addEventListener('click', tap);
    return () => {
      stop();
      foot.removeEventListener('pointermove', move);
      foot.removeEventListener('pointerleave', away);
      foot.removeEventListener('pointercancel', away);
      foot.removeEventListener('pointerup', lift);
      foot.removeEventListener('click', tap);
    };
  }, []);

  useFrame((ms) => {
    const w = world.current;
    if (!w.engine || prefersStill()) return;
    if (!w.falling) {
      // hold the crumbs until the page has been pulled up far enough to show them land
      const left = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (left > band.current!.offsetHeight * 0.6) return;
      w.falling = w.awake = true;
      w.last = ms;
    }
    if (!w.awake) {
      w.last = ms;
      return;
    }
    w.owed = Math.min(STEP * 3, w.owed + ms - w.last);
    w.last = ms;
    while (w.owed >= STEP * 0.9) {
      step.current();
      w.owed -= STEP;
    }
    draw.current();
    // everything has come to rest, so stop working until somebody touches it
    if (w.quiet > 20 || w.since > 480) w.awake = false;
  });

  return (
    <div id="chips" ref={band} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
