import { THEME_MODES, useTheme } from './ThemeContext';

/**
 * The System / Light / Dark segmented control, as the app's profile screen
 * offers it.
 *
 * Radios rather than buttons, so arrow keys move between them and a screen
 * reader announces the group as one choice with one answer.
 */
export function ThemeModeSelector({ className = '' }) {
  const { mode, setMode } = useTheme();

  return (
    <fieldset className={className}>
      <legend className="sr-only">Appearance</legend>

      <div className="inline-flex w-full rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        {THEME_MODES.map((option) => {
          const isSelected = option.value === mode;
          return (
            <label
              key={option.value}
              className={[
                'tap-target flex flex-1 cursor-pointer items-center justify-center rounded-md px-3 py-2 text-sm font-semibold transition',
                isSelected
                  ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-slate-100',
              ].join(' ')}
            >
              <input
                type="radio"
                name="themeMode"
                value={option.value}
                checked={isSelected}
                onChange={() => setMode(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
