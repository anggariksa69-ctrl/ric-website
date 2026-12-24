// Supabase API Operations for RIC Cards
const cardStatusColumns = 'card_id,status';
const cardDetailsColumns = 'card_id,status,phone,address,google_review_url,pin,events';

class SupabaseRequestError extends Error {
  constructor(status) {
    super(`Supabase request failed with HTTP ${status}.`);
    this.name = 'SupabaseRequestError';
    this.status = status;
  }
}

const sbHeaders = (includeWriteHeaders = false) => ({
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  ...(includeWriteHeaders ? {
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  } : {})
});

function sbRow(r) {
  if (!r) return null;
  return {
    cardId: r.card_id,
    status: r.status,
    phone: r.phone || '',
    address: r.address || '',
    googleReviewUrl: r.google_review_url || '',
    pin: r.pin || '',
    events: r.events || {}
  };
}

function cardApiErrorMessage(error) {
  if (error instanceof SupabaseRequestError) {
    if (error.status === 401 || error.status === 403) {
      return 'Akses ke API Supabase ditolak. Periksa publishable/anon key dan hak akses API.';
    }
    if (error.status === 404) {
      return 'Endpoint kartu tidak ditemukan. Periksa URL project, tabel public.cards, dan paparan schema Data API.';
    }
    return `Terjadi kesalahan saat menghubungi API kartu (HTTP ${error.status}). Coba lagi nanti.`;
  }
  return 'Tidak dapat terhubung ke API kartu. Periksa koneksi internet lalu coba lagi.';
}

function cardNotFoundMessage() {
  return 'Kartu tidak ditemukan atau belum dapat dibaca oleh API. Periksa Card ID, URL/key project, paparan public.cards pada Data API, dan akses RLS.';
}

async function fetchCard(id, columns) {
  const query = new URLSearchParams({
    select: columns,
    card_id: `eq.${id}`
  });
  let response;

  try {
    response = await fetch(`${SB_URL}/rest/v1/cards?${query}`, { headers: sbHeaders() });
  } catch {
    console.error('Supabase request failed: network error');
    throw new Error('Supabase network request failed.');
  }

  if (!response.ok) {
    console.error('Supabase request failed:', response.status);
    throw new SupabaseRequestError(response.status);
  }

  return response.json();
}

async function getCardStatus(id) {
  const rows = await fetchCard(id, cardStatusColumns);
  return rows.length ? { cardId: rows[0].card_id, status: rows[0].status } : null;
}

async function getCard(id) {
  const rows = await fetchCard(id, cardDetailsColumns);
  return sbRow(rows[0] || null);
}

function cardVisitEvents(events = {}) {
  const currentTotal = Number(events.total_visit);
  const legacyVisits = Number(events.nfc_visit || 0) + Number(events.qr_visit || 0);
  const currentRedirects = Number(events.review_redirect);

  return {
    ...events,
    total_visit: (Number.isFinite(currentTotal) ? currentTotal : legacyVisits) + 1,
    review_redirect: (Number.isFinite(currentRedirects) ? currentRedirects : 0) + 1
  };
}

async function recordCardVisit(id, events) {
  await patchCard(id, { events: cardVisitEvents(events) });
}

async function patchCard(id, updates) {
  let response;

  try {
    response = await fetch(`${SB_URL}/rest/v1/cards?card_id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: sbHeaders(true),
      body: JSON.stringify(updates)
    });
  } catch {
    console.error('Supabase update failed: network error');
    throw new Error('Supabase network request failed.');
  }

  if (!response.ok) {
    console.error('Supabase update failed:', response.status);
    throw new SupabaseRequestError(response.status);
  }
}
