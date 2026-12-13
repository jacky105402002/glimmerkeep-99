import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';

test('preview protects assets and game data, readiness checks DB, fails closed', async () => {
  let available = true;
  const db = { query: async () => {
    if (!available) throw new Error('internal detail');
    return { rows: [{ guardian: '晚鐘守衛' }] };
  } };
  const app = await createApp(db, 'unit-test');
  try {
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    const api = url + '/api/v1/trial/first-light';
    assert.equal((await fetch(url)).status, 401);
    assert.equal((await fetch(api)).status, 401);
    assert.equal((await fetch(url + '/api/health')).status, 200);
    const headers = { authorization: 'Basic ' + Buffer.from('tester:unit-test').toString('base64') };
    assert.equal((await (await fetch(api, {headers})).json()).guardian, '晚鐘守衛');
    available = false;
    const failure = await fetch(url + '/api/health');
    assert.equal(failure.status, 503);
    assert.doesNotMatch(await failure.text(), /internal detail/);
  } finally { await app.close(); }
});
