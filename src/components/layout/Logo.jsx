import { APP_NAME } from '../../lib/api';
import { COMPANY } from '../../lib/company';

/** The operator's strapline, shown under the wordmark in the header lockup. */
export const APP_TAGLINE = COMPANY.tagline;

/**
 * The PP Track identity, in its two forms.
 *
 * `LogoMark` is the circular emblem alone, for a favicon or a narrow header
 * where a 3:1 wordmark would have to shrink past reading size. `LogoWordmark`
 * is the full horizontal lockup, which already contains the name - so it
 * carries the name as its `alt` text and nothing renders the name again
 * beside it. A screen reader should hear the operator once.
 *
 * Both are cut from the single supplied artwork, so the mark and the wordmark
 * cannot drift apart.
 */
export function LogoMark({ className = 'h-9 w-9' }) {
  return <img src="/logo-mark.png" alt="" className={`${className} shrink-0 object-contain`} />;
}

export function LogoWordmark({ className = 'h-9' }) {
  return (
    <img
      src="/logo-wordmark.png"
      alt={APP_NAME}
      className={`${className} w-auto shrink-0 object-contain`}
    />
  );
}

/**
 * Wordmark plus strapline - the header lockup.
 *
 * `withTagline` is off by default because the strapline only earns its line
 * where there is room beside it.
 */
export function LogoLockup({ className = '', wordmarkClassName = 'h-9', withTagline = false }) {
  return (
    <span className={`flex flex-col justify-center ${className}`}>
      <LogoWordmark className={wordmarkClassName} />
      {withTagline ? (
        <span className="mt-0.5 hidden text-[11px] font-semibold leading-tight tracking-tight text-slate-500 dark:text-slate-400 md:block">
          {APP_TAGLINE}
        </span>
      ) : null}
    </span>
  );
}
