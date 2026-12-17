export { isEmailConfigured, sendEmail } from './cloud';

export type SendResult =
  | { ok: true; id: string | null }
  | { ok: false; reason: 'unconfigured' | 'failed'; detail?: string };

export interface EmailMessage {
  to: string;
  subject: string;
  /** Plain-text body. Required — some mail clients and most filters prefer it. */
  text: string;
  html?: string;
}

/** The parental-consent request. Written to be read by a busy adult. */
export function parentalConsentEmail(params: {
  childName: string;
  consentUrl: string;
}): Omit<EmailMessage, 'to'> {
  const { childName, consentUrl } = params;

  const text = [
    `${childName} made an account on lingplay, a place where kids build 3D games with code blocks.`,
    '',
    'Because they are under 13, we need your permission before they can share anything publicly.',
    'Until you decide, they can build and play their own games privately.',
    '',
    'Give or decline permission here:',
    consentUrl,
    '',
    'This link works once and expires in 24 hours.',
    '',
    'What you would be agreeing to:',
    '  - They can publish games to a public gallery, where others can play and remix them.',
    '  - We store their username, age, and the games they make.',
    '  - There is no open chat between kids.',
    '  - You can withdraw permission at any time.',
    '',
    'Privacy policy: https://play.lingcode.dev/privacy',
    '',
    'If you were not expecting this, you can ignore this email and nothing will be shared.',
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:520px;color:#0f172a;line-height:1.6">
      <h2 style="margin:0 0 12px">Permission needed for ${escapeHtml(childName)}</h2>
      <p style="margin:0 0 12px">
        ${escapeHtml(childName)} made an account on <strong>lingplay</strong>, a place where kids
        build 3D games with code blocks.
      </p>
      <p style="margin:0 0 12px">
        Because they're under 13, we need your permission before they can share anything publicly.
        Until you decide, they can build and play their own games privately.
      </p>
      <p style="margin:20px 0">
        <a href="${escapeHtml(consentUrl)}"
           style="background:#0f172a;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;display:inline-block">
          Review and decide
        </a>
      </p>
      <p style="margin:0 0 12px;color:#475569;font-size:14px">This link works once and expires in 24 hours.</p>
      <ul style="margin:0 0 12px;padding-left:18px;color:#475569;font-size:14px">
        <li>They can publish games to a public gallery, where others can play and remix them.</li>
        <li>We store their username, age, and the games they make.</li>
        <li>There is no open chat between kids.</li>
        <li>You can withdraw permission at any time.</li>
      </ul>
      <p style="margin:0;color:#64748b;font-size:13px">
        <a href="https://play.lingcode.dev/privacy" style="color:#64748b">Privacy policy</a>
        &middot; If you weren't expecting this, ignore this email and nothing will be shared.
      </p>
    </div>`;

  return { subject: `Permission needed for ${childName} on lingplay`, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
