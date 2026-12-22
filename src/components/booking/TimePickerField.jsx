import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronsUpDownIcon, ClockIcon } from '../icons';

const ITEM_HEIGHT = 44;
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS; // 220px
const CENTER_PAD = ITEM_HEIGHT * 2; // 88px above and below center slot

const HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));
const PERIODS = ['AM', 'PM'];

const HOUR_COPIES = 5;
const MINUTE_COPIES = 3;

function parse24HourTime(value) {
  const [rawHour, rawMinute] = String(value || '09:00').split(':').map(Number);
  const safeHour = Number.isFinite(rawHour) ? ((rawHour % 24) + 24) % 24 : 9;
  const safeMinute = Number.isFinite(rawMinute) ? ((rawMinute % 60) + 60) % 60 : 0;

  const period = safeHour >= 12 ? 'PM' : 'AM';
  const hour12 = safeHour % 12 === 0 ? 12 : safeHour % 12;

  return {
    hour: String(hour12).padStart(2, '0'),
    minute: String(safeMinute).padStart(2, '0'),
    period,
  };
}

function to24HourTime(hour12Str, minuteStr, period) {
  let hour = Number(hour12Str) % 12;
  if (period === 'PM') hour += 12;
  return `${String(hour).padStart(2, '0')}:${minuteStr}`;
}

function format12HourDisplay(value) {
  if (!value) return '';
  const { hour, minute, period } = parse24HourTime(value);
  return `${hour}:${minute} ${period}`;
}

/**
 * A single vertical drum-wheel column supporting touch swipe, mouse wheel,
 * click-to-select, scroll-snap settling, and keyboard arrow keys.
 */
function WheelColumn({ items, value, onChange, label, loop = false, copies = 1 }) {
  const containerRef = useRef(null);
  const settleTimerRef = useRef(null);
  const isRepositioningRef = useRef(false);

  const count = items.length;
  const middleCopy = loop ? Math.floor(copies / 2) : 0;

  const renderedItems = useMemo(() => {
    if (!loop) return items;
    const out = [];
    for (let copy = 0; copy < copies; copy += 1) {
      for (let i = 0; i < count; i += 1) {
        out.push(items[i]);
      }
    }
    return out;
  }, [items, loop, copies, count]);

  const activeBaseIndex = Math.max(0, items.indexOf(value));
  const [centeredVirtualIndex, setCenteredVirtualIndex] = useState(
    middleCopy * count + activeBaseIndex
  );

  // Position scroll cleanly when mounted or when external value changes.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const targetVirtual = middleCopy * count + activeBaseIndex;
    const targetTop = targetVirtual * ITEM_HEIGHT;
    isRepositioningRef.current = true;
    el.scrollTop = targetTop;
    setCenteredVirtualIndex(targetVirtual);
    requestAnimationFrame(() => {
      isRepositioningRef.current = false;
    });
    // Only snap when the column mounts; ongoing changes come from scroll/click.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, []);

  const recenterIfNeeded = useCallback(
    (virtualIdx) => {
      if (!loop) return virtualIdx;
      const el = containerRef.current;
      if (!el) return virtualIdx;
      const baseIdx = ((virtualIdx % count) + count) % count;
      const idealIdx = middleCopy * count + baseIdx;
      if (virtualIdx !== idealIdx) {
        isRepositioningRef.current = true;
        el.scrollTop = idealIdx * ITEM_HEIGHT;
        setCenteredVirtualIndex(idealIdx);
        requestAnimationFrame(() => {
          isRepositioningRef.current = false;
        });
      }
      return idealIdx;
    },
    [loop, count, middleCopy]
  );

  function handleScroll() {
    if (isRepositioningRef.current) return;
    const el = containerRef.current;
    if (!el) return;

    const maxIdx = renderedItems.length - 1;
    const rawIdx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clampedIdx = Math.max(0, Math.min(maxIdx, rawIdx));
    const baseIdx = loop ? ((clampedIdx % count) + count) % count : clampedIdx;

    setCenteredVirtualIndex(clampedIdx);
    const nextValue = items[baseIdx];
    if (nextValue !== undefined && nextValue !== value) {
      onChange(nextValue);
    }

    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      if (loop) {
        recenterIfNeeded(clampedIdx);
      }
    }, 140);
  }

  function scrollToVirtualIndex(virtualIdx) {
    const el = containerRef.current;
    if (!el) return;
    const maxIdx = renderedItems.length - 1;
    const clampedIdx = Math.max(0, Math.min(maxIdx, virtualIdx));
    const baseIdx = loop ? ((clampedIdx % count) + count) % count : clampedIdx;

    setCenteredVirtualIndex(clampedIdx);
    onChange(items[baseIdx]);
    el.scrollTo({ top: clampedIdx * ITEM_HEIGHT, behavior: 'smooth' });
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      scrollToVirtualIndex(centeredVirtualIndex + delta);
    }
  }

  return (
    <div
      ref={containerRef}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
      style={{
        height: `${WHEEL_HEIGHT}px`,
        paddingTop: `${CENTER_PAD}px`,
        paddingBottom: `${CENTER_PAD}px`,
        scrollSnapType: 'y mandatory',
      }}
      className="no-scrollbar relative z-10 flex-1 overflow-y-auto overscroll-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-400/70 rounded-xl"
    >
      {renderedItems.map((item, idx) => {
        const distance = Math.abs(idx - centeredVirtualIndex);
        const isSelected = distance === 0;

        let textClass = 'text-slate-300/70 dark:text-slate-600/80';
        if (isSelected) {
          textClass = 'font-medium text-ink dark:text-white';
        } else if (distance === 1) {
          textClass = 'font-normal text-slate-400 dark:text-slate-400';
        } else if (distance === 2) {
          textClass = 'font-normal text-slate-300/80 dark:text-slate-600';
        }

        return (
          <button
            key={`${item}-${idx}`}
            type="button"
            role="option"
            aria-selected={isSelected}
            tabIndex={-1}
            onClick={() => scrollToVirtualIndex(idx)}
            style={{
              height: `${ITEM_HEIGHT}px`,
              scrollSnapAlign: 'center',
            }}
            className={`flex w-full items-center justify-center text-[20px] tabular-nums tracking-tight transition-colors duration-100 select-none ${textClass}`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Custom wheel time picker popover matching the clean `Select time` design:
 * - Trigger shows clock icon, label, 12-hour formatted time (`09:00 AM`), and up/down chevron.
 * - Popover renders a 3-column scroll wheel (`HH : MM AM/PM`) with a rounded center
 *   highlight frame, progressive fading above/below, and `Cancel` / `Save` buttons.
 */
export function TimePickerField({
  id: providedId,
  label,
  value,
  onChange,
  disabled = false,
  invalid = false,
  divided = false,
  placeholder = 'Select time',
  describedBy,
  className = '',
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const dialogId = `${id}-timepicker`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [draftTime, setDraftTime] = useState(() => parse24HourTime(value));

  function toggleOpen() {
    if (disabled) return;
    setOpen((current) => {
      const next = !current;
      if (next) {
        setDraftTime(parse24HourTime(value));
      }
      return next;
    });
  }

  // Close on outside click or Escape.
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

  function handleSave() {
    onChange(to24HourTime(draftTime.hour, draftTime.minute, draftTime.period));
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleCancel() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  const displayValue = value ? format12HourDisplay(value) : '';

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
        onClick={toggleOpen}
        className="tap-target flex w-full min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <ClockIcon className="h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300" />

        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            {label}
          </span>
          <span
            className={[
              'block truncate text-sm font-semibold leading-6 tabular-nums',
              displayValue
                ? 'text-ink dark:text-white'
                : 'font-normal text-slate-400 dark:text-slate-500',
            ].join(' ')}
          >
            {displayValue || placeholder}
          </span>
        </span>

        <ChevronsUpDownIcon className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
      </button>

      {open ? (
        <div
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-label="Select time"
          className="absolute right-0 top-full z-50 mt-2 w-[268px] max-w-[calc(100vw-2rem)] animate-fade-in rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xl shadow-ink/15 dark:border-night-border dark:bg-night-surface dark:shadow-black/50 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 xl:left-auto xl:right-0 xl:translate-x-0"
        >
          <h2 className="mb-3 text-center text-[15px] font-semibold text-ink dark:text-white">
            Select time
          </h2>

          {/* Wheel container */}
          <div className="relative flex items-center" style={{ height: `${WHEEL_HEIGHT}px` }}>
            {/* Center selection border box */}
            <div
              aria-hidden="true"
              style={{ height: `${ITEM_HEIGHT}px` }}
              className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 rounded-xl border border-slate-200 bg-white dark:border-night-border dark:bg-night-alt/50"
            />

            {/* Soft top & bottom fade masks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-white via-white/75 to-transparent dark:from-night-surface dark:via-night-surface/75"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-white via-white/75 to-transparent dark:from-night-surface dark:via-night-surface/75"
            />

            <WheelColumn
              key={`hour-${value || 'default'}`}
              label="Hour"
              items={HOURS}
              value={draftTime.hour}
              onChange={(hour) => setDraftTime((prev) => ({ ...prev, hour }))}
              loop
              copies={HOUR_COPIES}
            />

            <span
              aria-hidden="true"
              className="pointer-events-none relative z-10 flex w-4 shrink-0 items-center justify-center pb-0.5 text-xl font-medium text-slate-400 dark:text-slate-400"
            >
              :
            </span>

            <WheelColumn
              key={`minute-${value || 'default'}`}
              label="Minute"
              items={MINUTES}
              value={draftTime.minute}
              onChange={(minute) => setDraftTime((prev) => ({ ...prev, minute }))}
              loop
              copies={MINUTE_COPIES}
            />

            <WheelColumn
              key={`period-${value || 'default'}`}
              label="AM or PM"
              items={PERIODS}
              value={draftTime.period}
              onChange={(period) => setDraftTime((prev) => ({ ...prev, period }))}
            />
          </div>

          {/* Action buttons */}
          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="tap-target rounded-xl px-3.5 py-2 text-sm font-medium text-ink transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-night-alt"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="tap-target rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-ink shadow-sm transition hover:bg-slate-50 dark:border-night-border dark:bg-night-alt dark:text-white dark:hover:bg-slate-700"
            >
              Save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
