/*
 * scripts/publicar.mjs · arma publico/, la carpeta que publica Cloudflare Pages.
 *
 * En Cloudflare: comando de build `node scripts/publicar.mjs`, directorio de salida `publico`, rama de
 * producción `main`. En local se corre igual, desde la raíz del repo: node scripts/publicar.mjs
 *
 * Node sin dependencias (nada de package.json ni npm). Necesita Node 18 o más nuevo (usa fetch).
 *
 * Qué hace, en este orden:
 *   1. Borra publico/ si existe y la vuelve a crear.
 *   2. Comprueba que esté todo lo de LISTA_BLANCA. Si falta algo, termina con error.
 *   3. Copia LISTA_BLANCA. Las carpetas van enteras, menos los .zip y los archivos de sistema.
 *   4. Lee la hoja de Google y escribe sitemap.xml y robots.txt.
 * Si algo falla en cualquier paso, borra publico/ y termina con código 1: nunca queda una carpeta a medias
 * ni un sitemap incompleto.
 *
 * Lo que no está en LISTA_BLANCA no se publica, aunque esté en el repo: docs/, pruebas/, datos/fuente/
 * (el Excel), README.md, .gitignore, .gitattributes, scripts/ y cualquier .zip.
 *
 * El sitemap sale de la hoja, no de una lista escrita: se carga con el mismo assets/js/datos.js que usa el
 * sitio (los mismos enlaces de exportación CSV que arma con datos/hoja.json, y la misma validación), así que
 * trae exactamente las colecciones y los collares que el sitio muestra. Si la hoja no responde, falla: no
 * se usa el respaldo para el sitemap.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Dominio del sitio, sin barra al final. De aquí salen las URL del sitemap y la línea Sitemap del robots.
const DOMINIO = 'https://valsa-catalogo.pages.dev';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'publico');

// Lo que se publica, con rutas relativas a la raíz del repo. Las carpetas se copian enteras.
const LISTA_BLANCA = [
  // Páginas
  'index.html',
  'tienda.html',
  'producto.html',
  'coleccion.html',
  'carrito.html',
  'terminos.html',
  'privacidad.html',
  'garantia.html',
  'retracto.html',
  'pqr.html',
  'cuidado-y-uso.html',
  '404.html',
  // Encabezados de Cloudflare (caché y seguridad)
  '_headers',
  // Código, marca, fuentes y fotos
  'assets',
  'img',
  // Datos que pide el sitio (datos/fuente/ no)
  'datos/hoja.json',
  'datos/respaldo.json',
  'datos/fotos-locales.json'
];

// Dentro de las carpetas no se copian los ZIP ni los archivos que dejan los sistemas operativos.
const NO_SE_COPIA = /(?:\.zip|^\.DS_Store|^Thumbs\.db|^desktop\.ini)$/i;

const LIMITE_MS = 20000; // por pestaña de la hoja: en el build hay tiempo

// ------------------------------------------------------------------------------------------
// Utilidades
// ------------------------------------------------------------------------------------------

function fallar(mensaje) {
  throw new Error(mensaje);
}

function leerJSON(ruta) {
  return JSON.parse(fs.readFileSync(path.join(RAIZ, ruta), 'utf8'));
}

// Fecha del build en Colombia, AAAA-MM-DD (en-CA da ese formato).
function fechaDelBuild() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date());
}

function escaparXML(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// Cuenta archivos y bytes de lo copiado, para el resumen del final.
function medir(ruta) {
  const info = fs.statSync(ruta);
  if (!info.isDirectory()) return { archivos: 1, bytes: info.size };
  return fs.readdirSync(ruta).reduce((total, nombre) => {
    const parcial = medir(path.join(ruta, nombre));
    return { archivos: total.archivos + parcial.archivos, bytes: total.bytes + parcial.bytes };
  }, { archivos: 0, bytes: 0 });
}

// ------------------------------------------------------------------------------------------
// La hoja, con assets/js/datos.js
// ------------------------------------------------------------------------------------------

// datos.js está escrito para el navegador. Se ejecuta aquí en un contexto aparte con lo poco que usa del
// navegador (window, document.currentScript, fetch, URL, temporizadores) y se le pasan como objetos ya
// leídos datos/hoja.json, el respaldo y la lista de fotos, para que no intente leer archivos por URL.
async function cargarHoja() {
  const rutaDatos = path.join(RAIZ, 'assets/js/datos.js');
  const avisosConsola = [];
  const contexto = {
    window: { location: { href: pathToFileURL(RAIZ + path.sep).href } },
    document: { currentScript: { src: pathToFileURL(rutaDatos).href }, getElementsByTagName: () => [] },
    console: { warn: (m) => avisosConsola.push(m), log: () => {}, error: (m) => avisosConsola.push(m) },
    fetch, AbortController, URL, setTimeout, clearTimeout
  };
  vm.createContext(contexto);
  vm.runInContext(fs.readFileSync(rutaDatos, 'utf8'), contexto, { filename: 'assets/js/datos.js' });

  const datos = contexto.window.VALSA && contexto.window.VALSA.datos;
  if (!datos || typeof datos.cargar !== 'function') fallar('assets/js/datos.js no dejó VALSA.datos.cargar');

  const r = await datos.cargar({
    hoja: leerJSON('datos/hoja.json'),
    respaldo: leerJSON('datos/respaldo.json'),
    fotosLocales: leerJSON('datos/fotos-locales.json').skus,
    limiteMs: LIMITE_MS
  });

  if (r.origen !== 'hoja') {
    // El aviso de datos.js sigue con "; se usa el respaldo": eso vale para el sitio, no para el build.
    const aviso = r.avisos.find((a) => /La hoja no se pudo usar/.test(a)) || 'origen: ' + r.origen;
    fallar('La hoja no respondió, así que no se arma un sitemap incompleto. ' + aviso.split('; se usa')[0] + '.');
  }
  if (!r.colecciones.length) fallar('La hoja no trajo ninguna colección');
  if (!r.collares.length) fallar('La hoja no trajo ningún collar');
  return r;
}

// ------------------------------------------------------------------------------------------
// sitemap.xml y robots.txt
// ------------------------------------------------------------------------------------------

// Portada, tienda, cada colección (en el orden de COLECCIONES) y cada collar (en el orden de PRODUCTOS).
// No entran carrito.html, 404.html ni las páginas legales.
// Van las URL finales, sin ".html": Cloudflare Pages sirve /tienda.html como /tienda (la versión con .html
// redirige), y un sitemap tiene que listar la URL que responde, no una que redirige.
function urlsDelSitemap(r) {
  return [
    DOMINIO + '/',
    DOMINIO + '/tienda',
    ...r.colecciones.map((c) => DOMINIO + '/coleccion?c=' + encodeURIComponent(c.slug)),
    ...r.collares.map((c) => DOMINIO + '/producto?sku=' + encodeURIComponent(c.sku))
  ];
}

function sitemap(urls, fecha) {
  const lineas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
  urls.forEach((u) => {
    lineas.push('  <url>', '    <loc>' + escaparXML(u) + '</loc>', '    <lastmod>' + fecha + '</lastmod>', '  </url>');
  });
  lineas.push('</urlset>', '');
  return lineas.join('\n');
}

function robots() {
  return ['User-agent: *', 'Allow: /', 'Sitemap: ' + DOMINIO + '/sitemap.xml', ''].join('\n');
}

// ------------------------------------------------------------------------------------------
// Build
// ------------------------------------------------------------------------------------------

async function publicar() {
  if (typeof fetch !== 'function') {
    fallar('Este Node (' + process.version + ') no trae fetch. Hace falta Node 18 o más nuevo; en Cloudflare, la variable NODE_VERSION.');
  }
  if (/\/$/.test(DOMINIO)) fallar('DOMINIO no puede terminar en barra: ' + DOMINIO);

  // 1. publico/ desde cero.
  fs.rmSync(SALIDA, { recursive: true, force: true });
  fs.mkdirSync(SALIDA, { recursive: true });

  // 2. Todo lo de la lista blanca tiene que estar.
  const faltan = LISTA_BLANCA.filter((ruta) => !fs.existsSync(path.join(RAIZ, ruta)));
  if (faltan.length) fallar('Falta en el repo lo que se publica: ' + faltan.join(', '));

  // 3. Copia.
  for (const ruta of LISTA_BLANCA) {
    fs.cpSync(path.join(RAIZ, ruta), path.join(SALIDA, ruta), {
      recursive: true,
      filter: (origen) => !NO_SE_COPIA.test(path.basename(origen))
    });
  }

  // 4. sitemap.xml y robots.txt, desde la hoja.
  const r = await cargarHoja();
  const urls = urlsDelSitemap(r);
  const fecha = fechaDelBuild();
  fs.writeFileSync(path.join(SALIDA, 'sitemap.xml'), sitemap(urls, fecha));
  fs.writeFileSync(path.join(SALIDA, 'robots.txt'), robots());

  // Resumen para el registro del build.
  const total = medir(SALIDA);
  console.log('publico/ lista: ' + total.archivos + ' archivos, ' + (total.bytes / 1048576).toFixed(1) + ' MB.');
  console.log('sitemap.xml: ' + urls.length + ' URL (portada, tienda, ' + r.colecciones.length + ' colecciones y ' +
    r.collares.length + ' collares), lastmod ' + fecha + '.');
  console.log('robots.txt: Sitemap ' + DOMINIO + '/sitemap.xml');
  r.avisos.forEach((a) => console.log('Aviso de la hoja: ' + a));
}

publicar().catch((e) => {
  fs.rmSync(SALIDA, { recursive: true, force: true });
  console.error('No se publicó nada: ' + (e && e.message ? e.message : e));
  process.exitCode = 1;
});
