/**
 * Placeholder logo (ui-redesign design 10, UI-9). The mark is the single file
 * `public/brand/logo.svg`; replacing that file and running `npm run brand:icons` swaps the logo
 * everywhere, including the favicon and the app icons. The word mark is text in the interface font.
 */
export const LOGO_MARK_URL = `${import.meta.env.BASE_URL}brand/logo.svg`;

const MARK_SIZE = { sm: 24, md: 32, lg: 48 } as const;
const TEXT_SIZE = { sm: 'text-body', md: 'text-h3', lg: 'text-h2' } as const;

interface LogoProps {
  size?: keyof typeof MARK_SIZE;
  /** Hide the word mark visually. The name "Data World" stays available to assistive technology. */
  markOnly?: boolean;
  className?: string;
}

export function Logo({ size = 'md', markOnly = false, className = '' }: LogoProps) {
  const px = MARK_SIZE[size];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`.trim()}>
      <img src={LOGO_MARK_URL} alt="" width={px} height={px} className="shrink-0" />
      <span className={markOnly ? 'sr-only' : `${TEXT_SIZE[size]} font-semibold tracking-tight`}>
        Data World
      </span>
    </span>
  );
}
