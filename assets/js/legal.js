/*
 * legal.js · las seis páginas legales del catálogo de VALSA (terminos.html, privacidad.html,
 * garantia.html, retracto.html, pqr.html y cuidado-y-uso.html).
 *
 * El cuerpo de cada página (el .prosa) está escrito en su HTML: es el texto legal aprobado de
 * docs/legales.html, copiado literal. Este script solo pone lo que sale de TEXTOS:
 *   - el h1 (data-texto="pagina.<página>_titulo") y la línea de pagina.actualizado;
 *   - el título de la pestaña: meta.titulo_pagina con {title} = el título de la página;
 *   - el bloque de contacto del final: pagina.contacto_titulo, pagina.contacto_texto y el botón de
 *     WhatsApp (whatsapp.boton, que lleva a wa.me/<whatsapp.numero>).
 * Si falta una clave, su elemento se quita (llenarTextos) y queda anotada en VALSA.interfaz.faltantes().
 *
 * Hueco del sitio: <main id="contenido" class="pagina-legal" data-pagina-legal>, con el h1 marcado con
 * data-titulo-pagina y el bloque de contacto con data-contacto (oculto hasta que hay datos).
 * Necesita datos.js e interfaz.js.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.legal) return;

  function montar() {
    var ui = VALSA.interfaz;
    var main = document.querySelector('[data-pagina-legal]');
    if (!ui || !main) return;
    ui.cargarDatos().then(function (r) {
      if (!r) return; // sin hoja ni respaldo: queda el texto legal, sin h1 ni contacto

      // Título de la pestaña: "{título de la página} · VALSA". Se lee antes de llenarTextos, que quita
      // el h1 si su clave falta.
      var h1 = main.querySelector('[data-titulo-pagina]');
      var tituloPagina = h1 ? ui.t(h1.getAttribute('data-texto')) : '';
      var titulo = tituloPagina ? ui.t('meta.titulo_pagina', { title: tituloPagina }) : '';
      if (titulo) document.title = titulo;

      // Botón de WhatsApp: sin número válido no se pinta.
      var boton = main.querySelector('[data-whatsapp]');
      var numero = ui.numeroWhatsapp();
      if (boton) {
        if (numero) boton.setAttribute('href', 'https://wa.me/' + numero);
        else boton.remove();
      }

      ui.llenarTextos(document); // el h1, la fecha, el contacto y el enlace de salto

      // El bloque de contacto sale solo si le quedó algo adentro.
      var contacto = main.querySelector('[data-contacto]');
      if (contacto && contacto.children.length) contacto.hidden = false;
    });
  }

  VALSA.legal = { montar: montar };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
