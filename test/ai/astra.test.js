'use strict';

const assert = require('node:assert/strict');
const clientPath = require.resolve('../.build/lib/ai/claude.js');

async function main() {
  // Only synthetic fixtures ever leave this test process's provider functions.
  const requests = [];
  let response;
  global.fetch = async (url, init) => {
    requests.push({ url, init, body: JSON.parse(init.body) });
    return response;
  };
  process.env.LINGMODEL_AUTH_TOKEN = 'test-gateway';
  process.env.LINGPLAY_OPENAI_API_KEY = 'test-project';
  delete process.env.LINGPLAY_AI_PROVIDER;
  const gateway = require(clientPath);
  assert.ok(gateway.default, 'adding a credential alone must not switch providers');
  gateway.default.messages.create = async () => ({
    content: [{ type: 'thinking' }, { type: 'text', text: 'existing provider' }],
  });
  assert.equal(await gateway.askAI('test'), 'existing provider');
  assert.equal(requests.length, 0);

  process.env.LINGPLAY_AI_PROVIDER = 'astra';
  delete require.cache[clientPath];
  const { chatWithAI, askAI, default: direct } = require(clientPath);
  assert.equal(direct, null);
  function reply(text, status = 'completed') {
    return Response.json({
      status,
      output: [
        { type: 'reasoning', content: [{ type: 'output_text', text: 'ignore' }] },
        { type: 'message', content: [{ type: 'output_text', text }] },
      ],
    });
  }

  const update = { type: 'add_game_object', game_object: { name: 'Ball' } };
  response = reply(JSON.stringify({ message: 'Try a ball', update }));
  const history = [{ role: 'assistant', content: 'What should we add?' }];
  const result = await chatWithAI('A ball', history, {}, 14);
  assert.deepEqual(result.update, update);
  assert.equal(result.message, 'Try a ball');
  const { url, init, body } = requests[0];
  assert.equal(url, 'https://api.openai.com/v1/responses');
  assert.equal(init.headers.Authorization, 'Bearer test-project');
  assert.equal(body.model, 'gpt-6.3-astra');
  assert.equal(body.store, false);
  assert.deepEqual(body.input, [...history, { role: 'user', content: 'A ball' }]);
  assert.match(body.instructions, /game building assistant/);
  assert.equal(body.max_output_tokens, 4096);
  response = reply('YES');
  assert.equal(await askAI('Is a wheel round?', ['Yes', 'No']), 'Yes');
  response = reply(' Hola ');
  assert.equal(await askAI('Translate hello into Spanish'), 'Hola');
  response = reply(JSON.stringify({ update }), 'incomplete');
  assert.equal((await chatWithAI('A ball', [], {}, 14)).update, undefined);
  response = Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal' }] }] });
  assert.equal(await askAI('test'), '');
  response = new Response('private error', { status: 401 });
  assert.equal(await askAI('test'), '');
  assert.equal(requests.length, 6, 'no retries through a secondary provider');
  assert.ok(requests.every(r => r.url === url));

  delete process.env.LINGPLAY_OPENAI_API_KEY;
  delete require.cache[clientPath];
  const missing = require(clientPath);
  assert.equal(await missing.askAI('test'), '');
  assert.equal(requests.length, 6);
  assert.equal(missing.default, null);
  console.log('Astra routing and response handling passed');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
