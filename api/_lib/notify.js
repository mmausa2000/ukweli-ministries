// Email alerts to the admins (UKWELI_ADMIN_EMAILS) through Resend, installed
// from the Vercel Marketplace (RESEND_API_KEY). NOTIFY_FROM must be an address
// on a domain verified in Resend; until then Resend only delivers from its test
// sender to the Resend account's own email. A failed alert never fails the
// visitor's request: it is logged and skipped.

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function admins() {
  return (process.env.UKWELI_ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function send({ subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  const to = admins();
  if (!key || !to.length) return;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.NOTIFY_FROM || 'Ukweli Ministries <onboarding@resend.dev>',
      to,
      subject,
      html,
      text,
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!r.ok) throw new Error(`resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

// A neutral alert points administrators to the signed-in website. Never
// disclose applicant details, photos or addresses in email, and never trust
// a request's Host header for an administrative link.
export async function notifyCertRequest(fields, _origin) {
  const admin = 'https://ukweliministries.org/admin#certs';
  const test = fields.full_name === 'SYNTHETIC NOTIFICATION QA - DO NOT PROCESS'
    && fields.place === 'QA only' && fields.officiant === 'QA only';
  const message = test
    ? 'This is a synthetic website notification test. No real certificate request needs processing.'
    : 'A new baptism certificate request is waiting for approval.';
  try {
    await send({
      subject: test ? '[TEST] Baptism certificate notification' : 'New baptism certificate request',
      text: `${message}\n\nReview it: ${admin}`,
      html: `<p>${esc(message)}</p><p><a href="${esc(admin)}" style="color:#B0542F">Review it in the admin page</a></p>`,
    });
  } catch (e) {
    console.error('notifyCertRequest', e.message);
  }
}
