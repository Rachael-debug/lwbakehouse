/** Shared between the hero and the header: how far the opening scene has played, 0 to 1. */
export const film = { p: 0 };

/** Width over height of public/images/logo-red.svg. */
export const LOGO = 759 / 350;

/** Where the logo sits on the opening screen, in pixels. The snapshots are arranged around it. */
export function openingLogo(W: number, H: number) {
  const tall = W < H * 0.75,
    w = tall ? Math.min(W * 0.8, H * 0.47) : Math.min(W * 0.48, H * 0.43 * LOGO),
    y = tall ? 74 : Math.max(78, H * 0.125);
  return { tall, x: (W - w) / 2, y, w, h: w / LOGO };
}
