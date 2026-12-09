// MEXCY STUDIO · Worker: sirve el sitio y atiende el formulario en POST /api/contacto
import { handle } from '../functions/api/contacto.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contacto') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'metodo' }), { status: 405, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      }
      return handle(request, (k) => env[k], request.headers.get('cf-connecting-ip') || '');
    }
    return env.ASSETS.fetch(request);
  }
};
