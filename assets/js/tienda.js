/*
 * tienda.js · la tienda del catálogo de VALSA (tienda.html; documento, 2.4 y 3.7).
 *
 * Todos los collares con filtros de colección, color, precio y orden. La rejilla, el panel, los chips y
 * la URL (coleccion, color, min, max y orden) los arma filtros.js, que comparte con coleccion.html; aquí
 * solo va lo propio de la tienda: el <head>, los textos del HTML y qué collares y colecciones entran.
 * tienda.html?coleccion=<slug> sigue funcionando como siempre (es el filtro de colección).
 *
 * No lleva ningún texto, producto, color ni precio escrito: todo sale de los datos y de TEXTOS.
 * Necesita datos.js, interfaz.js, tarjeta.js y filtros.js.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.tienda) return;

  var rejilla = null; // lo que devuelve VALSA.filtros.montar()

  function montar() {
    var ui = VALSA.interfaz;
    if (!ui || !VALSA.datos || typeof VALSA.tarjeta !== 'function' || !VALSA.filtros) return;
    ui.cargarDatos().then(function (r) {
      if (!r) return; // sin hoja ni respaldo: la página queda con cabecera y pie
      // <head>: título de meta.titulo_tienda y meta description de meta.descripcion_tienda, como la portada.
      var titulo = ui.t('meta.titulo_tienda', null, { opcional: true });
      if (titulo) document.title = titulo;
      var descripcion = ui.t('meta.descripcion_tienda', null, { opcional: true });
      if (descripcion) {
        var meta = document.querySelector('meta[name="description"]');
        if (!meta) {
          meta = ui.crear('meta', { name: 'description' });
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', descripcion);
      }

      ui.llenarTextos(document);
      rejilla = VALSA.filtros.montar({ collares: r.collares, colecciones: r.colecciones });
      Array.prototype.forEach.call(document.querySelectorAll('[data-tienda]'), function (b) { b.hidden = false; });
    });
  }

  VALSA.tienda = { montar: montar, estado: function () { return rejilla ? rejilla.estado() : null; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
