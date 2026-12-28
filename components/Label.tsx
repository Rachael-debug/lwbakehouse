/** Button text that rolls over on hover. */
export function Label({ children }: { children: string }) {
  return (
    <span className="rl" data-t={children}>
      <b>{children}</b>
    </span>
  );
}
