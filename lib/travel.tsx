'use client';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { prefersStill } from './motion';

type Travel = { go: (href: string, photo?: HTMLElement | null) => void; home: () => void };
const Context = createContext<Travel>({ go: () => {}, home: () => {} });
export const useTravel = () => useContext(Context);

/**
 * Page changes as one surface. The photo that was pressed is named "bake", so the browser
 * carries it to the photo with the same name on the next page. Browsers without view
 * transitions simply change page.
 */
export function TravelProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  const cameFrom = useRef<{ y: number } | null>(null);

  useEffect(() => {
    // Coming home again: go back to the photo that was pressed.
    if (path === '/' && cameFrom.current && arrived.current)
      scrollTo({ top: cameFrom.current.y, behavior: 'instant' });
    if (path === '/') cameFrom.current = null;
    arrived.current?.();
    arrived.current = null;
  }, [path]);

  const run = useCallback((change: () => void, photo?: HTMLElement | null) => {
    if (!document.startViewTransition || prefersStill()) {
      arrived.current = () => {};
      return change();
    }
    if (photo) photo.style.viewTransitionName = 'bake';
    document
      .startViewTransition(
        () =>
          new Promise<void>((done) => {
            const timer = setTimeout(done, 3000);
            arrived.current = () => {
              clearTimeout(timer);
              done();
            };
            change();
          }),
      )
      .finished.catch(() => {})
      .finally(() => {
        if (photo) photo.style.viewTransitionName = '';
      });
  }, []);

  const go = useCallback(
    (href: string, photo?: HTMLElement | null) => {
      if (href === location.pathname) return;
      if (location.pathname === '/') cameFrom.current = { y: scrollY };
      run(() => router.push(href), photo);
    },
    [router, run],
  );
  const home = useCallback(
    () =>
      run(() =>
        router.push(cameFrom.current ? '/' : '/#favourites', { scroll: !cameFrom.current }),
      ),
    [router, run],
  );

  return <Context.Provider value={{ go, home }}>{children}</Context.Provider>;
}
