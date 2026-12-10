import assert from 'node:assert/strict';
import { handle, CONSENT_TXT } from '../../functions/api/contacto.js';
const kv = new Map(); const KV = { get: async (k, t) => { const v = kv.get(k); return v == null ? null : (t === 'json' ? JSON.parse(v) : v); }, put: async (k, v) => { kv.set(k, v); } };
const sent = []; let fail = false;
const MAIL = { send: async (m) => { if (fail) { const e = new Error('x'); e.code = 'E_EMAIL_SENDING_NOT_READY'; throw e; } sent.push(m); return { messageId: 'm1' }; } };
const env = (k) => ({ EMAIL: MAIL, SOLICITUDES: KV }[k]);
const body = (id) => JSON.stringify({ formId: 'contacto-web-v1', requestId: id, elapsedMs: 9000, hp: '', datos: { nombre: 'Ana Prueba', correo: 'ana@ejemplo.com', servicios: ['Branding'], descripcion: 'Quiero una identidad para mi cafetería nueva.', presupuesto: '', inicio: '' },
  consentimiento: { terminos: { aceptado: true, version: '1.2', texto: CONSENT_TXT.terminos }, privacidad: { aceptado: true, version: '1.3', texto: CONSENT_TXT.privacidad }, comunicaciones: { aceptado: false } } });
const req = (id) => new Request('https://mexcy.com.mx/api/contacto', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://mexcy.com.mx' }, body: body(id) });
let r = await handle(req('11111111-1111-4111-8111-111111111111'), env, '1.2.3.4'); let j = await r.json();
assert.equal(r.status, 200, JSON.stringify(j)); assert.equal(sent.length, 1); assert.equal(sent[0].to, 'mexcystudio@gmail.com'); assert.equal(sent[0].replyTo, 'ana@ejemplo.com');
const rec = JSON.parse(kv.get('sol:11111111-1111-4111-8111-111111111111')); assert.equal(rec.correo, 'enviado'); assert.equal(rec.aceptacion.privacidad.version, '1.3'); assert.ok(!JSON.stringify(rec).includes('1.2.3.4'));
r = await handle(req('11111111-1111-4111-8111-111111111111'), env, '1.2.3.4'); assert.equal(r.status, 200); assert.equal(sent.length, 1, 'idempotente');
fail = true; r = await handle(req('22222222-2222-4222-8222-222222222222'), env, '5.6.7.8'); assert.equal(r.status, 502); fail = false;
for (let i = 0; i < 6; i++) r = await handle(req(`33333333-3333-4333-8333-33333333333${i}`), env, '9.9.9.9');
assert.equal(r.status, 429);
console.log('cloudflare: ok');
