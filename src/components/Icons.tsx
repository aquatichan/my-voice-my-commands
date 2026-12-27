import type { SVGProps } from 'react';

type IconProps = { className?: string };

export function IconCheck({ className }: IconProps) {
  return (
    <svg className={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d="M2.6 8.6l3.4 3.4 7.4-8" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconCross({ className }: IconProps) {
  return (
    <svg className={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d="M3.2 3.2l9.6 9.6M12.8 3.2l-9.6 9.6" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

export function IconQuestion({ className }: IconProps) {
  return (
    <svg className={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M6.1 6.2c.1-1.1 1-1.8 2-1.8 1.2 0 2 .8 2 1.8 0 1.5-2 1.6-2 3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="8.1" cy="11.7" r="1" fill="currentColor" />
    </svg>
  );
}

/** Brand mark: a jagged signal, an enrollment ring, a smooth signal. Decorative. */
export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 40 24" width="34" height="21" aria-hidden="true" focusable="false" {...props}>
      <path d="M1 12h2.6l1.8-6.4 2 11.6 2.2-9.2 2.2 8.2 2-4.2h2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="12" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="20" cy="12" r="1.7" fill="#0B6B57" />
      <path d="M27 12h2.2c1.3 0 1.5-5.2 3-5.2s1.6 10.4 3.1 10.4c1.2 0 1.4-6.2 2.6-6.2h1.1" fill="none" stroke="#0B6B57" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
