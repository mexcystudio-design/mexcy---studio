// Pruebas locales de la función (sin red): node backend/tests/contacto.test.mjs
import { handle, onRequest, CONSENT_TXT } from '../../functions/api/contacto.js';
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', RESEND_API_KEY: 'r', RESEND_FROM: 'MEXCY <onboarding@resend.dev>', CONTACT_TO: 'mexcystudio@gmail.com', IP_SALT: 's', ALLOWED_ORIGINS: 'https://mexcy.test' };
const getEnv = (k) => env[k];
let calls = [], mode = {};
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url: String(url), method: init.method || 'GET', body: init.body });
  const u = String(url);
  if (init.method === 'HEAD') return new Response(null, { status: 200, headers: { 'content-range': `*/${mode.count || 0}` } });
  if (u.includes('api.resend.com')) return new Response('{}', { status: mode.mailFail ? 500 : 200 });
  if (u.includes('/solicitudes') && init.method === 'POST' && mode.dbFail) return new Response('x', { status: 500 });
  return new Response(null, { status: 201 });
};
const good = () => ({ formId: 'contacto-web-v1', requestId: '3f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f', hp: '', elapsedMs: 9000,
  datos: { nombre: 'Prueba Uno', correo: 'prueba@correo.com', whatsapp: '', marca: '', ubicacion: '', servicios: ['Branding'], descripcion: 'Necesito una identidad completa para mi cafetería.', objetivos: '', presupuesto: '', inicio: '', referencias: '' },
  consentimiento: { terminos: { aceptado: true, version: '1.2', texto: CONSENT_TXT.terminos }, privacidad: { aceptado: true, version: '1.3', texto: CONSENT_TXT.privacidad }, comunicaciones: { aceptado: false, texto: CONSENT_TXT.comunicaciones } },
  cliente: { fecha: new Date().toISOString(), zona: 'America/Chihuahua', origen: '/' } });
const call = (body, o = 'https://mexcy.test') => handle(new Request('https://mexcy.test/api/contacto', { method: 'POST', headers: { 'content-type': 'application/json', origin: o, 'user-agent': 'test' }, body: JSON.stringify(body) }), getEnv, '203.0.113.7');
let pass = 0, fail = 0; const t = async (name, fn) => { calls = []; mode = {}; try { await fn(); pass++; console.log('✓', name); } catch (e) { fail++; console.log('✗', name, '—', e.message); } };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: ${a} ≠ ${b}`); };
await t('envío válido → 200, guarda solicitud y aceptación, envía correo', async () => { const r = await call(good()); eq(r.status, 200, 'status'); const j = await r.json(); eq(j.ok, true, 'ok');
  eq(calls.some(c => c.url.includes('/aceptaciones') && c.method === 'POST'), true, 'aceptación'); eq(calls.some(c => c.url.includes('api.resend.com')), true, 'correo');
  const ac = JSON.parse(calls.find(c => c.url.includes('/aceptaciones')).body); eq(ac.terminos_texto, CONSENT_TXT.terminos, 'texto'); eq(ac.ip_hash.length, 32, 'ip hash'); eq(JSON.stringify(ac).includes('203.0.113.7'), false, 'ip en claro'); });
await t('sin aceptar términos → 422', async () => { const b = good(); b.consentimiento.terminos.aceptado = false; const r = await call(b); eq(r.status, 422, 'status'); eq(!!(await r.json()).campos.terms, true, 'campo'); eq(calls.length, 0, 'no toca BD'); });
await t('texto de consentimiento alterado → 422', async () => { const b = good(); b.consentimiento.privacidad.texto = 'otro'; eq((await call(b)).status, 422, 'status'); });
await t('versión antigua del aviso → 422', async () => { const b = good(); b.consentimiento.privacidad.version = '0.9'; eq((await call(b)).status, 422, 'status'); });
await t('correo inválido → 422', async () => { const b = good(); b.datos.correo = 'x@'; eq((await call(b)).status, 422, 'status'); });
await t('trampa para bots → 200 sin guardar ni enviar', async () => { const b = good(); b.hp = 'http://spam'; const r = await call(b); eq(r.status, 200, 'status'); eq(calls.length, 0, 'sin llamadas'); });
await t('envío demasiado rápido → 400', async () => { const b = good(); b.elapsedMs = 500; eq((await call(b)).status, 400, 'status'); });
await t('origen no permitido → 403', async () => { eq((await call(good(), 'https://otro.com')).status, 403, 'status'); });
await t('límite de 5 envíos en 10 min → 429', async () => { mode.count = 5; eq((await call(good())).status, 429, 'status'); });
await t('fallo de correo → 502 (sin éxito falso)', async () => { mode.mailFail = true; const r = await call(good()); eq(r.status, 502, 'status'); eq(calls.some(c => c.method === 'PATCH' && c.body.includes('fallido')), true, 'marca fallido'); });
await t('fallo de base de datos → 500 y no se envía correo', async () => { mode.dbFail = true; const r = await call(good()); eq(r.status, 500, 'status'); eq(calls.some(c => c.url.includes('resend')), false, 'sin correo'); });
await t('método GET → 405', async () => { const r = await handle(new Request('https://mexcy.test/api/contacto'), getEnv, ''); eq(r.status, 405, 'status'); });
console.log(`\n${pass} correctas, ${fail} fallidas`); process.exit(fail ? 1 : 0);
await t('Cloudflare onRequest (GET) → 405', async () => { const r = await onRequest(); eq(r.status, 405, 'status'); });
console.log(`${pass} correctas, ${fail} fallidas`);
