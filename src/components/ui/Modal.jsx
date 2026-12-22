import { useEffect, useRef } from 'react';

/**
 * A modal dialog.
 *
 * The behaviour that matters is keyboard and focus: Escape closes it, focus
 * moves into it on open and back to whatever opened it on close, and Tab is
 * trapped inside while it is open. Without the trap, a keyboard user tabs
 * straight out into the page behind a dialog they cannot see past.
 *
 * On a narrow screen it is a bottom sheet rather than a centred box, which is
 * what the app does and what a thumb can reach.
 */
export function Modal({ open, onClose, title, description, children, footer, labelledBy }) {
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocused.current = document.activeElement;

    // Focus the panel itself rather than its first control: a search box that
    // takes focus immediately opens the on-screen keyboard over the content.
    panelRef.current?.focus();

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        if (
          event.target?.getAttribute?.('role') === 'combobox' &&
          event.target?.getAttribute?.('aria-expanded') === 'true'
        ) {
          return;
        }
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = overflow;
      // Returning focus is what stops a keyboard user being dumped at the top
      // of the document every time they close a dialog.
      previouslyFocused.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const headingId = labelledBy || 'modal-title';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="animate-fade-in relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl outline-none dark:bg-night-surface sm:max-h-[85vh] sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-4 dark:border-slate-800 sm:px-6">
          <div className="min-w-0">
            <h2 id={headingId} className="text-base font-semibold text-ink dark:text-white">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="tap-target -mr-1 -mt-1 shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
              <path d="M6.3 5.2 5.2 6.3 8.9 10l-3.7 3.7 1.1 1.1L10 11.1l3.7 3.7 1.1-1.1L11.1 10l3.7-3.7-1.1-1.1L10 8.9 6.3 5.2Z" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:px-6">{children}</div>

        {footer ? (
          <div className="border-t border-slate-100 p-4 dark:border-slate-800 sm:px-6">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
