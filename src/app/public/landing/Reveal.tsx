import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Scroll reveal (design 6, UI-8 AC4). Content is visible by default. Only after JavaScript has run
 * and an `IntersectionObserver` exists does a section become hidden, and it is shown again when
 * 15% of it is in view. So no script, a slow device and a browser without the API all show
 * everything. Reduced motion keeps the fade and drops the movement (see `index.css`).
 */
type RevealState = 'visible' | 'hidden' | 'shown';

type Callback = (shown: boolean) => void;
const callbacks = new WeakMap<Element, Callback>();
let shared: IntersectionObserver | null = null;

function observer(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  shared ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        callbacks.get(entry.target)?.(true);
        shared?.unobserve(entry.target);
      }
    },
    { threshold: 0.15 },
  );
  return shared;
}

export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RevealState>('visible');

  useEffect(() => {
    const el = ref.current;
    const io = observer();
    if (!el || !io) return;
    callbacks.set(el, () => {
      setState('shown');
    });
    setState('hidden');
    io.observe(el);
    return () => {
      io.unobserve(el);
      callbacks.delete(el);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={state}
      className={`dw-fade group transition-[opacity,translate] duration-reveal ease-out ${
        state === 'hidden' ? 'translate-y-3 opacity-0' : 'translate-y-0 opacity-100'
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}
