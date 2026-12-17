import { accountEmail } from '@/lib/auth/enrollment';
import { accountLink } from '@/lib/email/links';
import { after, NextRequest, NextResponse } from 'next/server';
import { createResetRequest, passwordResetEmail } from '@/lib/auth/passwordReset';
import { isEmailConfigured, sendEmail } from '@/lib/email/send';
import { rateLimit, clientKey, retryMessage } from '@/lib/safety/rateLimit';

/**
 * Request a password-reset link.
 *
 * Always responds the same way whether or not the address exists — otherwise
 * this endpoint tells an attacker which emails have accounts.
 */
export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, 'forgot'), 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: retryMessage(limit.retryAfter) },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } }
    );
  }

  try {
    const email = accountEmail((await request.json()).email);
    if (!email) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    if (!isEmailConfigured()) {
      return NextResponse.json({ error: 'Email recovery is unavailable. Please try again later.' }, { status: 503 });
    }
    const origin = request.nextUrl.origin;
    // Account lookup and delivery both run after the same public response.
    after(async () => {
      try {
        const reset = await createResetRequest(email);
        if (!reset) return;
        const url = accountLink('/auth/reset-password', reset.token, origin);
        await sendEmail({ to: reset.recipient, ...passwordResetEmail(url) });
      } catch {
        console.error('[auth] Could not process a password reset request');
      }
    });
    return NextResponse.json({
      ok: true,
      message: 'If this address has an account, look for a reset link in your inbox. Check spam or try again later if it doesn’t arrive.',
    });
  } catch (error: any) {
    console.error('Forgot-password error:', error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
