// Site photo slots (hero montage, portraits, app shots) stored as gallery_items
// rows with cat "_site" (label = slot key). GET is public; POST/reset need the
// admin token. Pages fall back to the baked-in asset when a slot has no row.
import { isAdmin } from './_lib/auth.js';

const SLOT_RE = /^[a-z0-9-]{1,40}$/;

export default async function handler(req, res) {
  const sr = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const base = process.env.SUPABASE_URL;
  const h = { apikey: sr, Authorization: `Bearer ${sr}` };

  if (req.method === 'GET') {
    try {
      const r = await fetch(`${base}/rest/v1/gallery_items?cat=eq._site&select=label,url`, {
        headers: {
          apikey: process.env.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`,
        },
      });
      if (!r.ok) throw new Error(`supabase ${r.status}`);
      const rows = await r.json();
      const map = {};
      rows.forEach((x) => { map[x.label] = x.url; });
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
      return res.status(200).json(map);
    } catch (e) {
      return res.status(502).json({ error: String((e && e.message) || e) });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const { token, slot, path, reset } = req.body || {};
  if (!(await isAdmin(req, token))) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  if (!slot || !SLOT_RE.test(slot)) return res.status(400).json({ error: 'bad slot' });
  if (!reset && !path) return res.status(400).json({ error: 'missing path' });

  try {
    const filter = `cat=eq._site&label=eq.${encodeURIComponent(slot)}`;
    const endpoint = `${base}/rest/v1/gallery_items`;
    const q = await fetch(`${endpoint}?${filter}&select=id,url`, { headers: h });
    if (!q.ok) throw new Error(`read previous photo ${q.status}`);
    const old = await q.json();
    const url = reset ? null : `${base}/storage/v1/object/public/gallery/${path}`;

    // Keep the existing photo until its replacement is durably recorded.
    // A failed write leaves the old metadata and image intact.
    if (reset) {
      if (old.length) {
        const removed = await fetch(`${endpoint}?${filter}`, { method: 'DELETE', headers: h });
        if (!removed.ok) throw new Error(`reset ${removed.status}`);
      }
    } else {
      const r = await fetch(old.length ? `${endpoint}?${filter}` : endpoint, {
        method: old.length ? 'PATCH' : 'POST',
        headers: { ...h, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ cat: '_site', label: slot, cap: '', url }),
      });
      if (!r.ok) throw new Error(`save photo ${r.status}`);
      const rows = await r.json();
      if (!rows.length || rows.some((row) => row.url !== url)) throw new Error('photo was not saved');
    }

    // Only clean obsolete storage objects after the metadata write succeeds.
    // A cleanup failure must not undo a successfully published photo.
    const marker = `${base}/storage/v1/object/public/gallery/`;
    const obsolete = new Set(old.map((row) => row.url).filter((u) => u && u !== url && u.startsWith(marker)));
    for (const stored of obsolete) {
      try {
        const removed = await fetch(`${base}/storage/v1/object/gallery/${stored.slice(marker.length)}`, {
          method: 'DELETE',
          headers: h,
        });
        if (!removed.ok) console.warn('obsolete site photo cleanup failed', removed.status);
      } catch (e) { console.warn('obsolete site photo cleanup failed'); }
    }
    return res.status(200).json({ slot, url });
  } catch (e) {
    return res.status(502).json({ error: String((e && e.message) || e) });
  }
}
