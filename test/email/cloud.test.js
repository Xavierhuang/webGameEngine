const assert = require('node:assert/strict');
const { sendEmail, isEmailConfigured } = require('../.build/lib/email/send.js');
const test = require('node:test');

test('email only goes through LingCode Cloud and fails closed without configuration', async t => {
  delete process.env.LINGCODE_CLOUD_BACKEND_ID;
  delete process.env.LINGCODE_CLOUD_ANON_KEY;
  const sample = { to: 'person@example.com', subject: 'Notification', text: 'Hello <visitor> & team' };
  const fetchMock = t.mock.method(global, 'fetch', async () => Response.json({ ok: true, data: { id: 'test' } }));
  assert.equal(isEmailConfigured(), false);
  assert.equal((await sendEmail(sample)).reason, 'unconfigured');
  assert.equal(fetchMock.mock.calls.length, 0);
  process.env.LINGCODE_CLOUD_BACKEND_ID = 'be_qa-1';
  process.env.LINGCODE_CLOUD_ANON_KEY = 'fake';
  assert.equal(isEmailConfigured(), true);
  assert.deepEqual(await sendEmail(sample), { ok: true, id: 'test' });
  const [url, init] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, 'https://lingcode.dev/api/cloud/be/be_qa-1/functions/send-email');
  assert.equal(init.headers.Authorization, 'Bearer fake');
  assert.match(JSON.parse(init.body).input.html, /Hello &lt;visitor&gt; &amp; team/);
  const html = '<p>Welcome</p>';
  await sendEmail({ ...sample, html });
  assert.deepEqual(JSON.parse(fetchMock.mock.calls[1].arguments[1].body), {
    input: { to: sample.to, subject: sample.subject, html },
  });
  for (const response of [Response.json({ok: false}), new Response(null, { status: 403 })]) {
    fetchMock.mock.mockImplementationOnce(async () => response);
    assert.equal((await sendEmail(sample)).reason, 'failed');
  }
  assert.equal(fetchMock.mock.calls.length, 4);
});
