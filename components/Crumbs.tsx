'use client';
import type Matter from 'matter-js';
import { useEffect, useRef } from 'react';
import { clamp, prefersStill, useFrame } from '@/lib/motion';
import { readyTilt, tilt, turnedOver } from '@/lib/tilt';

const STEP = 1000 / 60;
/** Size of the fingertip that pushes the crumbs about, in pixels. */
const TIP = 20;
/** How hard everything is pulled down. */
const PULL = 1.5;
/** The yellow scallops over the top of the footer: how wide each one is, and how round. */
const HEM = { every: 64, r: 33 };
// chocolate in three shades so a pile reads as separate pieces, and a little cookie
const CHOC = ['#3a140c', '#4a1c10', '#2b0d07'],
  COOKIE = ['#ffd95e', '#f2bd63'];

type Point = { x: number; y: number };
type Crumb = {
  body: Matter.Body;
  shape: Path2D;
  colour: string;
  wait: number;
  /** Chocolate inside a big piece, in the piece's own space. */
  chips?: Path2D;
  studs?: Point[][];
  /** How many more times it can be broken. */
  breaks: number;
};

/** The part of a convex shape on the left of a line through `o` in direction `a`. */
function cut(shape: Point[], o: Point, a: number) {
  const nx = -Math.sin(a),
    ny = Math.cos(a),
    side = (p: Point) => (p.x - o.x) * nx + (p.y - o.y) * ny,
    out: Point[] = [];
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length],
      sp = side(p),
      sq = side(q);
    if (sp >= 0) out.push(p);
    if (sp >= 0 !== sq >= 0) {
      const t = sp / (sp - sq);
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  });
  return out;
}

/** Straight broken sides, with only the very corners worn off. */
function outline(pts: Point[], path = new Path2D(), worn = 0.26) {
  const along = (a: Point, b: Point) =>
    [a.x + (b.x - a.x) * worn, a.y + (b.y - a.y) * worn] as const;
  pts.forEach((a, i) => {
    const from = along(a, pts[(i + pts.length - 1) % pts.length]);
    if (i) path.lineTo(...from);
    else path.moveTo(...from);
    path.quadraticCurveTo(a.x, a.y, ...along(a, pts[(i + 1) % pts.length]));
  });
  path.closePath();
  return path;
}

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
    /** With a tilting phone the footer is a closed tin, and this is its lid. */
    lid: false,
    over: false,
    felt: { x: 0, y: 1 },
  });

  /** Lays the table: floor, sides, and the crumbs waiting above it. */
  const set = useRef(() => {});
  const draw = useRef(() => {});
  const snap = useRef<(at: Point) => boolean>(() => false);
  const step = useRef(() => {});

  useEffect(() => {
    const w = world.current,
      el = band.current!,
      c = canvas.current!,
      foot = el.closest('footer')!;

    // on a tilting phone they have to be able to slide
    const grip = () =>
      w.lid ? { friction: 0.28, frictionStatic: 0.4 } : { friction: 0.85, frictionStatic: 1.4 };

    /** One piece, from corners given around any point. */
    const make = (
      pts: Point[],
      x: number,
      y: number,
      colour: string,
      more: Partial<Crumb> = {},
    ): Crumb => {
      const M = w.M!,
        body = M.Body.create({
          vertices: M.Vertices.hull(pts.map((p) => ({ ...p })) as Matter.Vertex[]),
          position: { x, y },
          // heavy for their size, rough, and with no bounce in them at all
          density: 0.004,
          restitution: 0,
          ...grip(),
          frictionAir: 0.012,
          slop: 0.04,
          // the biggest pieces are too heavy to brush aside, so a tap never chases them away
          collisionFilter: more.breaks === 2 ? { category: 1, mask: 1 } : { category: 1, mask: 3 },
        });
      const own = body.vertices.map((p) => ({
        x: (p.x - body.position.x) * 1.04,
        y: (p.y - body.position.y) * 1.04,
      }));
      // the body sits on its own centre of weight, so the chocolate has to move with it
      const mid = M.Vertices.centre(M.Vertices.hull(pts.map((p) => ({ ...p })) as Matter.Vertex[])),
        studs = more.studs?.map((stud) => stud.map((p) => ({ x: p.x - mid.x, y: p.y - mid.y })));
      let chips: Path2D | undefined;
      if (studs) {
        chips = new Path2D();
        for (const stud of studs) outline(stud, chips, 0.3);
      }
      return {
        body,
        colour,
        wait: 0,
        breaks: 0,
        ...more,
        studs,
        chips,
        shape: outline(own, undefined, more.studs ? 0.14 : 0.26),
      };
    };

    /** A rough lump with this many corners. */
    const lump = (r: number, corners: number, flat: number, rnd: () => number): Point[] =>
      Array.from({ length: corners }, (_, i) => {
        const a = ((i + rnd() * 0.7) / corners) * Math.PI * 2,
          q = r * (0.8 + rnd() * 0.42);
        return { x: q * Math.cos(a), y: q * Math.sin(a) * flat };
      });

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
      engine.gravity.y = PULL;
      w.lid = false;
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
      let room = width * deep * 0.33;
      w.crumbs = [];
      // the big ones: pieces of the bitten house, chocolate and all, and they can be broken
      const bigs = width < 700 ? 3 : width < 1300 ? 5 : 6;
      for (let n = 0; n < bigs; n++) {
        const R = Math.min(46, deep * (0.34 + rnd() * 0.07)),
          flat = 0.76 + rnd() * 0.2,
          studs: Point[][] = [];
        for (let i = 0; i < 7; i++) {
          const a = (i / 6) * Math.PI * 2 + rnd() * 0.6,
            q = i === 6 ? 0 : R * (0.5 + rnd() * 0.14),
            at = { x: q * Math.cos(a), y: q * Math.sin(a) * flat };
          studs.push(
            lump(R * (0.1 + rnd() * 0.08), 5, 0.9, rnd).map((p) => ({
              x: p.x + at.x,
              y: p.y + at.y,
            })),
          );
        }
        const big = make(
          lump(R, 8, flat, rnd),
          Math.min(
            width - R * 1.3,
            Math.max(R * 1.3, ((n + 0.5 + (rnd() - 0.5) * 0.5) / bigs) * width),
          ),
          -R * 2 - rnd() * 60,
          COOKIE[0],
          { studs, breaks: 2, wait: n * 5 },
        );
        M.Body.setAngle(big.body, (rnd() - 0.5) * 1.2);
        M.Body.setAngularVelocity(big.body, (rnd() - 0.5) * 0.05);
        w.crumbs.push(big);
      }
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
        const flat = 0.58 + rnd() * 0.4,
          near = rnd() < 0.3,
          x = near ? bite + (rnd() + rnd() + rnd() - 1.5) * width * 0.16 : rnd() * width,
          colours = cookie ? COOKIE : CHOC;
        const crumb = make(
          lump(r, 5 + Math.floor(rnd() * 3), flat, rnd),
          Math.min(width - r - 2, Math.max(r + 2, x)),
          -r - 10 - rnd() * 90,
          colours[Math.floor(rnd() * colours.length)],
          // poured out over a second or so, the big pieces first
          { wait: 8 + Math.floor(rnd() * 55 + (r < 5 * k ? 22 : 0)) },
        );
        M.Body.setAngle(crumb.body, rnd() * 6.28);
        M.Body.setAngularVelocity(crumb.body, (rnd() - 0.5) * 0.12);
        w.crumbs.push(crumb);
        room -= r * r * 2.9 * flat;
      }
      w.steps = 0;
      w.quiet = 0;
      w.tip = null;
    };

    /** Cracks the piece under (or right beside) the finger, from the spot that was touched. */
    snap.current = (at) => {
      const { M, engine } = w;
      if (!M || !engine) return false;
      let best: Crumb | null = null,
        gap = TIP + 10;
      for (const p of w.crumbs) {
        if (!p.breaks || p.wait >= w.steps) continue;
        const v = p.body.vertices;
        let d = M.Vertices.contains(v, at as Matter.Vector) ? 0 : 1e9;
        v.forEach((a, i) => {
          const b = v[(i + 1) % v.length],
            l = (b.x - a.x) ** 2 + (b.y - a.y) ** 2,
            t = Math.min(
              1,
              Math.max(0, ((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y)) / l),
            );
          d = Math.min(d, Math.hypot(a.x + (b.x - a.x) * t - at.x, a.y + (b.y - a.y) * t - at.y));
        });
        if (M.Vertices.contains(v, at as Matter.Vector)) d = 0;
        if (d < gap) {
          gap = d;
          best = p;
        }
      }
      if (!best) return false;
      const old = best,
        { body } = old,
        co = Math.cos(body.angle),
        si = Math.sin(body.angle);
      // the piece in its own space, as it was before it turned
      const own = body.vertices.map((p) => {
        const x = p.x - body.position.x,
          y = p.y - body.position.y;
        return { x: x * co + y * si, y: y * co - x * si };
      });
      const tx = at.x - body.position.x,
        ty = at.y - body.position.y,
        // cracks start near the touch, but far enough in to make proper pieces
        o = { x: (tx * co + ty * si) * 0.4, y: (ty * co - tx * si) * 0.4 };
      const ways = old.breaks === 2 ? 4 : 3,
        turn = Math.random() * 6.28,
        rays = Array.from(
          { length: ways },
          (_, i) => turn + ((i + (Math.random() - 0.5) * 0.45) / ways) * 6.283,
        );
      M.Composite.remove(engine.world, body);
      w.crumbs.splice(w.crumbs.indexOf(old), 1);
      const fling = (c: Crumb, dx: number, dy: number, force: number) => {
        const l = Math.hypot(dx, dy) || 1;
        M.Body.setVelocity(c.body, {
          x: body.velocity.x + (dx / l) * force,
          y: body.velocity.y + (dy / l) * force * 0.5 - force * 0.55,
        });
        M.Body.setAngularVelocity(c.body, (Math.random() - 0.5) * 0.07);
        M.Composite.add(engine.world, c.body);
        w.crumbs.push(c);
      };
      rays.forEach((a, i) => {
        const b = rays[(i + 1) % ways];
        let part = cut(cut(own, o, a), o, b + Math.PI);
        if (part.length < 3) return;
        const mid = M.Vertices.centre(part as Matter.Vertex[]),
          area = Math.abs(M.Vertices.area(part as Matter.Vertex[], true));
        if (area < 20) return;
        // a hair smaller, so the pieces are not born wedged into each other
        part = part.map((p) => ({
          x: mid.x + (p.x - mid.x) * 0.95,
          y: mid.y + (p.y - mid.y) * 0.95,
        }));
        const studs = (old.studs ?? [])
          .map((stud) => stud.map((p) => ({ x: p.x - mid.x, y: p.y - mid.y })))
          .filter((stud) => stud.length > 2);
        const px = mid.x * co - mid.y * si,
          py = mid.x * si + mid.y * co;
        const piece = make(
          part.map((p) => ({ x: p.x - mid.x, y: p.y - mid.y })),
          body.position.x + px,
          body.position.y + py,
          old.colour,
          { studs, breaks: area > 240 ? old.breaks - 1 : 0, wait: -1 },
        );
        M.Body.setAngle(piece.body, body.angle);
        fling(piece, px - (o.x * co - o.y * si), py - (o.x * si + o.y * co), 1.5);
      });
      // and the dust that comes with it
      const dust = w.crumbs.length > 330 ? 0 : old.breaks === 2 ? 9 : 5;
      for (let i = 0; i < dust; i++) {
        const a = Math.random() * 6.28,
          q = 3 + Math.random() * 9;
        fling(
          make(
            lump(1.7 + Math.random() * 1.9, 5, 0.85, Math.random),
            body.position.x + (o.x * co - o.y * si) + q * Math.cos(a),
            body.position.y + (o.x * si + o.y * co) + q * Math.sin(a),
            Math.random() < 0.7 ? COOKIE[i % 2] : CHOC[i % 3],
            { wait: -1 },
          ),
          Math.cos(a),
          Math.sin(a),
          1.2 + Math.random() * 1.6,
        );
      }
      return true;
    };

    /** Closes the top of the footer, following the scallops, once every crumb is inside. */
    const close = () => {
      const { M, engine } = w;
      if (!M || !engine || w.crumbs.some((p) => p.wait >= w.steps || p.body.bounds.min.y < HEM.r))
        return;
      const wall = { isStatic: true, friction: 1, frictionStatic: 2, restitution: 0 },
        half = Math.ceil(w.width / 2 / HEM.every),
        lid = [M.Bodies.rectangle(w.width / 2, -60, w.width + 600, 120, wall)];
      for (let i = -half; i <= half; i++)
        lid.push(M.Bodies.circle(w.width / 2 + i * HEM.every, -1, HEM.r, wall));
      M.Composite.add(engine.world, lid);
      w.lid = true;
      for (const { body } of w.crumbs) Object.assign(body, grip());
    };

    /** Points the pull the way the phone is held. */
    const lean = () => {
      const { x, y } = tilt,
        pull = w.engine!.gravity;
      // nobody holds a phone straight, so they only leave the bottom when it is truly turned over
      if (y < -0.45 && !w.over) {
        w.over = true;
        turnedOver();
      } else if (y > -0.2) w.over = false;
      const level = Math.sign(x) * Math.max(0, Math.abs(x) - 0.08),
        gx = clamp(level * 2.4, -1, 1) * PULL,
        gy = (w.over ? Math.min(y, -0.45) : Math.max(y, 0.45)) * PULL;
      pull.x += (gx - pull.x) * 0.25;
      pull.y += (gy - pull.y) * 0.25;
      if (!tilt.jolt) return;
      const l = Math.hypot(pull.x, pull.y) || 1;
      for (const { body } of w.crumbs) {
        const own = (0.5 + ((body.id * 37) % 60) / 100) * 6 * tilt.jolt;
        w.M!.Body.setVelocity(body, {
          x: body.velocity.x - (pull.x / l) * own + (((body.id * 53) % 100) / 100 - 0.5) * 2,
          y: body.velocity.y - (pull.y / l) * own,
        });
      }
      tilt.jolt = 0;
    };

    step.current = () => {
      const { M, engine } = w;
      if (!M || !engine) return;
      if (tilt.on) {
        if (!w.lid) close();
        if (w.lid) lean();
      }
      const pull = engine.gravity,
        heft = Math.hypot(pull.x, pull.y) || 1,
        down = { x: pull.x / heft, y: pull.y / heft };
      for (const p of w.crumbs) if (p.wait === w.steps) M.Composite.add(engine.world, p.body);
      w.steps++;
      if (w.target) {
        if (!w.tip) {
          // the fingertip grows from nothing, so arriving in a pile parts it instead of blasting it
          w.tipSize = 2;
          w.tip = M.Bodies.circle(w.target.x, w.target.y, 2, {
            isStatic: true,
            friction: 0.5,
            collisionFilter: { category: 2, mask: 1 },
          });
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
        // nothing that is pushed shoots off upwards, and nothing lands like a hammer
        const v = body.velocity,
          along = v.x * down.x + v.y * down.y,
          off = along < -5.5 ? -5.5 - along : w.lid && along > 13 ? 13 - along : 0;
        if (off) M.Body.setVelocity(body, { x: v.x + down.x * off, y: v.y + down.y * off });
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
      for (const { body, shape, colour, wait, chips } of w.crumbs) {
        if (wait >= w.steps) continue;
        const co = Math.cos(body.angle) * d,
          si = Math.sin(body.angle) * d;
        g.setTransform(co, si, -si, co, body.position.x * d, body.position.y * d);
        g.fillStyle = colour;
        g.fill(shape);
        if (chips) {
          g.save();
          g.clip(shape);
          g.fillStyle = CHOC[0];
          g.fill(chips);
          g.restore();
        }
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
      readyTilt();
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
      if (w.lid || w.target.y > w.height - el.offsetHeight - TIP * 2) wake();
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
        x = e.clientX - r.left;
      if (snap.current({ x, y: e.clientY - r.top })) {
        navigator.vibrate?.(14);
        wake();
        return;
      }
      const reach = Math.max(110, w.width * 0.13);
      for (const { body, wait } of w.crumbs) {
        const d = Math.abs(body.position.x - x);
        if (d > reach || wait >= w.steps) continue;
        const f = (1 - d / reach) ** 1.5,
          own = 0.7 + ((body.id * 37) % 60) / 100;
        w.M.Body.setVelocity(body, {
          x: body.velocity.x + (((body.id * 53) % 100) / 100 - 0.5) * 1.4 * f,
          y: body.velocity.y - 4.4 * f * own * (w.over ? -1 : 1),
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
    if (tilt.on) {
      // off the screen it costs nothing, and a steady hand lets it sleep
      const left = document.documentElement.scrollHeight - innerHeight - scrollY;
      if (left > w.height) w.awake = false;
      else if (tilt.jolt || !w.lid || Math.hypot(tilt.x - w.felt.x, tilt.y - w.felt.y) > 0.05) {
        w.felt = { x: tilt.x, y: tilt.y };
        w.awake = true;
        w.quiet = w.since = 0;
      }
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
