'use client';

// The endpoint rotates the guest cookie. Concurrent mounts must share that
// request or the second one can race the first with an already retired cookie.
let inFlight: Promise<void> | undefined;

export function ensureGuestSession(): Promise<void> {
  inFlight ??= fetch('/api/guest-session', { method: 'POST' })
    .then((response) => {
      if (!response.ok) throw new Error('Could not start your session. Try again.');
    })
    .finally(() => { inFlight = undefined; });
  return inFlight;
}
