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
assert.equal(r.status, 200, JSON.stringify(j)); assert.equal(j.folio, 'SUEÑO - 0001'); assert.ok(sent[0].subject.startsWith('SUEÑO - 0001')); assert.equal(sent.length, 1); assert.equal(sent[0].to, 'mexcystudio@gmail.com'); assert.equal(sent[0].replyTo, 'ana@ejemplo.com');
const rec = JSON.parse(kv.get('sol:11111111-1111-4111-8111-111111111111')); assert.equal(rec.correo, 'enviado'); assert.equal(rec.aceptacion.privacidad.version, '1.3'); assert.ok(!JSON.stringify(rec).includes('1.2.3.4'));
r = await handle(req('11111111-1111-4111-8111-111111111111'), env, '1.2.3.4'); assert.equal(r.status, 200); assert.equal(sent.length, 1, 'idempotente'); assert.equal((await r.json()).folio, 'SUEÑO - 0001');
fail = true; r = await handle(req('22222222-2222-4222-8222-222222222222'), env, '5.6.7.8'); assert.equal(r.status, 502); fail = false;
for (let i = 0; i < 6; i++) r = await handle(req(`33333333-3333-4333-8333-33333333333${i}`), env, '9.9.9.9');
assert.equal(r.status, 429);
console.log('cloudflare: ok');
// versión anterior del Aviso (página abierta antes de actualizar) se acepta y se registra tal cual
{ const b2 = JSON.parse(body('44444444-4444-4444-8444-444444444444')); b2.consentimiento.privacidad.version = '1.2';
  const r2 = await handle(new Request('https://mexcy.com.mx/api/contacto', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b2) }), env, '7.7.7.7');
  assert.equal(r2.status, 200); assert.equal(JSON.parse(kv.get('sol:44444444-4444-4444-8444-444444444444')).aceptacion.privacidad.version, '1.2');
  b2.requestId = '55555555-5555-4555-8555-555555555555'; b2.consentimiento.privacidad.version = '0.9';
  const r3 = await handle(new Request('https://mexcy.com.mx/api/contacto', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b2) }), env, '8.8.8.8');
  assert.equal(r3.status, 422); console.log('versiones: ok'); }

// sitio en inglés: acepta las casillas en inglés y registra el texto que la persona vio
{
  const { validar, CONSENT_TXT_EN } = await import('../../functions/api/contacto.js');
  const b = { formId: 'contacto-web-v1', requestId: '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
    datos: { nombre: 'Jane Doe', correo: 'jane@example.com', servicios: ['Branding'], descripcion: 'We need a full brand identity for a new café.', presupuesto: 'Menos de $10,000 MXN', inicio: 'En 1 mes' },
    consentimiento: { terminos: { aceptado: true, version: '1.2', texto: CONSENT_TXT_EN.terminos }, privacidad: { aceptado: true, version: '1.3', texto: CONSENT_TXT_EN.privacidad }, comunicaciones: { aceptado: true, texto: CONSENT_TXT_EN.comunicaciones } } };
  const v = validar(b);
  assert.deepEqual(v.campos, {}); assert.equal(v.idioma, 'en'); assert.equal(v.marketing, true); assert.equal(v.texto.terminos, CONSENT_TXT_EN.terminos);
  const malo = validar({ ...b, consentimiento: { ...b.consentimiento, terminos: { aceptado: true, version: '1.2', texto: 'otro texto' } } });
  assert.ok(malo.campos.terms);
  console.log('ingles: ok');
}
