/*
 * portada.js · la portada del catálogo de VALSA (index.html; documento, 2.3).
 *
 * Llena la página cuando cargan los datos (VALSA.interfaz.cargarDatos):
 *   - <head>: el título sale de meta.titulo_home y la meta description de meta.descripcion_home.
 *   - Hero: el alt del lockup sale de home.hero_alt; la foto de fondo es img/portada/hero-750.jpg en
 *     móvil e img/portada/hero-2000.jpg desde 640px y, si no carga, la foto de modelo del primer collar
 *     destacado (reemplazo provisional). El parallax suave sigue al scroll.
 *   - Cada elemento con data-texto="clave" recibe ese texto de TEXTOS (también el enlace de salto al
 *     contenido, general.saltar, fuera de <main>). Si la clave falta, el elemento se quita (y queda
 *     anotada en VALSA.interfaz.faltantes()).
 *   - Colecciones: una tarjeta por fila de COLECCIONES, con la primera foto del primer collar disponible
 *     de esa colección (orden de la hoja). Sin collar con foto, la tarjeta lleva solo el nombre.
 *   - Destacados: los collares con destacado = true, en rejilla, con VALSA.tarjeta(). Sin destacados, la
 *     sección no sale.
 * Los bloques empiezan ocultos (hidden) y se muestran solo si quedaron con contenido.
 *
 * No lleva ningún texto escrito. Necesita datos.js, interfaz.js y tarjeta.js, en cualquier orden.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.portada) return;

  var PARALLAX_FACTOR = 0.18;  // desplazamiento de la foto por px de scroll (documento, 1.6)
  var PARALLAX_TOPE = 700;     // px de scroll a partir de los que la foto ya no baja más
  // Rejilla de destacados: 2 columnas hasta 1024px y 3 desde ahí (columna de 1152px con 16px entre columnas).
  var SIZES_DESTACADOS = '(min-width: 1024px) 374px, 50vw';

  // ------------------------------------------------------------------------------------------
  // Foto del hero
  // ------------------------------------------------------------------------------------------
  // La foto definitiva está en el HTML, con precarga: img/portada/hero-750.jpg por debajo de 640px e
  // img/portada/hero-2000.jpg desde 640px. Si la que toca no carga, se reemplaza por la foto de modelo
  // del primer collar destacado; en cuanto el archivo vuelva a estar, se usa ese sin tocar nada.
  var fotoHero = document.querySelector('[data-hero-foto]');
  var heroReemplazado = false;

  function reemplazarHero() {
    if (heroReemplazado || !fotoHero) return;
    heroReemplazado = true;
    var ui = VALSA.interfaz;
    if (!ui) return;
    ui.cargarDatos().then(function (r) {
      var destacado = r ? r.collares.filter(function (c) { return c.destacado; })[0] : null;
      var foto = destacado && VALSA.datos ? VALSA.datos.fotos(destacado).modelo : null;
      if (!foto) {
        // Sin destacado o sin foto de modelo: el hero queda en arcilla con el lockup.
        fotoHero.remove();
        return;
      }
      // Las <source> del <picture> (hero-750.jpg en móvil) mandan sobre el <img>: se quitan para que
      // el navegador tome el reemplazo.
      if (fotoHero.parentNode && fotoHero.parentNode.tagName === 'PICTURE') {
        Array.prototype.forEach.call(fotoHero.parentNode.querySelectorAll('source'), function (s) { s.remove(); });
      }
      fotoHero.setAttribute('data-provisional', destacado.sku);
      fotoHero.setAttribute('data-foto', '');
      if (foto.alternativaGrande) fotoHero.setAttribute('data-alternativa', foto.alternativaGrande);
      fotoHero.width = 1400;
      fotoHero.height = 1750;
      fotoHero.sizes = '100vw';
      fotoHero.srcset = foto.pequena + ' 700w, ' + foto.grande + ' 1400w';
      fotoHero.src = foto.grande;
    });
  }

  if (fotoHero) {
    // El error pudo pasar antes de que corriera este script: una imagen terminada sin ancho no cargó.
    if (fotoHero.complete && fotoHero.naturalWidth === 0) reemplazarHero();
    else fotoHero.addEventListener('error', reemplazarHero, { once: true });
  }

  // Parallax: escala fija de 1.12 (CSS) y desplazamiento hacia abajo de min(scroll, 700) × 0.18 px,
  // suavizado por la transición del CSS. Con movimiento reducido, nada.
  function parallax() {
    var caja = document.querySelector('.hero__foto');
    if (!caja || !window.matchMedia) return;
    var reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
    var pendiente = false;
    function mover() {
      pendiente = false;
      if (reducido.matches) {
        caja.style.removeProperty('--hero-desplazamiento');
        return;
      }
      var y = Math.min(Math.max(window.scrollY || 0, 0), PARALLAX_TOPE) * PARALLAX_FACTOR;
      caja.style.setProperty('--hero-desplazamiento', y.toFixed(1) + 'px');
    }
    window.addEventListener('scroll', function () {
      if (!pendiente) {
        pendiente = true;
        window.requestAnimationFrame(mover);
      }
    }, { passive: true });
    mover();
  }

  // ------------------------------------------------------------------------------------------
  // Textos
  // ------------------------------------------------------------------------------------------

  // Llena cada [data-texto]. Si la clave falta, quita el elemento y, si su contenedor quedó vacío, también.
  function llenarTextos(ui) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-texto]'), function (el) {
      var valor = ui.t(el.getAttribute('data-texto'));
      if (valor) {
        el.textContent = valor;
        return;
      }
      var padre = el.parentNode;
      el.remove();
      if (padre && padre.tagName !== 'SECTION' && !padre.children.length && !padre.textContent.trim()) padre.remove();
    });
  }

  function llenarHead(ui) {
    var titulo = ui.t('meta.titulo_home');
    if (titulo) document.title = titulo;
    var descripcion = ui.t('meta.descripcion_home');
    if (descripcion) {
      var meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = ui.crear('meta', { name: 'description' });
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', descripcion);
    }
  }

  // El h1 es el lockup; su nombre es el alt. Sin home.hero_alt el lockup se sigue viendo, pero deja de
  // ser el título (un h1 sin nombre no le sirve a nadie).
  function llenarHero(ui) {
    var titulo = document.querySelector('[data-hero-titulo]');
    var lockup = document.querySelector('[data-hero-lockup]');
    if (!titulo || !lockup) return;
    var alt = ui.t('home.hero_alt');
    if (alt) {
      lockup.alt = alt;
      return;
    }
    var caja = ui.crear('div', { class: titulo.className });
    caja.appendChild(lockup);
    titulo.replaceWith(caja);
  }

  // ------------------------------------------------------------------------------------------
  // Colecciones
  // ------------------------------------------------------------------------------------------

  function pintarColecciones(ui, r) {
    var lista = document.querySelector('[data-colecciones]');
    if (!lista) return;
    r.colecciones.forEach(function (coleccion) {
      if (!coleccion.nombre) return;
      // Primer collar de la colección (orden de la hoja; la lista ya trae solo los disponibles) que
      // tenga foto de producto.
      var foto = null;
      for (var i = 0; i < r.collares.length && !foto; i++) {
        if (r.collares[i].coleccion === coleccion.slug) foto = VALSA.datos.fotos(r.collares[i]).producto;
      }

      var partes = [];
      if (foto) {
        partes.push(ui.crear('div', { class: 'foto foto--cuadrada tarjeta-coleccion__foto' },
          ui.crear('img', {
            src: foto.pequena,
            width: 700,
            height: 875,
            alt: '',
            loading: 'lazy',
            decoding: 'async',
            'data-alternativa': foto.alternativaPequena,
            'data-foto': true
          })));
      }
      var cuerpo = [ui.crear('h3', { class: 'tarjeta-coleccion__nombre' }, coleccion.nombre)];
      // Sin foto, la tarjeta muestra solo el nombre (documento, 2.3).
      if (foto && coleccion.frase) cuerpo.push(ui.crear('p', { class: 'tarjeta-coleccion__frase' }, coleccion.frase));
      partes.push(ui.crear('div', { class: 'tarjeta-coleccion__cuerpo' }, cuerpo));

      var href = ui.url('tienda.html?coleccion=' + encodeURIComponent(coleccion.slug));
      lista.appendChild(ui.crear('li', null,
        ui.crear('a', { class: 'tarjeta-coleccion' + (foto ? '' : ' tarjeta-coleccion--sin-foto'), href: href }, partes)));
    });
  }

  // ------------------------------------------------------------------------------------------
  // Destacados
  // ------------------------------------------------------------------------------------------

  function pintarDestacados(r) {
    var rejilla = document.querySelector('[data-destacados]');
    if (!rejilla || typeof VALSA.tarjeta !== 'function') return;
    var html = r.collares
      .filter(function (c) { return c.destacado; })
      .map(function (c) { return VALSA.tarjeta(c, { nivel: 3, sizes: SIZES_DESTACADOS }); })
      .join('');
    rejilla.innerHTML = html;
  }

  // ------------------------------------------------------------------------------------------
  // Montaje
  // ------------------------------------------------------------------------------------------

  // Muestra un bloque solo si quedó con contenido.
  function mostrarBloques() {
    var tieneContenido = {
      historia: function (s) { return !!s.querySelector('[data-texto]'); },
      intro: function (s) { return !!s.querySelector('[data-texto]'); },
      colecciones: function (s) { return !!s.querySelector('[data-colecciones] > li'); },
      destacados: function (s) { return !!s.querySelector('[data-destacados] .tarjeta-producto'); }
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-bloque]'), function (seccion) {
      var prueba = tieneContenido[seccion.getAttribute('data-bloque')];
      if (prueba && prueba(seccion)) seccion.hidden = false;
      else seccion.remove();
    });
  }

  function montar() {
    parallax();
    var ui = VALSA.interfaz;
    if (!ui) return;
    ui.cargarDatos().then(function (r) {
      if (!r) {
        // Sin hoja ni respaldo: queda el hero con el lockup; los bloques de texto no se muestran.
        llenarHero(ui);
        llenarTextos(ui);
        mostrarBloques();
        return;
      }
      llenarHead(ui);
      llenarHero(ui);
      pintarColecciones(ui, r);
      pintarDestacados(r);
      llenarTextos(ui);
      mostrarBloques();
    });
  }

  VALSA.portada = { montar: montar };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
