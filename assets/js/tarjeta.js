/*
 * tarjeta.js · tarjeta de producto del catálogo de VALSA (documento, 3.3 y 3.4).
 *
 *   VALSA.tarjeta(collar, opciones) -> HTML de la tarjeta (texto), listo para insertAdjacentHTML.
 *
 * La usan la tira de destacados de la portada y, en la sección 6, la rejilla de la tienda. Se llama
 * cuando los datos ya cargaron (VALSA.interfaz.cargarDatos()), porque los textos salen de TEXTOS:
 * tarjeta.alt, tarjeta.insignia_bajo_pedido y tarjeta.agregar. No lleva ningún texto escrito.
 *
 * Partes:
 *   - Enlace a producto.html?sku=<SKU> con la foto 4:5 (01-700/01-1400) y, si existe, la de modelo encima,
 *     que entra al pasar el mouse (y que recién entonces se descarga). Sin foto, un bloque de color.
 *   - Insignia "bajo pedido" cuando el campo insignia del collar es bajo_pedido. Los collares no
 *     disponibles no llegan a la lista (datos.js), así que aquí no hay "Agotado".
 *   - Título, meta "Colección · color · color" y precio.
 *   - Botón "Agregar" solo si la página tiene carrito (VALSA.carrito.agregar, sección 8). Sin carrito no
 *     se pinta: un botón que no hace nada no sirve.
 *
 * opciones (todas opcionales):
 *   nivel   nivel del título, 2 a 6 (3 por defecto: la tarjeta va dentro de una sección con h2).
 *   sizes   atributo sizes de las fotos (por defecto, media pantalla en móvil y un cuarto desde 1024px).
 *
 * Necesita datos.js e interfaz.js. Las fotos que no cargan pasan a su alternativa con el manejador de
 * interfaz.js (data-alternativa / data-foto).
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.tarjeta) return;

  var SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw';

  // Escapa un texto para meterlo en HTML (contenido o atributo).
  function esc(valor) {
    return String(valor == null ? '' : valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function texto(clave, reemplazos) {
    var ui = VALSA.interfaz;
    if (ui) return ui.t(clave, reemplazos);
    return VALSA.datos ? VALSA.datos.texto(clave, reemplazos) : '';
  }

  // Nombre visible de la colección a partir de su slug.
  function nombreColeccion(slug) {
    var r = VALSA.interfaz && VALSA.interfaz.resultado();
    var lista = r && r.colecciones ? r.colecciones : [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].slug === slug) return lista[i].nombre;
    }
    return '';
  }

  // <img> de una foto de datos.fotos(): la pequeña con srcset a la grande y la otra fuente de alternativa.
  // diferida: la foto no se pide al pintar; src y srcset quedan en data-src y data-srcset hasta que
  // cargarDiferida() los pasa (la foto de modelo, que solo se ve al pasar el mouse).
  function imagen(foto, clase, alt, sizes, diferida) {
    var prefijo = diferida ? ' data-' : ' ';
    return '<img' +
      (clase ? ' class="' + clase + '"' : '') +
      prefijo + 'src="' + esc(foto.pequena) + '"' +
      prefijo + 'srcset="' + esc(foto.pequena) + ' 700w, ' + esc(foto.grande) + ' 1400w"' +
      ' sizes="' + esc(sizes) + '"' +
      ' width="700" height="875" loading="lazy" decoding="async"' +
      ' alt="' + esc(alt) + '"' +
      (foto.alternativaPequena ? ' data-alternativa="' + esc(foto.alternativaPequena) + '"' : '') +
      ' data-foto>';
  }

  function tarjeta(collar, opciones) {
    if (!collar || !collar.sku) return '';
    opciones = opciones || {};
    var nivel = Math.min(6, Math.max(2, parseInt(opciones.nivel, 10) || 3));
    var sizes = opciones.sizes || SIZES;
    var ui = VALSA.interfaz;
    var href = ui ? ui.url('producto.html?sku=' + encodeURIComponent(collar.sku)) : 'producto.html?sku=' + encodeURIComponent(collar.sku);
    var fotos = VALSA.datos ? VALSA.datos.fotos(collar) : { producto: null, modelo: null };

    // Foto: la de producto; encima, la de modelo, que entra al pasar el mouse (decorativa). La de modelo
    // es diferida: se pide la primera vez que el mouse entra en la tarjeta, así en táctil no se descarga.
    var foto = '';
    if (collar.insignia === 'bajo_pedido') {
      var insignia = texto('tarjeta.insignia_bajo_pedido');
      if (insignia) foto += '<span class="insignia insignia--bajo-pedido">' + esc(insignia) + '</span>';
    }
    if (fotos.producto) {
      foto += imagen(fotos.producto, '', texto('tarjeta.alt', { title: collar.nombre }), sizes);
      if (fotos.modelo) foto += imagen(fotos.modelo, 'tarjeta-producto__foto-2', '', sizes, true);
    }
    var claseFoto = 'foto' + (fotos.producto ? '' : ' foto--vacia');

    var meta = [nombreColeccion(collar.coleccion)].concat(collar.colores || []).filter(Boolean).join(' · ');
    var precio = VALSA.datos ? VALSA.datos.precio(collar.precio_cop) : '';

    var html =
      '<article class="tarjeta-producto">' +
        '<a class="tarjeta-producto__enlace" href="' + esc(href) + '">' +
          '<div class="' + claseFoto + '">' + foto + '</div>' +
          '<div class="tarjeta-producto__info">' +
            '<div class="tarjeta-producto__texto">' +
              '<h' + nivel + ' class="tarjeta-producto__titulo">' + esc(collar.nombre) + '</h' + nivel + '>' +
              (meta ? '<p class="tarjeta-producto__meta">' + esc(meta) + '</p>' : '') +
            '</div>' +
            (precio ? '<p class="tarjeta-producto__precio">' + esc(precio) + '</p>' : '') +
          '</div>' +
        '</a>';

    // Botón "Agregar": solo con carrito en la página.
    var agregar = VALSA.carrito && typeof VALSA.carrito.agregar === 'function' ? texto('tarjeta.agregar') : '';
    if (agregar) {
      html +=
        '<button type="button" class="boton boton--tarjeta tarjeta-producto__boton" data-agregar="' + esc(collar.sku) + '">' +
          '<span class="icono icono--mas" aria-hidden="true"></span>' + esc(agregar) +
        '</button>';
    }
    return html + '</article>';
  }

  // Foto de modelo: se pide al primer paso del mouse por la tarjeta (solo puntero de mouse: en táctil el
  // cambio de foto no existe y la descarga sobraría).
  function cargarDiferida(img) {
    var srcset = img.getAttribute('data-srcset');
    var src = img.getAttribute('data-src');
    img.removeAttribute('data-srcset');
    img.removeAttribute('data-src');
    if (srcset) img.srcset = srcset;
    if (src) img.src = src;
  }

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var tarjetaEl = e.target && e.target.closest ? e.target.closest('.tarjeta-producto') : null;
    if (!tarjetaEl) return;
    Array.prototype.forEach.call(tarjetaEl.querySelectorAll('img[data-src]'), cargarDiferida);
  });

  // Un solo manejador para todos los botones "Agregar" de la página.
  document.addEventListener('click', function (e) {
    var boton = e.target && e.target.closest ? e.target.closest('[data-agregar]') : null;
    if (!boton || !VALSA.carrito || typeof VALSA.carrito.agregar !== 'function') return;
    VALSA.carrito.agregar(boton.getAttribute('data-agregar'));
  });

  VALSA.tarjeta = tarjeta;
})();
