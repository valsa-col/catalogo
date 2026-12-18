/*
 * interfaz.js · utilidades comunes de la cabecera, el pie y las páginas del catálogo de VALSA.
 * No pinta nada: espera a la capa de datos (datos.js), da los textos de TEXTOS con registro de los que
 * faltan, resuelve URLs de la hoja y crea elementos e iconos. Todo queda en window.VALSA.interfaz.
 *
 * No depende del orden de carga: lo que use VALSA.datos espera al DOMContentLoaded, cuando todos los
 * <script> normales de la página ya se ejecutaron.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.interfaz) return;

  // Raíz del sitio, calculada desde la ubicación de este script (assets/js/interfaz.js).
  var RAIZ = (function () {
    var script = document.currentScript;
    if (!script) {
      var lista = document.getElementsByTagName('script');
      for (var i = 0; i < lista.length; i++) {
        if (/assets\/js\/interfaz\.js(?:[?#]|$)/.test(lista[i].src)) script = lista[i];
      }
    }
    if (script && script.src) return new URL('../../', script.src).href;
    return new URL('./', window.location.href).href;
  })();

  var resultado = null; // lo que devolvió VALSA.datos.cargar()
  var faltantes = [];   // claves de TEXTOS que se pidieron y no estaban (o quedaron con marcadores)
  var promesaDatos = null;

  // Ejecuta fn cuando el documento terminó de leerse (todos los <script> normales ya corrieron).
  function listo(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  // Espera a datos.js y a su carga. Resuelve con el resultado de cargar(), o con null si no hay capa de
  // datos o si no trajo ningún texto (ni de la hoja ni del respaldo). Nunca rechaza.
  function cargarDatos() {
    if (promesaDatos) return promesaDatos;
    promesaDatos = new Promise(function (resolver) {
      listo(function () {
        if (!VALSA.datos || typeof VALSA.datos.cargar !== 'function') return resolver(null);
        VALSA.datos.cargar().then(function (r) {
          resultado = r;
          resolver(r && r.textos && Object.keys(r.textos).length ? r : null);
        }, function () { resolver(null); });
      });
    });
    return promesaDatos;
  }

  function anotarFaltante(descripcion) {
    if (faltantes.indexOf(descripcion) === -1) faltantes.push(descripcion);
  }

  var MARCADOR = /\{\{\s*[^{}]+?\s*\}\}|\{\s*[^{}\s]+\s*\}/;

  // Texto de TEXTOS. Devuelve "" (y lo anota como faltante) si la clave no está, si está vacía o si
  // quedó algún marcador sin reemplazar. Los reemplazos vacíos no cuentan: el marcador queda sin valor.
  // opciones.opcional: una clave vacía a propósito (por ejemplo pie.instagram_url) no se anota.
  function t(clave, reemplazos, opciones) {
    var textos = resultado && resultado.textos ? resultado.textos : {};
    var opcional = opciones && opciones.opcional;
    if (!Object.prototype.hasOwnProperty.call(textos, clave) || textos[clave] === '') {
      if (!opcional) anotarFaltante(clave);
      return '';
    }
    var limpios = {};
    if (reemplazos) {
      for (var k in reemplazos) {
        if (reemplazos[k] !== '' && reemplazos[k] != null) limpios[k] = reemplazos[k];
      }
    }
    var valor = VALSA.datos.texto(clave, limpios);
    var sobra = valor.match(MARCADOR);
    if (sobra) {
      anotarFaltante(clave + ' (sin valor para ' + sobra[0] + ')');
      return '';
    }
    return valor;
  }

  // Llena el HTML escrito con huecos: [data-texto="clave"] recibe el texto y [data-etiqueta="clave"] el
  // aria-label. Si la clave falta, el elemento se quita (nunca queda vacío ni con la clave a la vista) y
  // queda anotada en faltantes().
  function llenarTextos(raiz) {
    raiz = raiz || document;
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-texto]'), function (el) {
      var valor = t(el.getAttribute('data-texto'));
      if (valor) el.textContent = valor;
      else el.remove();
    });
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-etiqueta]'), function (el) {
      var valor = t(el.getAttribute('data-etiqueta'));
      if (valor) el.setAttribute('aria-label', valor);
      else el.remove();
    });
  }

  // Claves de TEXTOS en el orden de la hoja.
  function claves() {
    return resultado && resultado.textos ? Object.keys(resultado.textos) : [];
  }

  // URL que viene de la hoja: "#ancla", http(s), mailto y tel se usan tal cual; una ruta relativa se
  // resuelve contra la raíz del sitio. Cualquier otro esquema (javascript:, data:...) se descarta.
  function url(valor) {
    var v = String(valor == null ? '' : valor).trim();
    if (!v) return '';
    if (v.charAt(0) === '#') return v;
    if (/^(?:https?:|mailto:|tel:)/i.test(v)) return v;
    if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.indexOf('//') === 0) return '';
    try {
      return new URL(v, RAIZ).href;
    } catch (e) {
      return '';
    }
  }

  // ¿La URL apunta a la página actual? (para aria-current). Compara ruta y consulta, sin el ancla y sin el
  // ".html": Cloudflare Pages sirve /tienda.html como /tienda, y los enlaces de la hoja llevan la extensión.
  function esPaginaActual(href) {
    if (!href || href.charAt(0) === '#') return false;
    try {
      var u = new URL(href, window.location.href);
      var aqui = window.location;
      var ruta = function (p) { return p.replace(/\/index\.html$/, '/').replace(/\.html$/, ''); };
      return u.origin === aqui.origin && ruta(u.pathname) === ruta(aqui.pathname) && u.search === aqui.search;
    } catch (e) {
      return false;
    }
  }

  // Crea un elemento: crear('a', { class: 'x', href: '...' }, [hijos o texto]).
  function crear(etiqueta, atributos, hijos) {
    var el = document.createElement(etiqueta);
    if (atributos) {
      for (var nombre in atributos) {
        var v = atributos[nombre];
        if (v === null || v === undefined || v === false) continue;
        if (nombre === 'class') el.className = v;
        else if (v === true) el.setAttribute(nombre, '');
        else el.setAttribute(nombre, v);
      }
    }
    [].concat(hijos == null ? [] : hijos).forEach(function (h) {
      if (h === null || h === undefined || h === '') return;
      el.appendChild(typeof h === 'string' ? document.createTextNode(h) : h);
    });
    return el;
  }

  // Icono de assets/marca/iconos/ pintado en currentColor (clases .icono--* de catalogo.css). Decorativo.
  function icono(nombre, clase) {
    return crear('span', { class: 'icono icono--' + nombre + (clase ? ' ' + clase : ''), 'aria-hidden': 'true' });
  }

  // Ruta de un archivo del sitio (marca, iconos...) a partir de la raíz.
  function archivo(ruta) {
    return RAIZ + ruta;
  }

  // Bloqueo del scroll del fondo (lo usan el menú móvil y los paneles). Cuenta los pedidos, para que
  // dos paneles no se pisen.
  var bloqueos = 0;
  function bloquearScroll(activo) {
    bloqueos = Math.max(0, bloqueos + (activo ? 1 : -1));
    document.documentElement.classList.toggle('scroll-bloqueado', bloqueos > 0);
  }

  // Número de WhatsApp en solo dígitos (como lo pide wa.me), o "" si no sirve.
  function numeroWhatsapp() {
    var n = t('whatsapp.numero').replace(/[\s+()-]/g, '');
    return /^\d{8,15}$/.test(n) ? n : '';
  }

  // Fotos con respaldo (tarjetas, colecciones, hero). Una <img data-alternativa="url"> que no carga
  // prueba la alternativa una sola vez (sin srcset). Si la que falla es una <img data-foto> sin
  // alternativa, se quita y su caja .foto queda como bloque de color: nunca el icono de imagen rota.
  // Se escucha en captura porque el evento error no sube por el DOM.
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    var alternativa = img.getAttribute('data-alternativa');
    if (alternativa) {
      img.removeAttribute('data-alternativa');
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.src = alternativa;
      return;
    }
    if (!img.hasAttribute('data-foto')) return;
    var caja = img.parentNode;
    img.remove();
    if (caja && caja.classList && caja.classList.contains('foto') && !caja.querySelector('img')) caja.classList.add('foto--vacia');
  }, true);

  VALSA.interfaz = {
    RAIZ: RAIZ,
    listo: listo,
    cargarDatos: cargarDatos,
    t: t,
    llenarTextos: llenarTextos,
    claves: claves,
    url: url,
    esPaginaActual: esPaginaActual,
    crear: crear,
    icono: icono,
    archivo: archivo,
    bloquearScroll: bloquearScroll,
    numeroWhatsapp: numeroWhatsapp,
    faltantes: function () { return faltantes.slice(); },
    resultado: function () { return resultado; }
  };
})();
