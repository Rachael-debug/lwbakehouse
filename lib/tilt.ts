'use client';
import { useSyncExternalStore } from 'react';
import { prefersStill } from './motion';

/**
 * off: no sensor, or the visitor said no. ask: an iPhone, which needs a tap first.
 * on: readings are coming in. played: the phone has been turned over at least once.
 */
type State = 'off' | 'ask' | 'on' | 'played';

/** Which way is really down, as seen on the screen: x to the right, y to the foot of the page. */
export const tilt = { on: false, x: 0, y: 1, jolt: 0 };

let state: State = 'off',
  listening = false,
  lastJolt = 0;
const heard = new Set<() => void>();
const become = (next: State) => {
  if (next === state) return;
  state = next;
  heard.forEach((f) => f());
};

type Asks = { requestPermission?: () => Promise<string> };
const gated = () =>
  (window.DeviceOrientationEvent as unknown as Asks | undefined)?.requestPermission !== undefined;
const aPhone = () =>
  matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window && !prefersStill();

const turned = (e: DeviceOrientationEvent) => {
  if (e.beta === null || e.gamma === null) return;
  const b = (e.beta * Math.PI) / 180,
    g = (e.gamma * Math.PI) / 180,
    // down, measured against the phone itself: right edge, then top edge
    right = Math.cos(b) * Math.sin(g),
    top = -Math.sin(b),
    // then against the page, which may have rotated to follow the phone
    a = ((screen.orientation?.angle ?? Number(window.orientation ?? 0)) * Math.PI) / 180,
    x = right * Math.cos(a) - top * Math.sin(a),
    y = -(right * Math.sin(a) + top * Math.cos(a));
  const k = tilt.on ? 0.3 : 1;
  tilt.x += (x - tilt.x) * k;
  tilt.y += (y - tilt.y) * k;
  tilt.on = true;
  if (state !== 'played') become('on');
};
const shaken = (e: DeviceMotionEvent) => {
  const a = e.acceleration;
  if (!a) return;
  const hard = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
  if (hard < 13 || e.timeStamp - lastJolt < 260) return;
  lastJolt = e.timeStamp;
  tilt.jolt = Math.min(1, hard / 28);
};
const listen = () => {
  if (listening) return;
  listening = true;
  addEventListener('deviceorientation', turned);
  addEventListener('devicemotion', shaken);
};

/** Starts reading the sensors, and offers the button only if the phone is keeping them back. */
export function readyTilt() {
  if (listening || state !== 'off' || !aPhone()) return;
  listen();
  // some browsers have the permission but do not insist on it, so wait and see
  if (gated())
    setTimeout(() => {
      if (!tilt.on) become('ask');
    }, 700);
}

/** Has to be called straight from a tap, or the iPhone will not show its question. */
export async function askTilt() {
  const ask = (E: unknown) => (E as Asks | undefined)?.requestPermission?.() ?? 'granted';
  try {
    const [turn] = await Promise.all([
      ask(window.DeviceOrientationEvent),
      ask(window.DeviceMotionEvent),
    ]);
    if (turn === 'granted') listen();
  } catch {
    // refused, or an in-app browser that blocks it: the crumbs carry on as before
  }
  if (state === 'ask') become('off');
}
export const turnedOver = () => become('played');

const subscribe = (f: () => void) => {
  heard.add(f);
  return () => {
    heard.delete(f);
  };
};
export const useTilt = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => 'off' as State,
  );
