/**
 * One key per booking *attempt*, reused across every retry of that attempt.
 *
 * This is how duplicate bookings are prevented: the key is unique-indexed in
 * MongoDB, so a double click, a replayed request after a timeout, or a
 * resubmission after a page reload all return the original booking instead of
 * creating a second one. The disabled Confirm button is a courtesy on top of
 * it - it is local state and would not survive a reload, where the key does
 * (the draft is persisted in sessionStorage).
 *
 * A fresh key is minted only when the customer commits to a specific vehicle
 * and price, which is what makes "go back and choose a different car" a new
 * attempt rather than a retry of the old one.
 */
export function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // Older browsers without randomUUID: a v4-shaped id from getRandomValues,
  // falling back to Math.random only where neither exists.
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(
      16,
      20
    )}-${hex.slice(20)}`;
  }

  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
