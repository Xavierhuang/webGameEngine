// Compiled handlers + real test MySQL. All network mail is intercepted.
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';
import { createRequire, registerHooks } from 'node:module';
import test from 'node:test';
import { NextRequest } from 'next/server.js';

if (!process.env.MYSQL_DATABASE?.endsWith('_test')) throw Error('Account test requires a _test database');
const require = createRequire(import.meta.url);
const deferred = [];
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return { shortCircuit: true, url: new URL('../.build/' + specifier.slice(2) + '.js', import.meta.url).href };
    }
    return nextResolve(specifier, context);
  },
});
const { getPool } = require('../.build/lib/mysql/client.js');
const routes = Object.fromEntries(['signup', 'parent-enrollment', 'verify-parent', 'consent', 'forgot-password', 'reset-password', 'login']
  .map(name => [name, require('../.build/app/api/auth/' + name + '/route.js')]));
hooks.deregister();

test('managed inbox, parent approval and password recovery', async t => {
  const pool = getPool();
  const id = randomUUID().slice(0, 10);
  const child = 'child-' + id + '@example.com';
  const parent = 'parent-' + id + '@example.com';
  const password = randomUUID();
  const inbox = [];
  process.env.LINGPLAY_PUBLIC_URL = 'https://test.example.com';
  process.env.LINGCODE_CLOUD_ANON_KEY = 'test';
  process.env.LINGCODE_CLOUD_BACKEND_ID = 'fixture';
  process.env.JWT_SECRET = randomUUID();
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://lingcode.dev/api/cloud/be/fixture/functions/send-email');
    inbox.push(JSON.parse(init.body).input);
    return Response.json({ok:true, data:{ id: 'mock' }});
  });
  const post = (name, body) => routes[name].POST(new NextRequest('http://localhost/api/auth/'+name, {
    method: 'POST', body: JSON.stringify(body), headers: {'Content-Type':'application/json'},
  }));
  function link(to, path) {
    const mail = inbox.findLast(item => item.to === to && item.html.includes(path));
    assert.ok(mail, 'missing ' + path);
    const url = new URL(mail.html.match(/https:\/\/test\.example\.com\/[^\s"<]+/)[0]);
    assert.equal(url.pathname, path);
    assert.ok(url.searchParams.get('token'));
    return url.searchParams.get('token');
  }
  try {
    const signup = await post('signup', {email:child,password,username:'player'+id, dateOfBirth:'2017-01-01',parentEmail:parent});
    assert.equal(signup.status,200);
    const result=await signup.json();
    assert.ok(result.parentEmailSent);
    const consent=link(parent,'/parent/consent');
    assert.ok(!JSON.stringify(result).includes(consent));
    const decisions = await Promise.all(['granted','granted'].map(decision=>post('consent',{token:consent,decision})));
    assert.deepEqual(decisions.map(r=>r.status).sort(),[200,400]);
    const enroll=await post('parent-enrollment',{email:parent,password,displayName:'Test Parent'});
    assert.equal(enroll.status,200);
    assert.ok((await enroll.json()).verificationEmailSent);
    const token = link(parent,'/auth/verify-parent');
    assert.equal((await post('verify-parent',{token})).status,200);
    assert.equal((await post('verify-parent',{token})).status,400);
    const [profiles] = await pool.query('SELECT p.role, p.parental_approval FROM users u JOIN profiles p ON p.user_id=u.id WHERE u.email IN (?,?)',[parent,child]);
    assert.deepEqual(profiles.map(p=>p.role).sort(),['child','parent']);
    assert.ok(profiles.every(p=>p.parental_approval));
    const auth = require('next/server');
    t.mock.method(auth,'after', fn => deferred.push(fn));
    const known = await post('forgot-password',{email:child});
    const unknown = await post('forgot-password',{email:'unknown-'+id+'@example.com'});
    assert.equal(known.status,200);
    assert.deepEqual(await known.json(), await unknown.json());
    await Promise.all(deferred.map(f=>f()));
    const reset = link(child,'/auth/reset-password');
    assert.equal(inbox.length,3);
    const newPassword=randomUUID();
    const changes=await Promise.all([1,2].map(()=>post('reset-password',{token:reset,password:newPassword})));
    assert.deepEqual(changes.map(r=>r.status).sort(),[200,400]);
    assert.equal((await post('login',{email:child,password:newPassword})).status,200);
    assert.equal((await post('login',{email:child,password})).status,401);
    delete process.env.LINGCODE_CLOUD_ANON_KEY;
    assert.equal((await post('forgot-password',{email:child})).status,503);
  } finally {
    await pool.query('DELETE FROM users WHERE email IN (?,?)',[child,parent]);
    await pool.end();
  }
});
