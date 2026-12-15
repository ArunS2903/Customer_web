import { useId, useState } from 'react';

/**
 * Form controls.
 *
 * Every field wires `aria-invalid` and `aria-describedby` to its own error and
 * description nodes, so a screen reader announces the problem with the field
 * instead of leaving the customer to hunt for red text.
 */

const BASE_INPUT =
  'block w-full rounded-lg border-0 bg-white px-3.5 py-2.5 text-ink shadow-sm ' +
  'ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 ' +
  'focus:ring-2 focus:ring-inset focus:ring-brand-600 ' +
  'disabled:bg-slate-50 disabled:text-slate-500 sm:text-sm ' +
  'dark:bg-night-alt dark:text-slate-100 dark:ring-night-border ' +
  'dark:placeholder:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500';

const ERROR_INPUT = 'ring-red-400 focus:ring-red-500 dark:ring-red-500';

export { BASE_INPUT };

export function Label({ htmlFor, children, hint }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        {children}
      </label>
      {hint ? <span className="text-xs text-slate-400 dark:text-slate-500">{hint}</span> : null}
    </div>
  );
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-red-600 dark:text-red-400">
      {children}
    </p>
  );
}

export function TextField({
  label,
  error,
  hint,
  description,
  id: providedId,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;

  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      ) : null}

      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [error ? errorId : null, description ? descriptionId : null].filter(Boolean).join(' ') ||
          undefined
        }
        className={`${BASE_INPUT} ${error ? ERROR_INPUT : ''}`}
        {...rest}
      />

      {description ? (
        <p id={descriptionId} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      ) : null}

      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  description,
  id: providedId,
  className = '',
  rows = 3,
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;

  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      ) : null}

      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          [error ? errorId : null, description ? descriptionId : null].filter(Boolean).join(' ') ||
          undefined
        }
        className={`${BASE_INPUT} ${error ? ERROR_INPUT : ''}`}
        {...rest}
      />

      {description ? (
        <p id={descriptionId} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      ) : null}

      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12S18 18.5 12 18.5 2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M4 4l16 16M9.9 5.9A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.4 3.2M6.4 8A17 17 0 0 0 2.5 12S6 18.5 12 18.5c.9 0 1.7-.1 2.5-.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Password field with a show/hide toggle.
 *
 * Hidden by default here, unlike the admin panel: a customer may well be
 * booking a car on a train, and the admin panel's reasoning (an operator at
 * their own desk, and no confirm-password box to mistype) does not carry over.
 */
export function PasswordField({
  label = 'Password',
  error,
  hint,
  description,
  defaultVisible = false,
  id: providedId,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const [visible, setVisible] = useState(defaultVisible);

  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      ) : null}

      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck="false"
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [error ? errorId : null, description ? descriptionId : null].filter(Boolean).join(' ') ||
            undefined
          }
          className={`${BASE_INPUT} pr-11 ${error ? ERROR_INPUT : ''}`}
          {...rest}
        />

        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          // The label changes with state, so the control always says what it
          // will do rather than what it is.
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          title={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <EyeIcon open={visible} />
        </button>
      </div>

      {description ? (
        <p id={descriptionId} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      ) : null}

      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  children,
  id: providedId,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={id} hint={hint}>
          {label}
        </Label>
      ) : null}

      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${BASE_INPUT} ${error ? ERROR_INPUT : ''}`}
        {...rest}
      >
        {children}
      </select>

      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}


/**
 * An on/off preference, as the app's notification settings screen draws them.
 *
 * Each switch carries its own `busy` flag rather than disabling the whole
 * list, because each one is saved by its own request: a slow save of "Offers"
 * must not freeze the push toggle next to it. A busy switch is disabled so the
 * same preference cannot be sent twice while the first call is still open.
 *
 * It is a real checkbox under the paint, so it is reachable by keyboard and
 * announced with its state rather than as an unlabelled div.
 */
export function SwitchField({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  busy = false,
  id: providedId,
  className = '',
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const descriptionId = `${id}-description`;

  return (
    <div className={`flex items-start justify-between gap-4 py-3 ${className}`}>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-sm font-medium text-ink dark:text-slate-100">
          {label}
        </label>
        {description ? (
          <p id={descriptionId} className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>

      <label
        className={`relative mt-0.5 inline-flex shrink-0 cursor-pointer items-center ${
          disabled || busy ? 'cursor-not-allowed opacity-60' : ''
        }`}
      >
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={Boolean(checked)}
          disabled={disabled || busy}
          aria-describedby={description ? descriptionId : undefined}
          aria-busy={busy || undefined}
          onChange={(event) => onChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-600 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600 dark:bg-slate-600"
        />
        <span
          aria-hidden="true"
          className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5"
        />
      </label>
    </div>
  );
}
