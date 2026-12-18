/*
 * coleccion.js · la página de una colección del catálogo de VALSA (coleccion.html?c=<slug>).
 *
 * Con un slug que está en COLECCIONES:
 *   - <head>: meta.titulo_coleccion y meta.descripcion_coleccion, con {title} = el nombre de la colección.
 *   - Banner: banda de arcilla con la foto de la colección (RUTA_BANNER, 750px en móvil y 2000px desde
 *     640px) al 40 % y el velo radial del hero; encima, banner_titulo (o el nombre, si viene vacío) como h1
 *     y banner_texto (si viene). Si la foto no carga, el manejador de interfaz.js la quita (data-foto) y
 *     queda el arcilla.
 *   - Rejilla: solo los collares de la colección, con filtros de color, precio y orden (filtros.js, el
 *     mismo de la tienda). La URL lleva c=<slug> y, después, los filtros: color, min, max y orden.
 *   - Sin piezas disponibles: el estado vacío de coleccion.vacia.
 *   - Al final, con piezas, el botón de vuelta a la tienda.
 * Con un slug que no está, o sin él: el estado vacío de coleccion.no_encontrada, sin banner, sin rejilla
 * y sin filtros; la pestaña queda con marca.nombre.
 *
 * No lleva ningún texto, producto, color ni precio escrito: todo sale de los datos y de TEXTOS.
 * Necesita datos.js, interfaz.js, tarjeta.js y filtros.js.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.coleccion) return;

  // Fotos del banner, en img/portada/colecciones/. {slug} y {ancho} (750 o 2000) se reemplazan.
  var RUTA_BANNER = 'img/portada/colecciones/portada-{slug}-{ancho}.jpg';

  var rejilla = null; // lo que devuelve VALSA.filtros.montar()

  function rutaBanner(slug, ancho) {
    return VALSA.interfaz.url(RUTA_BANNER.replace('{slug}', encodeURIComponent(slug)).replace('{ancho}', ancho));
  }

  function mostrar(selector) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (b) { b.hidden = false; });
  }

  function llenarHead(ui, coleccion) {
    var titulo = ui.t('meta.titulo_coleccion', { title: coleccion.nombre }, { opcional: true });
    if (titulo) document.title = titulo;
    var descripcion = ui.t('meta.descripcion_coleccion', { title: coleccion.nombre }, { opcional: true });
    if (descripcion) {
      var meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = ui.crear('meta', { name: 'description' });
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', descripcion);
    }
  }

  function pintarBanner(coleccion) {
    var banner = document.querySelector('[data-banner]');
    if (!banner) return;
    var titulo = banner.querySelector('[data-banner-titulo]');
    var texto = banner.querySelector('[data-banner-texto]');
    titulo.textContent = coleccion.banner_titulo || coleccion.nombre;
    if (coleccion.banner_texto) texto.textContent = coleccion.banner_texto;
    else texto.remove();

    // La foto: la <source> manda por debajo de 640px y el <img> desde ahí. Si la que toca no existe o no
    // carga, el manejador de errores de interfaz.js quita el <img> (lleva data-foto) y queda el arcilla.
    var movil = banner.querySelector('[data-banner-movil]');
    var foto = banner.querySelector('[data-banner-foto]');
    if (movil) movil.setAttribute('srcset', rutaBanner(coleccion.slug, 750));
    if (foto) foto.src = rutaBanner(coleccion.slug, 2000);
    banner.hidden = false;
  }

  function montar() {
    var ui = VALSA.interfaz;
    var main = document.querySelector('[data-coleccion]');
    if (!ui || !main || !VALSA.datos || typeof VALSA.tarjeta !== 'function' || !VALSA.filtros) return;
    ui.cargarDatos().then(function (r) {
      ui.llenarTextos(document);
      if (!r) { main.removeAttribute('aria-busy'); return; } // sin hoja ni respaldo: cabecera y pie vacíos

      var slug = String(new URLSearchParams(window.location.search).get('c') || '').trim().toLowerCase();
      var coleccion = null;
      for (var i = 0; slug && i < r.colecciones.length; i++) {
        if (r.colecciones[i].slug === slug) coleccion = r.colecciones[i];
      }

      if (!coleccion) {
        var marca = ui.t('marca.nombre');
        if (marca) document.title = marca;
        mostrar('[data-no-encontrada]');
        main.removeAttribute('aria-busy');
        return;
      }

      llenarHead(ui, coleccion);
      pintarBanner(coleccion);

      var collares = r.collares.filter(function (c) { return c.coleccion === coleccion.slug; });
      if (!collares.length) {
        mostrar('[data-coleccion-vacia]');
      } else {
        rejilla = VALSA.filtros.montar({ collares: collares, parametrosFijos: { c: coleccion.slug } });
        mostrar('[data-bloque-coleccion]');
        mostrar('[data-volver]');
      }
      main.removeAttribute('aria-busy');
    });
  }

  VALSA.coleccion = { montar: montar, estado: function () { return rejilla ? rejilla.estado() : null; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
