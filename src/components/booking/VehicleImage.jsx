import { useState } from 'react';
import { resolveMediaUrl } from '../../lib/media';

/**
 * A vehicle photograph, with a placeholder for the vehicles the operator has
 * not photographed yet - and for a URL that 404s, which happens with the local
 * storage provider after `backend/uploads` is cleared.
 *
 * `alt` is empty on purpose: every caller renders the vehicle's name as text
 * next to the image, and repeating it here would have a screen reader say the
 * car twice.
 */
export function VehicleImage({ src, className = '', iconClassName = 'h-10 w-10' }) {
  const [failed, setFailed] = useState(false);

  // Uploads are stored as root-relative paths, which would otherwise resolve
  // against this site rather than the API that serves them.
  const resolved = resolveMediaUrl(src);

  if (!resolved || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-300 dark:bg-slate-800 dark:text-slate-600 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className={iconClassName}>
          <path
            d="M5 17a2 2 0 1 0 4 0m6 0a2 2 0 1 0 4 0M4 17V11l1.8-4.5A2 2 0 0 1 7.7 5h8.6a2 2 0 0 1 1.9 1.5L20 11v6M4 12h16"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={`bg-slate-100 object-cover dark:bg-slate-800 ${className}`}
    />
  );
}
