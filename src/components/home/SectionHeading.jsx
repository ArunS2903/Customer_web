import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../icons';

/**
 * The heading every band of the home page wears: a title with the brand rule
 * under it, and an optional way through to the full list on the right.
 *
 * One component rather than a heading written out per section, so the rule,
 * the weight and the baseline of the "view all" link cannot drift apart as
 * sections are added.
 */
export function SectionHeading({ title, description, actionTo, actionLabel, id }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2
          id={id}
          className="text-2xl font-extrabold tracking-tight text-ink dark:text-white sm:text-[28px]"
        >
          {title}
        </h2>
        {/* The short rule under the title, as in the reference */}
        <span className="mt-2 block h-1 w-12 rounded-full bg-cta-gradient" aria-hidden="true" />
        {description ? (
          <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">{description}</p>
        ) : null}
      </div>

      {actionTo ? (
        <Link
          to={actionTo}
          className="tap-target inline-flex items-center gap-1.5 rounded-lg text-sm font-bold text-brand-700 transition hover:gap-2.5 hover:underline dark:text-brand-300"
        >
          {actionLabel}
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
}
