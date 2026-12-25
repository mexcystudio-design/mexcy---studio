// MEXCY STUDIO · genera páginas estáticas que Google puede indexar:
//   /proyectos/              índice de proyectos
//   /proyectos/<id>/         una ficha por proyecto
//   /servicios/              índice de servicios
//   /servicios/<slug>/       una página por servicio
// y actualiza public/sitemap.xml. Los datos salen del mismo index.html (PROJECTS y SERVICES), así no se duplica información.
// Uso: node tools/paginas-seo.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const SITE = 'https://mexcy.com.mx';
const HOY = new Date().toISOString().slice(0, 10);
const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
const a = html.indexOf("const IMG='assets/img/'"), b = html.indexOf('/* CARGA: intro');
if (a < 0 || b < 0) throw new Error('No encontré los datos en index.html');
const code = html.slice(a, b).replace(/const FEATURED[^\n]*\n/, '');
const D = new Function('esc', 'clamp', 'LANG', 'tr', code + ';return {PROJECTS,SERVICES,AR};')(s => s, (v, x, y) => Math.max(x, Math.min(y, v)), 'es', s => s);
const { PROJECTS, SERVICES, AR } = D;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const img = (k, s = 's') => `/assets/img/${k}-${s}.webp`;
const corto = (s, n = 155) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…'; };
const WA = 'https://wa.me/526391906547';
const LOGO = fs.readFileSync(path.join(PUB, 'assets/brand/logotipo.svg'), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<svg[^>]*>/, '<svg viewBox="66 404 1596 272" aria-hidden="true" class="logo">');

// servicio → categorías de proyecto relacionadas (para mostrar trabajo real en cada página de servicio)
const REL = {
  'Branding e identidad visual': ['Branding'], 'Estrategia de marca': ['Branding'], 'Diseño gráfico': ['Branding', 'Ilustración'],
  'Diseño editorial': ['Branding'], 'Ilustración': ['Ilustración'], 'Creación de personajes': ['Ilustración'], 'Packaging': ['Packaging'],
  'Diseño de producto': ['Diseño de producto'], 'Cerámica': ['Cerámica'], 'Modelado y renderizado 3D': ['Modelado 3D'], 'Impresión 3D': ['Impresión 3D'],
  'Animación 3D': ['Modelado 3D'], 'Creación de contenido': ['Contenido digital'], 'Comunicación visual y publicidad': ['Branding'],
  'Fotografía': ['Impresión 3D', 'Diseño de producto'], 'Naming': ['Branding']
};
const SVC = SERVICES.map(s => ({ ...s, slug: slug(s.t) }));

const CSS = `
@font-face{font-family:Sora;font-weight:400;font-display:swap;src:url(/assets/fonts/sora-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:Sora;font-weight:600;font-display:swap;src:url(/assets/fonts/sora-latin-600-normal.woff2) format("woff2")}
@font-face{font-family:Sora;font-weight:700;font-display:swap;src:url(/assets/fonts/sora-latin-700-normal.woff2) format("woff2")}
:root{--negro:#0c0c0b;--blanco:#f2e7e7;--verde:#5eff00;--rojo:#ef001d;--g:max(20px,4vw)}
*{box-sizing:border-box}html{background:var(--negro)}body{margin:0;background:var(--negro);color:var(--blanco);font:400 17px/1.55 Sora,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit}img{max-width:100%;display:block;height:auto}
.top{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px var(--g);background:var(--negro);border-bottom:1px solid rgba(242,231,231,.2)}
.logo{height:16px;width:auto;fill:var(--blanco)}.top nav{display:flex;gap:18px;align-items:center;font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.top nav a{text-decoration:none}.top nav a:hover{color:var(--verde)}
.btn{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:13px 22px;background:var(--verde);color:var(--negro);font-weight:700;font-size:13px;letter-spacing:.05em;text-transform:uppercase;text-decoration:none}
.btn.l{background:transparent;color:var(--blanco);box-shadow:inset 0 0 0 1.5px var(--blanco)}
main{max-width:1240px;margin:0 auto;padding:clamp(40px,7vw,96px) var(--g)}
.k{font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--rojo)}
h1{font-size:clamp(38px,7vw,96px);line-height:.95;letter-spacing:-.035em;text-transform:uppercase;margin:14px 0 28px}
h2{font-size:clamp(24px,3vw,38px);letter-spacing:-.02em;text-transform:uppercase;margin:64px 0 20px;line-height:1.05}
.lead{font-size:clamp(18px,1.6vw,22px);line-height:1.4;max-width:46ch}
.grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:start}
.facts{display:grid;gap:14px}.facts div{border-top:1px solid rgba(242,231,231,.35);padding-top:10px}.facts b{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--rojo);margin-bottom:4px}
.cover{margin:40px 0;border-radius:4px;overflow:hidden}
.gal{columns:2;column-gap:16px}.gal figure{margin:0 0 16px;break-inside:avoid;border-radius:4px;overflow:hidden}.gal figcaption{font-size:13px;opacity:.7;padding:8px 2px 0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}
.card{display:block;text-decoration:none;border-radius:4px;overflow:hidden;background:#000}.card img{aspect-ratio:4/5;object-fit:cover;width:100%;transition:transform .6s cubic-bezier(.23,1,.32,1)}
.card:hover img{transform:scale(1.04)}.card span{display:block;padding:12px 14px;font-weight:700;text-transform:uppercase;letter-spacing:-.01em}.card small{display:block;font-weight:400;font-size:12px;letter-spacing:.06em;opacity:.7;margin-top:4px}
.svc{display:grid;gap:0;border-top:1px solid rgba(242,231,231,.35)}.svc a{display:flex;justify-content:space-between;gap:16px;padding:20px 0;border-bottom:1px solid rgba(242,231,231,.35);text-decoration:none;font-size:clamp(20px,2.4vw,32px);font-weight:700;text-transform:uppercase;letter-spacing:-.02em}
.svc a:hover{color:var(--verde)}
.tags{display:flex;flex-wrap:wrap;gap:8px}.tags span{border-radius:999px;padding:8px 12px;box-shadow:inset 0 0 0 1px rgba(242,231,231,.5);font-size:13px}
.cta{margin-top:72px;padding:clamp(24px,4vw,48px);border-radius:4px;background:var(--blanco);color:var(--negro);display:grid;gap:18px}
.cta h2{margin:0}.cta .btn.l{color:var(--negro);box-shadow:inset 0 0 0 1.5px var(--negro)}.cta p{margin:0;max-width:52ch}
.row{display:flex;flex-wrap:wrap;gap:10px}
dl{margin:0}dt{font-weight:700;margin-top:18px}dd{margin:6px 0 0}
footer{padding:40px var(--g) 56px;border-top:1px solid rgba(242,231,231,.2);font-size:13px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;opacity:.85}
.nw{white-space:nowrap}
@media (max-width:820px){.grid{grid-template-columns:1fr}.gal{columns:1}.top nav a:not(.btn){display:none}}
`;

const page = ({ ruta, title, desc, ogImg, body, ld }) => `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${ruta}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="MEXCY STUDIO"><meta property="og:locale" content="es_MX">
<meta property="og:url" content="${SITE}${ruta}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}${ogImg}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0c0c0b">
<link rel="icon" type="image/svg+xml" href="/assets/brand/favicon.svg"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/sora-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="top"><a href="/" aria-label="MEXCY STUDIO, inicio">${LOGO}</a><nav aria-label="Principal"><a href="/proyectos/">Proyectos</a><a href="/servicios/">Servicios</a><a href="/#nosotros">Nosotros</a><a class="btn" href="/#contacto">Cotiza</a></nav></header>
<main>
${body}
</main>
<footer><span>© ${new Date().getFullYear()} <span class="nw">MEXCY</span> STUDIO · Estudio creativo en Delicias, Chihuahua, México</span><span><a href="mailto:mexcystudio@gmail.com">mexcystudio@gmail.com</a> · <a href="${WA}">+52 639 190 6547</a> · <a href="https://www.instagram.com/mexcystudio/">Instagram</a> · <a href="https://www.behance.net/mexcy_studio">Behance</a></span></footer>
</body>
</html>
`;

const ORG = { '@id': `${SITE}/#estudio` };
const migas = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) });
const cta = (titulo, texto) => `<section class="cta"><h2>${titulo}</h2><p>${texto}</p><div class="row"><a class="btn" href="/#contacto">Cotiza tu proyecto</a><a class="btn l" href="${WA}">Escríbenos por WhatsApp</a></div></section>`;
const tarjeta = p => `<a class="card" href="/proyectos/${p.id}/"><img src="${img(p.cover)}" alt="${esc((p.gallery.find(g => g[0] === p.cover) || p.gallery[0])[1])}" loading="lazy" decoding="async" width="820" height="1025"><span>${esc(p.t)}<small>${esc(p.cats.join(' · '))}</small></span></a>`;

const escribir = (ruta, contenido) => { const dir = path.join(PUB, ruta); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), contenido); };
const urls = [['/', '1.0', 'weekly']];

// —— fichas de proyecto ——
PROJECTS.forEach((p, i) => {
  const ruta = `/proyectos/${p.id}/`;
  const cv = p.gallery.find(g => g[0] === p.cover) || p.gallery[0];
  const otros = PROJECTS.filter(q => q.id !== p.id && q.cats.some(c => p.cats.includes(c))).slice(0, 4);
  const servs = SVC.filter(s => (REL[s.t] || []).some(c => p.cats.includes(c))).slice(0, 4);
  const body = `<p class="k">${esc(p.cats.join(' · '))}</p>
<h1>${esc(p.t)}</h1>
<div class="grid"><p class="lead">${esc(p.desc)}</p>
<div class="facts"><div><b>Cliente</b>${esc(p.client)}</div><div><b>Disciplinas</b>${esc(p.cats.join(' · '))}</div><div><b>Entregables</b>${p.deliver.map(esc).join('<br>')}</div>${servs.length ? `<div><b>Servicios relacionados</b>${servs.map(s => `<a href="/servicios/${s.slug}/">${esc(s.t)}</a>`).join('<br>')}</div>` : ''}</div></div>
<figure class="cover"><img src="${img(cv[0], 'l')}" alt="${esc(cv[1])}" decoding="async"></figure>
${p.quote ? `<blockquote class="lead" style="margin:0 0 40px">“${esc(p.quote.text)}”<br><small class="k">${esc(p.quote.by)} — ${esc(p.quote.brand)}</small></blockquote>` : ''}
<section class="gal">${p.gallery.filter(g => g[0] !== cv[0]).map(([k, alt]) => `<figure><img src="${img(k)}" srcset="${img(k)} 820w, ${img(k, 'l')} 1600w" sizes="(max-width:820px) 100vw, 50vw" alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${esc(alt)}</figcaption></figure>`).join('\n')}</section>
${otros.length ? `<h2>Más proyectos</h2><div class="cards">${otros.map(tarjeta).join('')}</div>` : ''}
${cta('¿Tienes un proyecto así?', 'Cuéntanos tu idea y la convertimos en una marca sólida, estratégica y memorable. Trabajamos en persona en Delicias, Chihuahua, y a distancia en todo México y Latinoamérica. Cotizamos en MXN o USD.')}`;
  const desc = corto(`${p.t}: ${p.desc}`);
  escribir(ruta, page({
    ruta, title: `${p.t} · ${p.cats.slice(0, 2).join(' y ')} | MEXCY STUDIO`, desc, ogImg: img(cv[0], 'l'), body,
    ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CreativeWork', name: p.t, description: p.desc, url: SITE + ruta, image: p.gallery.slice(0, 6).map(g => SITE + img(g[0], 'l')), creator: ORG, genre: p.cats, inLanguage: 'es-MX' }, migas([['Inicio', '/'], ['Proyectos', '/proyectos/'], [p.t, ruta]])] }
  }));
  urls.push([ruta, '0.7', 'monthly']);
});

// —— índice de proyectos ——
escribir('/proyectos/', page({
  ruta: '/proyectos/', title: 'Proyectos de branding, ilustración, packaging y 3D | MEXCY STUDIO',
  desc: 'Portafolio de MEXCY STUDIO: identidades de marca, packaging, ilustración, diseño de producto, cerámica, modelado e impresión 3D para marcas de Chihuahua, México y Latinoamérica.',
  ogImg: '/assets/brand/og-mexcy.jpg',
  body: `<p class="k">Portasueños</p><h1>Sueños hechos marca</h1><p class="lead">Branding, packaging, ilustración, diseño de producto, cerámica y 3D. Abre cada proyecto para ver la ficha completa.</p>
<h2>${PROJECTS.length} proyectos</h2><div class="cards">${PROJECTS.map(tarjeta).join('')}</div>${cta('¿Seguimos con tu marca?', 'Escríbenos y te respondemos con una propuesta para tu proyecto.')}`,
  ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'Proyectos de MEXCY STUDIO', url: `${SITE}/proyectos/`, publisher: ORG, hasPart: PROJECTS.map(p => ({ '@type': 'CreativeWork', name: p.t, url: `${SITE}/proyectos/${p.id}/` })) }, migas([['Inicio', '/'], ['Proyectos', '/proyectos/']])] }
}));
urls.push(['/proyectos/', '0.9', 'weekly']);

// —— páginas de servicio ——
const FAQ = s => [
  ['¿Trabajan solo en Delicias?', 'No. Atendemos en persona en Delicias, Chihuahua, y a distancia en todo México y Latinoamérica, con reuniones por videollamada y entregas digitales.'],
  ['¿En qué moneda cotizan?', 'Cotizamos en pesos mexicanos (MXN) o en dólares estadounidenses (USD). La moneda se indica en cada cotización.'],
  ['¿Cómo se paga?', 'Con un anticipo del 30 % al 40 % del total, según el tipo y alcance del proyecto, y el resto según el calendario de la cotización. La forma de pago es transferencia bancaria.'],
  ...(s.t === 'Branding e identidad visual' ? [['¿Cuánto tarda un proyecto de branding?', 'Como referencia, un branding completo toma de 3 a 6 semanas, contadas a partir del anticipo y de recibir la información del proyecto.']] : [])
];
SVC.forEach(s => {
  const ruta = `/servicios/${s.slug}/`;
  const rel = PROJECTS.filter(p => (REL[s.t] || []).some(c => p.cats.includes(c))).slice(0, 8);
  const faq = FAQ(s);
  const body = `<p class="k">Servicio · Delicias, Chihuahua y a distancia</p>
<h1>${esc(s.t)}</h1>
<div class="grid"><p class="lead">${esc(s.d)}</p><div class="facts"><div><b>Incluye</b><div class="tags" style="margin-top:8px">${s.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div></div><div><b>Dónde trabajamos</b>En persona en Delicias, Chihuahua, y a distancia en todo México y Latinoamérica.</div><div><b>Cotización</b>En MXN o USD.</div></div></div>
${rel.length ? `<h2>Proyectos de ${esc(s.t.toLowerCase())}</h2><div class="cards">${rel.map(tarjeta).join('')}</div>` : ''}
<h2>Preguntas frecuentes</h2><dl>${faq.map(([q, r]) => `<dt>${esc(q)}</dt><dd>${esc(r)}</dd>`).join('')}</dl>
<h2>Otros servicios</h2><nav class="svc" aria-label="Servicios">${SVC.filter(x => x !== s).map(x => `<a href="/servicios/${x.slug}/">${esc(x.t)}<span aria-hidden="true">→</span></a>`).join('')}</nav>
${cta(`Cotiza ${esc(s.t.toLowerCase())}`, 'Cuéntanos qué necesitas y te enviamos una cotización por escrito con alcance, entregables y calendario.')}`;
  const ogImg = s.media && s.media[0] ? img(s.media[0][0], 'l') : (rel[0] ? img(rel[0].cover, 'l') : '/assets/brand/og-mexcy.jpg');
  escribir(ruta, page({
    ruta, title: `${s.t} en Delicias, Chihuahua | MEXCY STUDIO`, desc: corto(`${s.t} en Delicias, Chihuahua y a distancia: ${s.d}`), ogImg, body,
    ld: { '@context': 'https://schema.org', '@graph': [
      { '@type': 'Service', name: s.t, serviceType: s.t, description: s.d, url: SITE + ruta, provider: ORG, areaServed: [{ '@type': 'City', name: 'Delicias' }, { '@type': 'State', name: 'Chihuahua' }, { '@type': 'Country', name: 'México' }] },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
      migas([['Inicio', '/'], ['Servicios', '/servicios/'], [s.t, ruta]])] }
  }));
  urls.push([ruta, '0.8', 'monthly']);
});

// —— índice de servicios ——
escribir('/servicios/', page({
  ruta: '/servicios/', title: 'Servicios de branding, diseño, ilustración y 3D en Delicias, Chihuahua | MEXCY STUDIO',
  desc: 'Branding, estrategia de marca, diseño gráfico y editorial, ilustración, packaging, diseño de producto, cerámica, modelado, animación e impresión 3D, contenido, fotografía y naming. Delicias, Chihuahua y a distancia.',
  ogImg: '/assets/brand/og-mexcy.jpg',
  body: `<p class="k">Servicios <span class="nw">MEXCY</span></p><h1>Servicios</h1><p class="lead">Catálogo de servicios profesionales del estudio para empresas, marcas y negocios que buscan destacar y evolucionar. En persona en Delicias, Chihuahua, y a distancia en todo México y Latinoamérica. Cotizamos en MXN o USD.</p>
<h2>${SVC.length} disciplinas</h2><nav class="svc" aria-label="Servicios">${SVC.map(x => `<a href="/servicios/${x.slug}/">${esc(x.t)}<span aria-hidden="true">→</span></a>`).join('')}</nav>${cta('¿No sabes por dónde empezar?', 'Cuéntanos tu idea y te recomendamos el servicio que mejor le queda a tu proyecto.')}`,
  ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: 'Servicios de MEXCY STUDIO', url: `${SITE}/servicios/`, publisher: ORG }, migas([['Inicio', '/'], ['Servicios', '/servicios/']])] }
}));
urls.push(['/servicios/', '0.9', 'monthly']);

fs.writeFileSync(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, pr, cf]) => `  <url><loc>${SITE}${u}</loc><lastmod>${HOY}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);
console.log('páginas:', urls.length - 1, '· proyectos', PROJECTS.length, '· servicios', SVC.length);
