import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
} from '../icons';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseDateValue(value) {
  if (!value) return null;
  const [year, month, day] = String(value).split('-').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function formatDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(date) {
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatShortDate(date) {
  return `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}, ${date.getFullYear()}`;
}

function isSameDay(a, b) {
  return (
    Boolean(a && b) &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Custom date picker popover styled after the clean rounded calendar card:
 * - Trigger button with calendar icon, full formatted date (`February 8, 2026`),
 *   and up/down chevron.
 * - Calendar popover with bordered `<` / `>` month buttons, bold month/year title,
 *   weekday abbreviations, soft pill + dash indicator for today, solid brand blue
 *   rounded square for the selected date, and muted out-of-month days.
 */
export function DatePickerField({
  id: providedId,
  label,
  value,
  onChange,
  min,
  max,
  disabled = false,
  invalid = false,
  divided = false,
  hideIconOnMobile = false,
  placeholder = 'Select date',
  align = 'left',
  describedBy,
  className = '',
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const dialogId = `${id}-calendar`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const selectedDate = useMemo(() => parseDateValue(value), [value]);
  const minDate = useMemo(() => parseDateValue(min), [min]);
  const maxDate = useMemo(() => parseDateValue(max), [max]);
  const today = useMemo(() => startOfDay(new Date()), []);

  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = selectedDate || minDate || today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  // Sync displayed month when opening so the selected/min date is always in view.
  useEffect(() => {
    if (!open) return;
    const base = selectedDate || minDate || today;
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
  }, [open, selectedDate, minDate, today]);

  // Close on outside click or Escape key.
  useEffect(() => {
    if (!open) return undefined;

    function handleMouseDown(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const start = new Date(year, month, 1 - firstWeekday);

    // Always render 6 weeks (42 cells) so the popover height stays stable.
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const isCurrentMonth = date.getMonth() === month && date.getFullYear() === year;
      const isDisabled =
        (minDate && date < minDate) || (maxDate && date > maxDate);
      return {
        key: formatDateValue(date),
        date,
        day: date.getDate(),
        isCurrentMonth,
        isToday: isSameDay(date, today),
        isSelected: isSameDay(date, selectedDate),
        isDisabled: Boolean(isDisabled),
      };
    });
  }, [viewMonth, minDate, maxDate, today, selectedDate]);

  const canGoPrev = useMemo(() => {
    if (!minDate) return true;
    const prevMonthEnd = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 0);
    return prevMonthEnd >= minDate;
  }, [viewMonth, minDate]);

  const canGoNext = useMemo(() => {
    if (!maxDate) return true;
    const nextMonthStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
    return nextMonthStart <= maxDate;
  }, [viewMonth, maxDate]);

  function handleSelectDay(day) {
    if (day.isDisabled) return;
    onChange(day.key);
    setOpen(false);
    triggerRef.current?.focus();
  }

  const popoverAlignClasses =
    align === 'right'
      ? 'right-0 sm:left-0 sm:right-auto'
      : 'left-0';

  return (
    <div
      ref={containerRef}
      className={[
        'relative flex min-w-0 items-center rounded-xl transition',
        divided ? 'xl:border-l xl:border-slate-200/80 dark:xl:border-night-border' : '',
        open
          ? 'bg-white ring-2 ring-brand-400/80 dark:bg-night-alt dark:ring-brand-400/70'
          : invalid
            ? 'bg-red-50 ring-1 ring-inset ring-red-300 dark:bg-red-950/30 dark:ring-red-800'
            : 'bg-slate-50/80 hover:bg-slate-100/80 dark:bg-night-alt/50 dark:hover:bg-night-alt xl:bg-transparent xl:hover:bg-slate-50/70 dark:xl:bg-transparent dark:xl:hover:bg-night-alt/60',
        className,
      ].join(' ')}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        onClick={() => {
          if (!disabled) setOpen((current) => !current);
        }}
        className="tap-target flex w-full min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <CalendarIcon
          className={`h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300 ${
            hideIconOnMobile ? 'hidden sm:block' : ''
          }`}
        />

        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            {label}
          </span>
          <span
            className={[
              'block truncate text-sm font-semibold leading-6',
              selectedDate
                ? 'text-ink dark:text-white'
                : 'font-normal text-slate-400 dark:text-slate-500',
            ].join(' ')}
          >
            {selectedDate ? (
              <>
                <span className="sm:hidden">{formatShortDate(selectedDate)}</span>
                <span className="hidden sm:inline">{formatDisplayDate(selectedDate)}</span>
              </>
            ) : (
              placeholder
            )}
          </span>
        </span>

        <ChevronsUpDownIcon className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
      </button>

      {open ? (
        <div
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-label={`Choose ${label.toLowerCase()}`}
          className={`absolute top-full z-50 mt-2 w-[304px] max-w-[calc(100vw-2rem)] animate-fade-in rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xl shadow-ink/15 dark:border-night-border dark:bg-night-surface dark:shadow-black/50 ${popoverAlignClasses}`}
        >
          {/* Month navigation header */}
          <div className="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={!canGoPrev}
              aria-label="Previous month"
              onClick={() =>
                setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 dark:border-night-border dark:bg-night-alt dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>

            <h2 className="text-[15px] font-semibold tracking-tight text-ink dark:text-white">
              {MONTHS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
            </h2>

            <button
              type="button"
              disabled={!canGoNext}
              aria-label="Next month"
              onClick={() =>
                setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 dark:border-night-border dark:bg-night-alt dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="mb-1.5 grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="py-1 text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-y-1 text-center" role="grid">
            {calendarDays.map((cell) => {
              const baseClasses =
                'relative mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-xl text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500';

              let stateClasses = '';
              if (cell.isSelected) {
                stateClasses =
                  'bg-brand-600 font-semibold text-white shadow-sm shadow-brand-600/30 hover:bg-brand-700';
              } else if (cell.isDisabled) {
                stateClasses =
                  'cursor-not-allowed text-slate-300 dark:text-slate-600';
              } else if (cell.isToday) {
                stateClasses =
                  'bg-slate-100 font-semibold text-ink hover:bg-slate-200/80 dark:bg-night-alt dark:text-white dark:hover:bg-slate-700';
              } else if (cell.isCurrentMonth) {
                stateClasses =
                  'font-medium text-ink hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-night-alt';
              } else {
                stateClasses =
                  'font-normal text-slate-400 hover:bg-slate-50 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-night-alt/60 dark:hover:text-slate-300';
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={cell.isDisabled}
                  aria-label={formatDisplayDate(cell.date)}
                  aria-pressed={cell.isSelected}
                  aria-current={cell.isToday ? 'date' : undefined}
                  onClick={() => handleSelectDay(cell)}
                  className={`${baseClasses} ${stateClasses}`}
                >
                  <span className="leading-none">{cell.day}</span>
                  {cell.isToday ? (
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-[2px] w-1.5 rounded-full ${
                        cell.isSelected
                          ? 'bg-white/90'
                          : 'bg-slate-400 dark:bg-slate-400'
                      }`}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
