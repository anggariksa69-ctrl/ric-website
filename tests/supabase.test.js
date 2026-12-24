const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'supabase.js'), 'utf8');

function loadApi(fetch, logs = []) {
  const context = {
    URLSearchParams,
    console: { error: (...args) => logs.push(args) },
    fetch
  };
  vm.runInNewContext(`
    const SB_URL = 'https://bkxkyozktajudqaspyxf.supabase.co';
    const SB_KEY = 'unit-test-key';
    ${source}
    globalThis.api = { getCardStatus, getCard, recordCardVisit, cardApiErrorMessage };
  `, context);
  return context.api;
}

test('card search uses the exact ID and only requests card_id and status', async () => {
  let requestUrl;
  let requestHeaders;
  const api = loadApi(async (url, options) => {
    requestUrl = url;
    requestHeaders = options.headers;
    return { ok: true, json: async () => [{ card_id: 'RIC-00001', status: 'inactive' }] };
  });

  const card = await api.getCardStatus('RIC-00001');
  const url = new URL(requestUrl);

  assert.equal(url.origin, 'https://bkxkyozktajudqaspyxf.supabase.co');
  assert.equal(url.pathname, '/rest/v1/cards');
  assert.equal(url.searchParams.get('card_id'), 'eq.RIC-00001');
  assert.equal(url.searchParams.get('select'), 'card_id,status');
  assert.equal(card.cardId, 'RIC-00001');
  assert.equal(card.status, 'inactive');
  assert.equal(requestHeaders.apikey, 'unit-test-key');
  assert.equal(requestHeaders.Authorization, 'Bearer unit-test-key');
});

test('empty result remains distinct from an API error', async () => {
  const api = loadApi(async () => ({ ok: true, json: async () => [] }));
  assert.equal(await api.getCardStatus('RIC-00001'), null);
});

test('API access errors remain visible and logs do not include key or card ID', async () => {
  const logs = [];
  const api = loadApi(async () => ({ ok: false, status: 403 }), logs);

  await assert.rejects(api.getCardStatus('RIC-00001'), error => {
    assert.equal(error.status, 403);
    assert.match(api.cardApiErrorMessage(error), /Akses ke API Supabase ditolak/);
    return true;
  });
  assert.deepEqual(logs, [['Supabase request failed:', 403]]);
});

test('card detail query explicitly lists required fields', async () => {
  let requestUrl;
  const api = loadApi(async url => {
    requestUrl = url;
    return { ok: true, json: async () => [] };
  });

  await api.getCard('RIC-00001');
  assert.equal(new URL(requestUrl).searchParams.get('select'), 'card_id,status,phone,address,google_review_url,pin,events');
});

test('card visits increment the combined total and preserve other event counts', async () => {
  let requestBody;
  const api = loadApi(async (url, options) => {
    requestBody = JSON.parse(options.body);
    return { ok: true };
  });

  await api.recordCardVisit('RIC-00001', {
    nfc_visit: 3,
    qr_visit: 2,
    review_redirect: 4
  });

  assert.deepEqual(requestBody.events, {
    nfc_visit: 3,
    qr_visit: 2,
    review_redirect: 5,
    total_visit: 6
  });
});
