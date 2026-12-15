/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  /**
   * Class-based rather than media-based, because the app offers an explicit
   * System / Light / Dark choice and a media-only scheme cannot honour the two
   * explicit options. `ThemeProvider` puts the class on `<html>`.
   */
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        /**
         * The interface ramp, taken verbatim from the customer app's
         * `lib/core/theme/app_colors.dart` so the website and the app read as
         * one product. It is the app's travel-blue ramp, not the red ramp the
         * admin panel uses: the admin panel is internal tooling and the
         * customer app is what a customer has already seen.
         *
         * `brand-600` (#0055fd) is the app's `AppColors.brand` and carries
         * white text at 4.9:1; `brand-700` is 7.4:1. Nothing legible is drawn
         * in 400 or below on white.
         */
        brand: {
          50: '#edf3ff',
          100: '#dce8ff',
          200: '#b8d0ff',
          300: '#8db4ff',
          400: '#5590ff',
          500: '#1f6aff',
          600: '#0055fd',
          700: '#0344d0',
          800: '#053094',
          900: '#062163',
        },

        /**
         * The colours sampled from the PP Track mark, for the brand
         * gradient only. The logo's raw red (#fa1f32) is 3.95:1 on white and
         * fails AA for text, so nothing legible is ever drawn in it.
         */
        logo: {
          orange: '#fd6a3e',
          red: '#fa1f32',
          pink: '#f33685',
          magenta: '#e63199',
          purple: '#9b3dbb',
        },

        /** The app's accent family, for notification and promo tiles. */
        accent: {
          pink: '#f33685',
          blue: '#3b82f6',
          purple: '#a855f7',
          green: '#10b981',
          amber: '#f59e0b',
          gold: '#ffd54f',
        },

        /** Headings and body text, matching the app's `ink` family. */
        ink: {
          DEFAULT: '#04102e',
          soft: '#0e1c45',
          muted: '#2e3c66',
        },

        /**
         * The app's two schemes, as named surfaces. Used where a component has
         * to name the dark counterpart of a light surface explicitly; most
         * components use `dark:` with Tailwind's slate ramp, which these were
         * chosen to sit alongside.
         */
        night: {
          bg: '#0d1422',
          surface: '#151e30',
          alt: '#1e2a40',
          border: '#303e58',
        },
      },

      backgroundImage: {
        // The logo's sweep: orange through red and pink into purple.
        'brand-gradient':
          'linear-gradient(135deg, #fd6a3e 0%, #fa1f32 28%, #f33685 58%, #e63199 78%, #9b3dbb 100%)',
        // The app's primary CTA sweep (`AppColors.ctaGradient`).
        'cta-gradient': 'linear-gradient(90deg, #0050f2 0%, #0055fd 100%)',
        // The app's hero banner, light and dark.
        'hero-gradient': 'linear-gradient(135deg, #0344d0 0%, #0055fd 55%, #1f6aff 100%)',
        'hero-gradient-dark': 'linear-gradient(135deg, #062163 0%, #053094 55%, #0344d0 100%)',
        // The selected filter chip.
        'chip-gradient': 'linear-gradient(90deg, #0055fd 0%, #0344d0 100%)',
      },

      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },

      /**
       * The app's type scale (`AppTypography`), which sits about 12% under
       * Material's defaults so a dense booking screen stays readable.
       */
      fontSize: {
        'app-display': ['1.875rem', { lineHeight: '2.25rem', fontWeight: '700' }],
        'app-headline': ['1.3125rem', { lineHeight: '1.75rem', fontWeight: '600' }],
        'app-title': ['1.125rem', { lineHeight: '1.5rem', fontWeight: '600' }],
      },

      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out',
        'slide-up': 'slide-up 220ms ease-out',
      },
    },
  },
  plugins: [],
};
