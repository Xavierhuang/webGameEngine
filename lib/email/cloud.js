// Shared by the Next.js server and the standalone Node monitoring job.
function cloudConfig() {
  const backend = process.env.LINGCODE_CLOUD_BACKEND_ID?.trim();
  const key = process.env.LINGCODE_CLOUD_ANON_KEY?.trim();
  return backend && /^[a-zA-Z0-9_-]+$/.test(backend) && key ? { backend, key } : null;
}

function isEmailConfigured() {
  return !!cloudConfig();
}

function plainHtml(text) {
  return '<pre style="white-space:pre-wrap">' +
    text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') + '</pre>';
}

/**
 * @param {{to: string, subject: string, text: string, html?: string}} message
 * @returns {Promise<{ok: true, id: string | null} | {ok: false, reason: 'unconfigured' | 'failed', detail?: string}>}
 */
async function sendEmail({ to, subject, text, html }) {
  const config = cloudConfig();
  if (!config) return { ok: false, reason: 'unconfigured' };
  try {
    const response = await fetch(`https://lingcode.dev/api/cloud/be/${config.backend}/functions/send-email`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: { to, subject, html: html || plainHtml(text) } }),
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    const result = response.ok ? await response.json() : null;
    if (result?.ok !== true || !result.data) {
      // Never log the response body, addresses, links or credentials.
      console.error('[email] LingCode Cloud rejected delivery', response.status);
      return { ok: false, reason: 'failed', detail: `HTTP ${response.status}` };
    }
    return { ok: true, id: typeof result.data.id === 'string' ? result.data.id : null };
  } catch {
    console.error('[email] LingCode Cloud delivery failed');
    return { ok: false, reason: 'failed' };
  }
}

module.exports = { isEmailConfigured, sendEmail };
