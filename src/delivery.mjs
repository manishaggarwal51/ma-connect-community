// Local, credential-free delivery reporting utilities.
// A separate community implementation of the MA Connect reporting workflow.
const STATUS = new Map([
  ['queued', 'queued'], ['accepted', 'accepted'], ['http_accepted','accepted'],
  ['processing','processing'], ['submitting','processing'], ['sent','sent'],
  ['delivered','delivered'], ['read','read'], ['failed','failed'],
  ['rejected','failed'], ['undeliverable','failed']
]);

export function normalizeStatus(value) {
  return STATUS.get(String(value ?? '').trim().toLowerCase()) ?? 'unknown';
}

// Based on the CSV parsing approach in MA Connect, with strict quote validation.
export function parseCSV(text) {
  if (typeof text !== 'string') throw new TypeError('CSV text required');
  const rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  const endCell = () => { row.push(cell.trim()); cell = ''; closed = false; };
  const endRow = () => { endCell(); if (row.some(Boolean)) rows.push(row); row = []; };
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i+1] === '"') { cell += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else cell += c;
    } else if (c === ',' ) endCell();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i+1] === '\n') i++;
      endRow();
    } else if (closed) {
      if (!/\s/.test(c)) throw new Error('Unexpected text after quoted field');
    } else if (c === '"') {
      if (cell.trim()) throw new Error('Unexpected quote in field');
      cell = ''; quoted = true;
    } else cell += c;
  }
  if (quoted) throw new Error('Unclosed quoted field');
  endRow();
  return rows;
}

// Only the reporting fields are imported. Extra columns are ignored.
export function receiptsFromCSV(text) {
  const [header, ...rows] = parseCSV(text);
  if (!header) throw new Error('CSV header is missing');
  const fields = header.map(h => h.trim().toLowerCase());
  if (new Set(fields).size !== fields.length) throw new Error('Duplicate CSV header');
  const id = fields.indexOf('message_id'), status = fields.indexOf('status');
  const direction = fields.indexOf('direction'), time = fields.indexOf('timestamp');
  if (id < 0 || status < 0) throw new Error('Required CSV headers: message_id,status');
  return rows.map((row, i) => {
    if (row.length !== header.length) throw new Error('Column count mismatch at data row ' + (i + 1));
    return { id: row[id], status: row[status],
      direction: direction < 0 ? 'out' : row[direction],
      timestamp: time < 0 ? '' : row[time] };
  });
}

const PROGRESS = {unknown:0, queued:1, accepted:2, processing:3, sent:4, failed:5, delivered:6, read:7};
const OUTBOUND = new Set(['out','outbound','']);
const INBOUND = new Set(['in','inbound']);
function chooseStatus(a,b){
  // Confirmed success cannot be overwritten by a late failure or pending event.
  // A confirmed failure cannot be overwritten by an earlier pending receipt.
  return PROGRESS[b] > PROGRESS[a] ? b:a;
}

/**
 * Aggregate by opaque message identifier, not by receipt count.
 * Input must use a distinct ID for each send attempt. The output contains
 * totals only; it never returns IDs or the original receipt records.
 */
export function summarizeDelivery(receipts) {
  if (!Array.isArray(receipts)) throw new TypeError('Expected an array of receipts');
  const grouped = new Map();
  let ignoredInbound = 0;
  for (const r of receipts) {
    const direction = String(r?.direction ?? 'out').trim().toLowerCase();
    if (INBOUND.has(direction)) { ignoredInbound++; continue; }
    if (!OUTBOUND.has(direction)) throw new Error('Invalid receipt direction');
    if (r?.id == null || !String(r.id).trim()) throw new Error('Missing message identifier');
    const id = String(r.id).trim();
    const state = normalizeStatus(r.status);
    grouped.set(id, chooseStatus(grouped.get(id) ?? 'unknown', state));
  }
  const totals = { total: grouped.size, delivered: 0, read: 0,
    deliveredOnly: 0, pending: 0, failed: 0, unknown: 0, ignoredInbound };
  for (const status of grouped.values()) {
    if (status === 'read') { totals.read++; totals.delivered++; }
    else if (status === 'delivered') {totals.deliveredOnly++; totals.delivered++;}
    else if (status === 'failed') totals.failed++;
    else if (status === 'unknown') totals.unknown++;
    else totals.pending++;
  }
  totals.deliveryRatePercent = totals.total ? Math.round(totals.delivered / totals.total * 10000) / 100 : null;
  return totals;
}
