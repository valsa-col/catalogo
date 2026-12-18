/*
 * pie.js · pie del catálogo de VALSA.
 * Pinta dentro de cada <footer data-pie></footer> con los textos de la pestaña TEXTOS (vía
 * VALSA.interfaz.t). No lleva ningún texto escrito.
 *
 * El pie se arma por bloques. Cada bloque es { id, orden, crear(ui, datos) -> Node | null } y la rejilla
 * los pinta de menor a mayor orden. Para agregar uno:
 *   VALSA.pie.agregarBloque({ id: 'otro', orden: 50, crear: function (ui, datos) { ... } });
 * Si el pie ya está pintado, se vuelve a pintar solo. Son cuatro, en el orden del tema:
 *   marca 10   lockup, pie.marca_texto, WhatsApp e Instagram
 *   ayuda 20   pie.ayuda_titulo y los enlaces pie.ayuda_1 a pie.ayuda_4 (cada uno con su _url)
 *   legal 30   pie.legal_titulo y los enlaces pie.legal_1 a pie.legal_3 (cada uno con su _url)
 *   tienda 40  pie.tienda_titulo, pie.tienda_texto (precios) y pie.envio_nota
 * Un enlace sin etiqueta o sin URL no se pinta. Un enlace a otro sitio (hoy solo la SIC) abre en
 * pestaña nueva con rel="noopener"; los del sitio abren en la misma, y el de la página actual lleva
 * aria-current="page".
 *
 * Hueco del sitio: <footer data-pie class="superficie-oscura"></footer>. Con esa clase el pie va en
 * arcilla, con el lockup y los textos en rosa (5.15:1) y la barra inferior en crema. Empieza directo,
 * sin franja encima.
 * El primer pie de la página lleva id="contacto": los enlaces viejos a "#contacto" siguen cayendo ahí.
 *
 * Necesita datos.js e interfaz.js en la página, en cualquier orden. Sin datos, el pie queda vacío.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.pie) return;

  var RUTA_LOCKUP = 'assets/marca/valsa-lockup-horizontal-rosa-v11.svg'; // 5.15:1 sobre arcilla

  var bloques = [];
  var contexto = null; // { ui, datos } cuando ya hay datos para pintar

  function agregarBloque(bloque) {
    if (!bloque || !bloque.id || typeof bloque.crear !== 'function') return;
    bloques = bloques.filter(function (b) { return b.id !== bloque.id; });
    bloques.push(bloque);
    if (contexto) pintarTodos();
  }

  // ------------------------------------------------------------------------------------------
  // Bloques de esta sección
  // ------------------------------------------------------------------------------------------

  // Marca: lockup, frase y enlaces de WhatsApp e Instagram.
  function bloqueMarca(ui) {
    var nombre = ui.t('marca.nombre');
    var piezas = [
      ui.crear('img', {
        class: 'pie__logo',
        src: ui.archivo(RUTA_LOCKUP),
        width: 689,
        height: 185,
        alt: nombre || ui.t('home.hero_alt')
      })
    ];
    var frase = ui.t('pie.marca_texto');
    if (frase) piezas.push(ui.crear('p', { class: 'pie__frase' }, frase));

    var redes = [];
    var numero = ui.numeroWhatsapp();
    var visible = numero ? ui.t('whatsapp.numero_visible') : '';
    if (numero && visible) {
      redes.push(ui.crear('a', { class: 'pie__red', href: 'https://wa.me/' + numero, target: '_blank', rel: 'noopener' }, [
        ui.crear('span', { class: 'pie__red-icono' }, ui.icono('whatsapp')),
        ui.crear('span', { class: 'pie__red-texto' }, visible)
      ]));
    }
    // Instagram solo si la hoja trae la URL; su etiqueta accesible sale de pie.instagram.
    var instagram = ui.url(ui.t('pie.instagram_url', null, { opcional: true }));
    var etiquetaInstagram = instagram ? ui.t('pie.instagram') : '';
    if (instagram && etiquetaInstagram) {
      redes.push(ui.crear('a', { class: 'pie__red', href: instagram, target: '_blank', rel: 'noopener', 'aria-label': etiquetaInstagram },
        ui.crear('span', { class: 'pie__red-icono' }, ui.icono('instagram'))));
    }
    if (redes.length) {
      piezas.push(ui.crear('ul', { class: 'pie__redes' }, redes.map(function (a) { return ui.crear('li', null, a); })));
    }
    return ui.crear('div', { class: 'pie__bloque pie__bloque--marca' }, piezas);
  }

  // Tienda: título, texto y, debajo, la nota de envío. El texto trae HTML de la hoja y se inserta tal
  // cual; la nota es texto plano.
  function bloqueTienda(ui) {
    var titulo = ui.t('pie.tienda_titulo');
    var html = ui.t('pie.tienda_texto');
    var envio = ui.t('pie.envio_nota');
    if (!titulo && !html && !envio) return null;
    var bloque = ui.crear('div', { class: 'pie__bloque pie__bloque--tienda' });
    if (titulo) bloque.appendChild(ui.crear('h2', { class: 'tagline pie__titulo' }, titulo));
    if (html || envio) {
      var texto = ui.crear('div', { class: 'pie__texto' });
      if (html) texto.innerHTML = html;
      if (envio) texto.appendChild(ui.crear('p', { class: 'pie__envio' }, envio));
      bloque.appendChild(texto);
    }
    return bloque;
  }

  // ¿La URL (ya resuelta con ui.url) es de otro sitio? Las anclas y las rutas del sitio no lo son.
  function esExterna(href) {
    if (!href || href.charAt(0) === '#') return false;
    try {
      var u = new URL(href, window.location.href);
      return /^https?:$/.test(u.protocol) && u.origin !== window.location.origin;
    } catch (e) {
      return false;
    }
  }

  // Columna de enlaces (Ayuda y Legal): título <prefijo>_titulo y los enlaces <prefijo>_1 ... _<cuantos>,
  // cada uno con su pareja _url. Sin título ni enlaces, el bloque no sale.
  function bloqueEnlaces(ui, id, prefijo, cuantos) {
    var titulo = ui.t(prefijo + '_titulo');
    var items = [];
    for (var i = 1; i <= cuantos; i++) {
      var etiqueta = ui.t(prefijo + '_' + i);
      var href = ui.url(ui.t(prefijo + '_' + i + '_url'));
      if (!etiqueta || !href) continue;
      var externa = esExterna(href);
      items.push(ui.crear('li', null, ui.crear('a', {
        href: href,
        target: externa ? '_blank' : null,
        rel: externa ? 'noopener' : null,
        'aria-current': !externa && ui.esPaginaActual(href) ? 'page' : null
      }, etiqueta)));
    }
    if (!titulo && !items.length) return null;
    var bloque = ui.crear('div', { class: 'pie__bloque pie__bloque--' + id });
    if (titulo) bloque.appendChild(ui.crear('h2', { class: 'tagline pie__titulo' }, titulo));
    if (items.length) bloque.appendChild(ui.crear('ul', { class: 'pie__enlaces' }, items));
    return bloque;
  }

  agregarBloque({ id: 'marca', orden: 10, crear: bloqueMarca });
  agregarBloque({ id: 'ayuda', orden: 20, crear: function (ui) { return bloqueEnlaces(ui, 'ayuda', 'pie.ayuda', 4); } });
  agregarBloque({ id: 'legal', orden: 30, crear: function (ui) { return bloqueEnlaces(ui, 'legal', 'pie.legal', 3); } });
  agregarBloque({ id: 'tienda', orden: 40, crear: bloqueTienda });

  // ------------------------------------------------------------------------------------------
  // Pie completo
  // ------------------------------------------------------------------------------------------
  function pintarPie(hueco) {
    var ui = contexto.ui;
    var datos = contexto.datos;
    hueco.textContent = '';
    hueco.classList.add('pie');
    // El primer pie de la página conserva id="contacto": el menú ya no lo enlaza, pero los enlaces
    // viejos a "#contacto" siguen cayendo aquí.
    if (!hueco.id && !document.getElementById('contacto')) hueco.id = 'contacto';

    var rejilla = ui.crear('div', { class: 'pie__rejilla ancho-pagina' });
    bloques.slice().sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); }).forEach(function (b) {
      var nodo = null;
      try { nodo = b.crear(ui, datos); } catch (e) { if (window.console) console.warn('[VALSA pie] bloque "' + b.id + '": ' + e.message); }
      if (nodo) rejilla.appendChild(nodo);
    });
    if (rejilla.children.length) hueco.appendChild(rejilla);

    // Barra inferior: una sola línea, "© año VALSA · Colombia".
    var anio = String(new Date().getFullYear());
    var derechos = ui.t('pie.anio', { 'año': anio, anio: anio });
    if (derechos) hueco.appendChild(ui.crear('div', { class: 'pie__barra' }, ui.crear('p', null, derechos)));
  }

  function pintarTodos() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pie]'), pintarPie);
  }

  VALSA.pie = {
    agregarBloque: agregarBloque,
    bloques: function () { return bloques.slice(); },
    pintar: function () { if (contexto) pintarTodos(); }
  };

  function montar() {
    var ui = VALSA.interfaz;
    if (!ui) return;
    ui.cargarDatos().then(function (r) {
      if (!r) return; // sin datos ni respaldo: el pie queda vacío
      contexto = { ui: ui, datos: r };
      pintarTodos();
      // Un enlace viejo a "#contacto": el id llega con el pie, después de que el navegador intentó el
      // salto. Se repite cuando la página terminó de pintar su contenido (el cuadro siguiente).
      if (window.location.hash === '#contacto') {
        window.requestAnimationFrame(function () {
          var destino = document.getElementById('contacto');
          if (destino) destino.scrollIntoView();
        });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
