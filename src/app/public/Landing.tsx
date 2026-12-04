import { useEffect, useState } from 'react';
import { Link } from '../router/Link';
import { LOGO_MARK_URL } from '../ui/Logo';
import { AppPreview } from './landing/AppPreview';
import { HeroCards } from './landing/HeroCards';

/**
 * Public landing page: one screen, no scroll, no header or footer (the router gives it the `hero`
 * layout). Static copy and made-up content, no application data, nothing from the protected area.
 * The floating cards, the preview window and the background are decorative and hidden from
 * assistive technology, so the only things that take focus are the three links.
 */
const PILL =
  'inline-flex select-none items-center justify-center rounded-full font-medium transition-all duration-fast ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]';

function useTabVisible(): boolean {
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden');
  useEffect(() => {
    const update = (): void => {
      setVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return visible;
}

export default function LandingView() {
  const visible = useTabVisible();
  return (
    <div
      data-drift={visible ? 'running' : 'paused'}
      className="dw-hero-bg relative isolate h-full w-full overflow-hidden text-fg [font-size:clamp(9px,0.977vw,14.5px)]"
    >
      <HeroCards />
      <AppPreview />

      <div className="absolute right-[2%] top-[2%] z-10 flex items-center gap-[0.8em] text-[1.3em] max-md:text-[13px]">
        <Link
          to="/login"
          className={`${PILL} h-8 border border-ocean-light bg-panel/60 px-4 text-fg backdrop-blur-sm hover:bg-accent-soft hover:shadow-sm`}
        >
          Log in
        </Link>
        <Link
          to="/register"
          className={`${PILL} h-8 bg-btn px-4 text-btn-fg shadow-sm hover:bg-btn-hover hover:shadow-md`}
        >
          Get started
        </Link>
      </div>

      <div className="dw-enter absolute inset-x-0 top-[17%] z-10 flex flex-col items-center px-[4%] text-center">
        <div className="flex items-center gap-2 text-base font-medium">
          <img src={LOGO_MARK_URL} alt="" width={22} height={22} className="size-[22px]" />
          Data World
        </div>
        <h1 className="mt-[5.5vh] max-w-[11em] text-[clamp(2.125rem,min(6.25vw,9.4vh),5rem)] lg:text-[clamp(2.125rem,min(5vw,8vh),4.5rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-fg">
          Visualize, and interact with data
        </h1>
        <p className="mt-[2.2vh] max-w-[26em] text-[clamp(1rem,1.86vw,1.5rem)] leading-[1.4] text-fg-muted">
          Meet DataWorld. Your workspace for visualizing and interacting with data
        </p>
        <Link
          to="/register"
          className={`${PILL} mt-[6vh] h-12 w-36 bg-btn text-base text-btn-fg shadow-md hover:bg-btn-hover hover:shadow-lg`}
        >
          Get started
        </Link>
      </div>
    </div>
  );
}
