// MEXCY STUDIO · Función de contacto (Cloudflare Pages Functions) · ruta: POST /api/contacto
// Valida la solicitud, registra la aceptación (inmutable) en Supabase y notifica por correo con Resend.
// Variables de entorno (Cloudflare > Workers & Pages > tu proyecto > Settings > Variables and Secrets). NUNCA en el código del sitio:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, RESEND_FROM, CONTACT_TO, IP_SALT, ALLOWED_ORIGINS (coma)
const DOC_VER = { terminos: '1.2', privacidad: '1.3', cookies: '1.1', cancelaciones: '1.2' };
// Versiones que se aceptan: la vigente y la anterior inmediata (por si alguien tenía la página abierta antes de una actualización).
// Se registra la versión que la persona tuvo en pantalla y aceptó.
const VER_OK = { terminos: ['1.2', '1.1'], privacidad: ['1.3', '1.2'] };
export const CONSENT_TXT = {
  terminos: 'He leído y acepto los Términos y Condiciones de MEXCY STUDIO.',
  privacidad: 'He leído el Aviso de Privacidad de MEXCY STUDIO y conozco el tratamiento que se dará a mis datos personales.',
  comunicaciones: 'Acepto recibir novedades y promociones de MEXCY STUDIO por correo electrónico o WhatsApp. Puedo retirar esta autorización en cualquier momento.'
};
// Versión en inglés de las mismas casillas (sitio en inglés). Se registra el texto exacto que la persona vio y el idioma.
export const CONSENT_TXT_EN = {
  terminos: 'I have read and accept the Terms and Conditions of MEXCY STUDIO.',
  privacidad: 'I have read the Privacy Notice of MEXCY STUDIO and understand how my personal data will be handled.',
  comunicaciones: 'I agree to receive news and promotions from MEXCY STUDIO by email or WhatsApp. I can withdraw this permission at any time.'
};
const txtOk = (key, t) => t === CONSENT_TXT[key] || t === CONSENT_TXT_EN[key];
const SERVICIOS = ['Branding','Estrategia de marca','Diseño gráfico','Diseño editorial','Ilustración','Creación de personajes','Packaging','Diseño de producto','Cerámica','Modelado 3D','Impresión 3D','Animación 3D','Creación de contenido','Comunicación y publicidad','Fotografía','Naming'];
const PRESUPUESTOS = ['', 'Menos de $10,000 MXN', '$10,000 a $25,000 MXN', '$25,000 a $50,000 MXN', 'Más de $50,000 MXN'];
const INICIOS = ['', 'Lo antes posible', 'En 1 mes', 'En 1 a 3 meses', 'En más de 3 meses'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function validar(b) {
  const c = {}; const d = b && typeof b.datos === 'object' && b.datos ? b.datos : {};
  const out = {
    nombre: str(d.nombre, 80), correo: str(d.correo, 120).toLowerCase(), whatsapp: str(d.whatsapp, 20), marca: str(d.marca, 80), ubicacion: str(d.ubicacion, 80),
    servicios: Array.isArray(d.servicios) ? d.servicios.filter(s => SERVICIOS.includes(s)).slice(0, 16) : [],
    descripcion: str(d.descripcion, 2000), objetivos: str(d.objetivos, 1000), presupuesto: str(d.presupuesto, 40), inicio: str(d.inicio, 40), referencias: str(d.referencias, 300)
  };
  if (out.nombre.length < 2) c.nombre = 'Escribe tu nombre completo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.correo)) c.correo = 'Escribe un correo válido.';
  if (out.whatsapp && !/^\+?[\d\s().-]{8,20}$/.test(out.whatsapp)) c.whatsapp = 'Número no válido.';
  if (!out.servicios.length) c.servicios = 'Elige al menos un servicio.';
  if (out.descripcion.length < 20) c.descripcion = 'La descripción debe tener al menos 20 caracteres.';
  if (out.referencias && !/^https?:\/\/\S+\.\S+/.test(out.referencias)) c.referencias = 'Enlace no válido.';
  if (!PRESUPUESTOS.includes(out.presupuesto)) c.presupuesto = 'Opción no válida.';
  if (!INICIOS.includes(out.inicio)) c.inicio = 'Opción no válida.';
  const k = b && b.consentimiento || {};
  if (!(k.terminos && k.terminos.aceptado === true && VER_OK.terminos.includes(k.terminos.version) && txtOk('terminos', k.terminos.texto))) c.terms = 'Falta aceptar los Términos y Condiciones vigentes.';
  if (!(k.privacidad && k.privacidad.aceptado === true && VER_OK.privacidad.includes(k.privacidad.version) && txtOk('privacidad', k.privacidad.texto))) c.priv = 'Falta confirmar el Aviso de Privacidad vigente.';
  const mkt = !!(k.comunicaciones && k.comunicaciones.aceptado === true && txtOk('comunicaciones', k.comunicaciones.texto));
  const idioma = k.terminos && k.terminos.texto === CONSENT_TXT_EN.terminos ? 'en' : 'es';
  const TX = idioma === 'en' ? CONSENT_TXT_EN : CONSENT_TXT;
  if (!UUID.test(String(b && b.requestId || ''))) c._ = 'Solicitud no válida.';
  if (str(b && b.formId, 40) !== 'contacto-web-v1') c._ = 'Formulario no válido.';
  return { campos: c, datos: out, marketing: mkt, idioma, texto: TX, ver: { terminos: String(k.terminos && k.terminos.version || DOC_VER.terminos), privacidad: String(k.privacidad && k.privacidad.version || DOC_VER.privacidad) } };
}

async function sha256(t) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function handle(req, env, clientIp) {
  if (req.method !== 'POST') return json(405, { error: 'metodo' });
  const allowed = (env('ALLOWED_ORIGINS') || '').split(',').map(s => s.trim()).filter(Boolean);
  const origin = req.headers.get('origin') || '';
  if (allowed.length && !allowed.includes(origin)) return json(403, { error: 'origen' });
  if (!(req.headers.get('content-type') || '').includes('application/json')) return json(415, { error: 'tipo' });
  const raw = await req.text(); if (raw.length > 25000) return json(413, { error: 'tamano' });
  let b; try { b = JSON.parse(raw); } catch { return json(400, { error: 'json' }); }
  if (str(b.hp, 200)) return json(200, { ok: true });               // trampa para bots: no se guarda ni se envía nada
  if (!(Number(b.elapsedMs) >= 3000)) return json(400, { error: 'demasiado_rapido' });
  const v = validar(b);
  if (Object.keys(v.campos).length) return json(422, { error: 'validacion', campos: v.campos });

  // Vía Cloudflare (sin claves externas): guarda en Workers KV y avisa por correo con Cloudflare Email Service
  if (env('EMAIL') && env('SOLICITUDES')) return viaCloudflare(req, env, clientIp, b, v);

  const SB = env('SUPABASE_URL'), KEY = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!SB || !KEY || !env('RESEND_API_KEY') || !env('CONTACT_TO') || !env('RESEND_FROM') || !env('IP_SALT')) return json(500, { error: 'configuracion' });
  const sb = (path, init = {}) => fetch(`${SB}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const ip = clientIp || req.headers.get('cf-connecting-ip') || '';
  const ipHash = ip ? (await sha256(env('IP_SALT') + '|' + ip)).slice(0, 32) : null;
  const ua = str(req.headers.get('user-agent'), 200);
  const id = String(b.requestId).toLowerCase();
  const cli = b.cliente || {};
  const cliFecha = !isNaN(Date.parse(cli.fecha)) ? new Date(cli.fecha).toISOString() : null;
  try {
    if (ipHash) {
      const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const r = await sb(`solicitudes?select=id&ip_hash=eq.${ipHash}&recibido_en=gte.${encodeURIComponent(since)}`, { method: 'HEAD', headers: { Prefer: 'count=exact' } });
      const n = Number((r.headers.get('content-range') || '*/0').split('/')[1]);
      if (n >= 5) return json(429, { error: 'limite' });
    }
    const d = v.datos;
    const r1 = await sb('solicitudes?on_conflict=request_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ request_id: id, form_id: 'contacto-web-v1', nombre: d.nombre, correo: d.correo, whatsapp: d.whatsapp || null, marca: d.marca || null, ubicacion: d.ubicacion || null,
        servicios: d.servicios, descripcion: d.descripcion, objetivos: d.objetivos || null, presupuesto: d.presupuesto || null, inicio: d.inicio || null, referencias: d.referencias || null,
        marketing: v.marketing, ip_hash: ipHash, user_agent: ua, origen: str(cli.origen, 120) }) });
    if (!r1.ok) throw new Error('db_solicitud_' + r1.status);
    const r2 = await sb('aceptaciones?on_conflict=request_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ request_id: id, form_id: 'contacto-web-v1', titular_nombre: d.nombre, titular_correo: d.correo, cliente_fecha: cliFecha, cliente_zona: str(cli.zona, 64),
        terminos_version: v.ver.terminos, terminos_aceptado: true, terminos_texto: v.texto.terminos,
        privacidad_version: v.ver.privacidad, privacidad_aceptado: true, privacidad_texto: v.texto.privacidad,
        comunicaciones_aceptado: v.marketing, comunicaciones_texto: v.texto.comunicaciones,
        documentos_mostrados: DOC_VER, origen: str(cli.origen, 120), ip_hash: ipHash, user_agent: ua }) });
    if (!r2.ok) throw new Error('db_aceptacion_' + r2.status);
    await sb('bitacora', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ evento: 'solicitud_recibida', request_id: id }) });

    const html = `<h2>Nueva solicitud desde el sitio</h2><table cellpadding="6">${[['Nombre', d.nombre], ['Correo', d.correo], ['WhatsApp', d.whatsapp], ['Marca', d.marca], ['Ubicación', d.ubicacion], ['Servicios', d.servicios.join(', ')], ['Proyecto', d.descripcion], ['Objetivos', d.objetivos], ['Presupuesto', d.presupuesto], ['Inicio', d.inicio], ['Referencias', d.referencias], ['Acepta comunicaciones', v.marketing ? 'Sí' : 'No'], ['Folio', id]].filter(r => r[1]).map(([a, x]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(x).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`;
    const re = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': id },
      body: JSON.stringify({ from: env('RESEND_FROM'), to: [env('CONTACT_TO')], reply_to: d.correo, subject: `Nueva solicitud · ${d.servicios.join(', ')} · ${d.nombre}`, html }) });
    const estado = re.ok ? 'enviado' : 'fallido';
    await sb(`solicitudes?request_id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado_correo: estado }) });
    await sb('bitacora', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ evento: 'correo_' + estado, request_id: id, detalle: re.ok ? null : { status: re.status } }) });
    if (!re.ok) return json(502, { error: 'correo' });
    return json(200, { ok: true, id });
  } catch (e) {
    console.error('contacto_error', e && e.message);            // sin datos personales en los registros
    return json(500, { error: 'servidor' });
  }
}

const CONTACT_DEFAULT = 'mexcystudio@gmail.com';
const FROM_DEFAULT = 'cotizaciones@mexcy.com.mx';
const filas = (d, v, id) => [['Nombre', d.nombre], ['Correo', d.correo], ['WhatsApp', d.whatsapp], ['Marca', d.marca], ['Ubicación', d.ubicacion], ['Servicios', d.servicios.join(', ')], ['Proyecto', d.descripcion], ['Objetivos', d.objetivos], ['Presupuesto', d.presupuesto], ['Inicio', d.inicio], ['Referencias', d.referencias], ['Acepta comunicaciones', v.marketing ? 'Sí' : 'No'], ['Idioma del sitio', v.idioma === 'en' ? 'Inglés' : ''], ['Folio', id]].filter(r => r[1]);

export async function viaCloudflare(req, env, clientIp, b, v) {
  const KV = env('SOLICITUDES'), MAIL = env('EMAIL');
  const id = String(b.requestId).toLowerCase(), d = v.datos, cli = b.cliente || {};
  try {
    // sal aleatoria propia para el hash de IP (se crea una vez y vive en KV; nunca se guarda la IP)
    let salt = await KV.get('cfg:salt');
    if (!salt) { salt = crypto.randomUUID() + crypto.randomUUID(); await KV.put('cfg:salt', salt); }
    const ip = clientIp || req.headers.get('cf-connecting-ip') || '';
    const ipHash = ip ? (await sha256(salt + '|' + ip)).slice(0, 32) : null;
    if (ipHash) {
      const k = `rl:${ipHash}:${Math.floor(Date.now() / 600000)}`;
      const n = Number(await KV.get(k) || 0);
      if (n >= 5) return json(429, { error: 'limite' });
      await KV.put(k, String(n + 1), { expirationTtl: 1200 });
    }
    const key = 'sol:' + id;
    const previo = await KV.get(key, 'json');
    if (previo && previo.correo === 'enviado') return json(200, { ok: true, id, folio: previo.folio });
    // folio consecutivo legible para la persona: «SUEÑO - 0001», «SUEÑO - 0002»…
    let folio = previo && previo.folio;
    if (!folio) { const n = Number(await KV.get('cfg:folio') || 0) + 1; await KV.put('cfg:folio', String(n)); folio = 'SUEÑO - ' + String(n).padStart(4, '0'); }
    const ahora = new Date().toISOString();
    const cliFecha = !isNaN(Date.parse(cli.fecha)) ? new Date(cli.fecha).toISOString() : null;
    const registro = { folio, request_id: id, form_id: 'contacto-web-v1', recibido_en: ahora, datos: d, marketing: v.marketing, ip_hash: ipHash, user_agent: str(req.headers.get('user-agent'), 200), origen: str(cli.origen, 120),
      aceptacion: { titular_nombre: d.nombre, titular_correo: d.correo, cliente_fecha: cliFecha, cliente_zona: str(cli.zona, 64),
        idioma: v.idioma, terminos: { version: v.ver.terminos, aceptado: true, texto: v.texto.terminos }, privacidad: { version: v.ver.privacidad, aceptado: true, texto: v.texto.privacidad },
        comunicaciones: { aceptado: v.marketing, texto: v.texto.comunicaciones }, documentos_mostrados: DOC_VER }, correo: 'pendiente' };
    await KV.put(key, JSON.stringify(registro));
    const fs = filas(d, v, folio);
    const html = `<h2>Nueva solicitud desde mexcy.com.mx</h2><table cellpadding="6">${fs.map(([a, x]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(x).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table><p style="color:#666;font-size:12px">Aceptó Términos v${v.ver.terminos} y Aviso de Privacidad v${v.ver.privacidad} el ${ahora}.</p>`;
    const text = 'Nueva solicitud desde mexcy.com.mx\n\n' + fs.map(([a, x]) => `${a}: ${x}`).join('\n') + `\n\nAceptó Términos v${v.ver.terminos} y Aviso de Privacidad v${v.ver.privacidad} el ${ahora}.`;
    let ok = true;
    try {
      await MAIL.send({ to: env('CONTACT_TO') || CONTACT_DEFAULT, from: { email: env('MAIL_FROM') || FROM_DEFAULT, name: 'MEXCY STUDIO · Sitio web' }, replyTo: d.correo,
        subject: `${folio} · ${d.servicios.join(', ')} · ${d.nombre}`, text, html });
    } catch (e) { ok = false; console.error('correo_error', e && (e.code || e.message)); }
    registro.correo = ok ? 'enviado' : 'fallido';
    await KV.put(key, JSON.stringify(registro));
    if (!ok) return json(502, { error: 'correo' });
    return json(200, { ok: true, id, folio });
  } catch (e) {
    console.error('contacto_error', e && e.message);
    return json(500, { error: 'servidor' });
  }
}

// Cloudflare Pages: POST /api/contacto
export async function onRequestPost({ request, env }) {
  return handle(request, (k) => env[k], request.headers.get('cf-connecting-ip') || '');
}
export async function onRequest() { return json(405, { error: 'metodo' }); }
