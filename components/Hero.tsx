'use client';
import { useEffect, useRef } from 'react';
import { film, openingLogo } from '@/lib/film';
import { between, clamp, mix, prefersStill, progress, useFrame } from '@/lib/motion';

const COLS = 6,
  ROWS = 4,
  RATIO = 2400 / 1355;
/** Snapshots visible before you scroll: column, row, x, y, phone x, phone y, size, tilt. x and y are fractions of the screen. */
const SEEN = [
  [2, 1, 0.355, 0.7, 0.3, 0.36, 1.3, -7],
  [3, 1, 0.615, 0.71, 0.72, 0.47, 1.22, 5],
  [0, 1, 0.098, 0.335, 0.15, 0.49, 1.5, -5],
  [1, 1, 0.185, 0.565, 0.45, 0.59, 1.15, 7],
  [4, 2, 0.895, 0.33, 0.86, 0.345, 1.5, 6],
  [5, 1, 0.925, 0.64, 0.92, 0.6, 1.05, -8],
  [3, 0, 0.79, 0.565, 0.55, 0.265, 1.12, -4],
  [0, 3, 0.062, 0.69, 0.11, 0.645, 1.02, 9],
  [2, 3, 0.488, 0.745, 0.75, 0.665, 0.86, -4],
];
type Tile = {
  c: number;
  r: number;
  seen?: number[];
  angle: number;
  far: number;
  delay: number;
  tilt: number;
  size: number;
  phase: number;
};
const tiles: Tile[] = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out: Tile[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const seen = SEEN.find((s) => s[0] === c && s[1] === r),
        angle = Math.atan2(r - 1.5, c - 2.5) + (rnd() - 0.5) * 0.5;
      out.push({
        c,
        r,
        seen,
        angle,
        far: 1 + rnd() * 0.5,
        delay: seen ? rnd() * 0.12 : 0.1 + rnd() * 0.3,
        tilt: seen ? seen[7] : (rnd() - 0.5) * 60,
        size: seen ? seen[6] : 1.5 + rnd(),
        phase: rnd() * 6.28,
      });
    }
  return out.sort((a, b) => Number(!!a.seen) - Number(!!b.seen));
})();

/** Taped snapshots fly together into one breakfast table, which then fills the screen. */
export function Hero() {
  const section = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    words = useRef<HTMLDivElement>(null);
  const v = useRef({
    W: 0,
    H: 0,
    squash: 1,
    top: 0.255,
    D: 1,
    mx: 0,
    my: 0,
    ax: 0,
    ay: 0,
    still: false,
    photo: null as HTMLImageElement | null,
  });

  useEffect(() => {
    const s = v.current;
    s.still = prefersStill();
    const photo = new Image(),
      src =
        innerWidth * Math.min(devicePixelRatio, 2) > 1500 || innerWidth < 700
          ? '/images/table.webp'
          : '/images/table-s.webp';
    let again: ReturnType<typeof setTimeout>;
    photo.onerror = () => {
      again = setTimeout(() => (photo.src = src), 2000);
    };
    photo.src = src;
    s.photo = photo;
    const size = () => {
      const c = canvas.current!,
        r = c.parentElement!.getBoundingClientRect();
      s.W = r.width;
      s.H = r.height;
      s.D = Math.min(devicePixelRatio || 1, 2, 2600 / s.W);
      // Phones: the photos fill the gap between the logo and the words
      const logo = openingLogo(s.W, innerHeight);
      s.top = (logo.y + logo.h + s.W * 0.135) / s.H;
      s.squash = clamp(
        (words.current!.offsetTop - 14 - s.W * 0.11 - s.top * s.H) / (s.H * 0.41),
        0.25,
        1,
      );
      c.width = s.W * s.D;
      c.height = s.H * s.D;
    };
    const mouse = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        s.mx = e.clientX / innerWidth - 0.5;
        s.my = e.clientY / innerHeight - 0.5;
      }
    };
    size();
    document.fonts.ready.then(() => canvas.current && size());
    film.p = progress(section.current!);
    addEventListener('resize', size);
    addEventListener('pointermove', mouse);
    return () => {
      clearTimeout(again);
      photo.onerror = null;
      removeEventListener('resize', size);
      removeEventListener('pointermove', mouse);
    };
  }, []);

  useFrame((ms) => {
    const el = section.current,
      s = v.current;
    if (!el || !s.photo) return;
    const want = progress(el);
    film.p += (want - film.p) * (s.still ? 1 : 0.13);
    if (Math.abs(want - film.p) < 0.0002) film.p = want;
    if (el.getBoundingClientRect().bottom > -20) draw(ms);
  });

  function draw(ms: number) {
    const s = v.current,
      { W, H, D } = s,
      g = canvas.current!.getContext('2d', { alpha: false })!,
      pic = s.photo!,
      p = film.p,
      tall = W < H * 0.75;
    g.setTransform(D, 0, 0, D, 0, 0);
    g.fillStyle = '#fbd458';
    g.fillRect(0, 0, W, H);
    s.ax += (s.mx - s.ax) * 0.06;
    s.ay += (s.my - s.ay) * 0.06;
    const grow = between(p, 0.6, 0.86),
      small = tall ? W * 0.9 : Math.min(W * 0.7, (H - 150) * RATIO);
    const w = mix(small, Math.max(W, H * RATIO) * 1.002, grow),
      h = w / RATIO,
      x0 = (W - w) / 2,
      y0 = mix((tall ? H * 0.47 : H / 2 + 30) - h / 2, (H - h) / 2, grow),
      cw = w / COLS,
      ch = h / ROWS;
    if (pic.complete && pic.naturalWidth) {
      if (p > 0.6) g.drawImage(pic, x0, y0, w, h);
      else for (const t of tiles) drawTile(t);
    }
    const o = 1 - clamp((p - 0.03) / 0.08),
      say = words.current!;
    say.style.opacity = String(o);
    say.style.visibility = o ? 'visible' : 'hidden';

    function drawTile(t: Tile) {
      const iw = pic.naturalWidth / COLS,
        ih = pic.naturalHeight / ROWS;
      const e = s.still ? (p > 0.3 ? 1 : 0) : between(p, 0.05 + t.delay, 0.36 + t.delay * 0.62);
      if (!t.seen && e === 0) return;
      const reach = Math.hypot(W, H) * 0.75 * t.far;
      const sx = t.seen ? W * t.seen[tall ? 4 : 2] : W / 2 + Math.cos(t.angle) * reach,
        sy = t.seen
          ? H * (tall ? s.top + (t.seen[5] - 0.265) * s.squash : t.seen[3])
          : H / 2 + Math.sin(t.angle) * reach;
      const loose = 1 - e,
        live = s.still ? 0 : loose,
        depth = t.size * 32 * live,
        white = Math.min(1, loose * 3);
      const arc = Math.sin(e * Math.PI) * H * 0.07 * (t.c % 2 ? 1 : -1) * (t.seen ? 1 : 0.4);
      const X = mix(sx, x0 + (t.c + 0.5) * cw, e) - s.ax * depth,
        Y =
          mix(sy, y0 + (t.r + 0.5) * ch, e) +
          Math.sin(ms / 1500 + t.phase) * 5 * live +
          arc -
          s.ay * depth;
      const z = mix(t.size * (tall ? 1.75 * (0.45 + 0.55 * s.squash) : 1), 1, e),
        tw = cw * z,
        th = ch * z,
        b = tw * 0.055 * white;
      g.save();
      g.translate(X, Y);
      g.rotate(((t.tilt + Math.sin(ms / 2100 + t.phase) * 1.2 * live) * loose * Math.PI) / 180);
      if (loose > 0.004) {
        g.fillStyle = `rgba(90,40,0,${0.17 * white})`;
        g.fillRect(
          -tw / 2 - b + 5 * live + 2,
          -th / 2 - b + 11 * live + 2,
          tw + b * 2,
          th + b * 3.4,
        );
        g.fillStyle = '#fffaf0';
        g.fillRect(-tw / 2 - b, -th / 2 - b, tw + b * 2, th + b * (2 + 1.2 * white));
      }
      const seam = e > 0.995 ? 0.4 : 0;
      g.drawImage(
        pic,
        t.c * iw,
        t.r * ih,
        iw,
        ih,
        -tw / 2 - seam,
        -th / 2 - seam,
        tw + seam * 2,
        th + seam * 2,
      );
      if (t.seen && loose > 0.35) {
        const a = tw * 0.36,
          k = tw * 0.12,
          q = a / 9;
        g.globalAlpha = clamp((loose - 0.35) * 3) * 0.92;
        g.translate(0, -th / 2 - b);
        g.rotate(0.07 * (t.c - 2));
        g.fillStyle = '#fff6e2';
        g.fillRect(-a / 2, -k / 2, a, k);
        g.fillStyle = 'rgba(196,22,31,.55)';
        for (let i = 0; i < 9; i += 2) g.fillRect(-a / 2 + i * q, -k / 2, q, k);
        g.fillRect(-a / 2, -k / 6, a, k / 3);
      }
      g.restore();
    }
  }

  return (
    <section id="film" ref={section} aria-label="La Weekend Bakehouse">
      <h1 className="sr">La Weekend Bakehouse: cookies, banana bread and brownies</h1>
      <div id="stage">
        <canvas
          id="c"
          ref={canvas}
          role="img"
          aria-label="Snapshots of cookies, banana bread, brownies, cherries and daisies fly together to form one sunny breakfast table."
        />
        <div id="say" ref={words}>
          <p>Cookies, banana bread and brownies for slow mornings.</p>
          <a className="pill" href="#favourites">
            <span className="rl" data-t="Order for the weekend">
              <b>Order for the weekend</b>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
