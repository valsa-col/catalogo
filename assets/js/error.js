/*
 * error.js · la página 404 del catálogo de VALSA (404.html).
 *
 * Pone lo que sale de TEXTOS: el título de la pestaña (meta.titulo_error) y, con llenarTextos, el h1
 * (error.titulo), el texto (error.texto), el botón a la tienda (error.boton) y el enlace de salto. Si una
 * clave falta, su elemento se quita y queda anotada en VALSA.interfaz.faltantes().
 * Necesita datos.js e interfaz.js.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.error) return;

  function montar() {
    var ui = VALSA.interfaz;
    if (!ui) return;
    ui.cargarDatos().then(function (r) {
      if (!r) return; // sin hoja ni respaldo: la página queda con cabecera y pie
      var titulo = ui.t('meta.titulo_error');
      if (titulo) document.title = titulo;
      ui.llenarTextos(document);
    });
  }

  VALSA.error = { montar: montar };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
