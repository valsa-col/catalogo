/*
 * cabecera.js · cabecera del catálogo de VALSA y aviso flotante de WhatsApp.
 * Pinta dentro de <header data-cabecera></header> con los textos de la pestaña TEXTOS (vía
 * VALSA.interfaz.t) y las colecciones de COLECCIONES. No lleva ningún texto escrito.
 *
 * Necesita datos.js e interfaz.js en la página, en cualquier orden: espera al DOMContentLoaded y a la
 * carga de datos. Sin datos (ni hoja ni respaldo), la cabecera queda vacía.
 *
 * API: VALSA.cabecera.actualizarCarrito(n) cambia el contador sin recargar (la usa la sección 8).
 *      VALSA.cabecera.marcarActivos() recalcula el enlace activo del menú (la usa la tienda al filtrar).
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.cabecera) return;

  var RUTA_LOGO = 'assets/marca/valsa-wordmark-rosa-v11.svg'; // 5.15:1 sobre la cabecera arcilla
  var RUTA_BANDERA = 'assets/marca/iconos/icon-flag-co.svg';
  var UMBRAL_SCROLL = 40;  // px de scroll a partir de los que la cabecera pasa a "con scroll"
  var GRACIA_MS = 150;     // margen antes de cerrar el desplegable al sacar el mouse

  // Estado del contador del carrito. Se puede actualizar antes de que la cabecera esté pintada.
  var carrito = { piezas: null, enlace: null, contador: null };

  function piezasIniciales() {
    try {
      if (VALSA.carrito && typeof VALSA.carrito.contar === 'function') return Math.max(0, parseInt(VALSA.carrito.contar(), 10) || 0);
    } catch (e) { /* la sección 8 todavía no existe o falló: se cuenta 0 */ }
    return 0;
  }

  function pintarContador() {
    var ui = VALSA.interfaz;
    if (!carrito.enlace || !ui) return;
    var n = carrito.piezas === null ? piezasIniciales() : carrito.piezas;
    carrito.contador.textContent = String(n);
    carrito.contador.hidden = n <= 0;
    var etiqueta = n === 1 ? ui.t('header.carrito_uno') : ui.t('header.carrito', { count: n, n: n });
    carrito.enlace.setAttribute('aria-label', etiqueta);
    carrito.enlace.hidden = !etiqueta; // sin etiqueta, un botón de solo icono no se muestra
  }

  VALSA.cabecera = {
    actualizarCarrito: function (n) {
      carrito.piezas = Math.max(0, parseInt(n, 10) || 0);
      pintarContador();
    },
    marcarActivos: function () { marcarActivos(); }
  };

  // ------------------------------------------------------------------------------------------
  // Enlaces del menú: claves "nav.*" en el orden de la hoja, cada una con su pareja "_url".
  // ------------------------------------------------------------------------------------------
  function leerEnlaces(ui) {
    var enlaces = [];
    ui.claves().forEach(function (clave) {
      if (clave.indexOf('nav.') !== 0 || /_url$/.test(clave)) return;
      var etiqueta = ui.t(clave);
      var destino = etiqueta ? ui.url(ui.t(clave + '_url')) : '';
      if (etiqueta && destino) enlaces.push({ clave: clave, etiqueta: etiqueta, href: destino });
    });
    return enlaces;
  }

  // Colecciones del desplegable: nombre visible y coleccion.html?c=slug, la página de cada colección.
  function leerColecciones(ui, r) {
    return (r.colecciones || []).filter(function (c) { return c.nombre && c.slug; }).map(function (c) {
      return { etiqueta: c.nombre, href: ui.url('coleccion.html?c=' + encodeURIComponent(c.slug)) };
    });
  }

  // Enlaces pintados (escritorio y móvil), para poder recalcular cuál es el activo sin repintar.
  var vinculos = [];

  function enlace(ui, clase, item) {
    var a = ui.crear('a', { class: clase, href: item.href }, item.etiqueta);
    vinculos.push({ el: a, clave: item.clave || null, href: item.href });
    return a;
  }

  // Ruta de un enlace o de la página, con "/" e "/index.html" como la misma.
  // Ruta sin "index.html" ni ".html": Cloudflare Pages sirve /tienda.html como /tienda.
  function ruta(href) {
    try { return new URL(href, window.location.href).pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, ''); }
    catch (e) { return null; }
  }

  // Marca con aria-current el enlace activo, según la página y el estado de los filtros:
  // - menú principal: el enlace cuya página es esta; si dos apuntan a la misma (Tienda y Colecciones van
  //   a tienda.html), con una colección filtrada en la URL es Colecciones y si no, el otro;
  // - colecciones del desplegable: la de la misma página y la misma colección (?c=), aunque haya filtros;
  //   en la página de una colección, Colecciones queda activo en el menú principal.
  // La tienda la vuelve a llamar cada vez que cambia los filtros.
  function marcarActivos() {
    var ui = VALSA.interfaz;
    if (!ui) return;
    var aqui = ruta(window.location.href);
    var hayColeccion = !!new URLSearchParams(window.location.search).get('coleccion');
    var principales = vinculos.filter(function (v) { return v.clave && v.href.charAt(0) !== '#' && ruta(v.href) === aqui; });
    var claves = {};
    principales.forEach(function (v) { claves[v.clave] = true; });
    var elegida = null;
    if (Object.keys(claves).length === 1) elegida = principales[0].clave;
    else if (Object.keys(claves).length > 1) {
      elegida = hayColeccion && claves['nav.colecciones']
        ? 'nav.colecciones'
        : principales.filter(function (v) { return v.clave !== 'nav.colecciones'; })[0].clave;
    }
    // Hijos del desplegable (coleccion.html?c=slug): activo el de la misma página y la misma colección,
    // aunque la URL lleve además filtros. En la página de una colección, el activo del menú es Colecciones.
    var cActual = new URLSearchParams(window.location.search).get('c');
    function esColeccionActual(href) {
      try {
        var u = new URL(href, window.location.href);
        var c = u.searchParams.get('c');
        return c !== null ? ruta(href) === aqui && c === cActual : ui.esPaginaActual(href);
      } catch (e) { return false; }
    }
    var hayHijoActivo = vinculos.some(function (v) { return !v.clave && esColeccionActual(v.href); });
    if (!elegida && hayHijoActivo) elegida = 'nav.colecciones';
    vinculos.forEach(function (v) {
      var activo = v.clave ? v.clave === elegida : esColeccionActual(v.href);
      if (activo) v.el.setAttribute('aria-current', 'page');
      else v.el.removeAttribute('aria-current');
    });
  }

  // ------------------------------------------------------------------------------------------
  // Desplegable de escritorio: hover (solo con puntero fino), clic y teclado.
  // ------------------------------------------------------------------------------------------
  function prepararDesplegable(item, boton, panel) {
    var modo = null; // "hover" o "clic": cómo se abrió
    var reloj = null;
    var conHover = window.matchMedia('(hover: hover) and (pointer: fine)');

    function abrir(como) {
      clearTimeout(reloj);
      modo = como;
      panel.hidden = false;
      boton.setAttribute('aria-expanded', 'true');
    }
    function cerrar(devolverFoco) {
      clearTimeout(reloj);
      if (panel.hidden) return;
      modo = null;
      panel.hidden = true;
      boton.setAttribute('aria-expanded', 'false');
      if (devolverFoco) boton.focus();
    }

    item.addEventListener('mouseenter', function () {
      if (!conHover.matches) return;
      clearTimeout(reloj);
      if (panel.hidden) abrir('hover');
    });
    item.addEventListener('mouseleave', function () {
      if (!conHover.matches || modo !== 'hover') return;
      reloj = setTimeout(function () { cerrar(false); }, GRACIA_MS);
    });
    boton.addEventListener('click', function () {
      if (panel.hidden) abrir('clic');
      else if (modo === 'hover') modo = 'clic'; // abierto por hover: el clic lo deja fijo
      else cerrar(false);
    });
    boton.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowDown') return;
      ev.preventDefault();
      abrir('clic');
      var primero = panel.querySelector('a');
      if (primero) primero.focus();
    });
    item.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !panel.hidden) {
        ev.stopPropagation();
        cerrar(true);
      }
    });
    item.addEventListener('focusout', function (ev) {
      if (!item.contains(ev.relatedTarget)) cerrar(false);
    });
    document.addEventListener('click', function (ev) {
      if (!item.contains(ev.target)) cerrar(false);
    });
  }

  function menuEscritorio(ui, enlaces, colecciones) {
    if (!enlaces.length) return null;
    var lista = ui.crear('ul', { class: 'cabecera__lista' });
    enlaces.forEach(function (e) {
      var item = ui.crear('li', { class: 'cabecera__item' }, enlace(ui, 'cabecera__enlace', e));
      if (e.clave === 'nav.colecciones' && colecciones.length) {
        var panel = ui.crear('ul', { class: 'cabecera__desplegable superficie-clara', id: 'cabecera-colecciones', hidden: true },
          colecciones.map(function (c) { return ui.crear('li', null, enlace(ui, 'cabecera__subenlace', c)); }));
        var boton = ui.crear('button', {
          type: 'button',
          class: 'cabecera__desplegar',
          'aria-expanded': 'false',
          'aria-controls': 'cabecera-colecciones',
          'aria-label': e.etiqueta
        }, ui.icono('abajo'));
        item.appendChild(boton);
        item.appendChild(panel);
        prepararDesplegable(item, boton, panel);
      }
      lista.appendChild(item);
    });
    return ui.crear('nav', { class: 'cabecera__nav', 'aria-label': ui.t('header.nav') || null }, lista);
  }

  // ------------------------------------------------------------------------------------------
  // Menú móvil: panel bajo la cabecera con los mismos enlaces y las colecciones en acordeón.
  // ------------------------------------------------------------------------------------------
  function menuMovil(ui, enlaces, colecciones) {
    var lista = ui.crear('ul', { class: 'cabecera__movil-lista' });
    enlaces.forEach(function (e) {
      var fila = ui.crear('div', { class: 'cabecera__movil-fila' }, enlace(ui, 'cabecera__movil-enlace', e));
      var item = ui.crear('li', null, fila);
      if (e.clave === 'nav.colecciones' && colecciones.length) {
        var sub = ui.crear('ul', { class: 'cabecera__movil-sublista', id: 'cabecera-colecciones-movil', hidden: true },
          colecciones.map(function (c) { return ui.crear('li', null, enlace(ui, 'cabecera__movil-subenlace', c)); }));
        var boton = ui.crear('button', {
          type: 'button',
          class: 'boton-icono cabecera__acordeon',
          'aria-expanded': 'false',
          'aria-controls': 'cabecera-colecciones-movil',
          'aria-label': e.etiqueta
        }, ui.icono('abajo'));
        boton.addEventListener('click', function () {
          var abrir = sub.hidden;
          sub.hidden = !abrir;
          boton.setAttribute('aria-expanded', String(abrir));
        });
        fila.appendChild(boton);
        item.appendChild(sub);
      }
      lista.appendChild(item);
    });
    return ui.crear('nav', { class: 'cabecera__nav-movil', 'aria-label': ui.t('header.nav') || null }, lista);
  }

  function prepararMenuMovil(ui, cabecera, boton, panel) {
    var inertes = [];

    function abierto() { return !panel.hidden; }

    // El panel empieza justo debajo de la cabecera, esté donde esté en la pantalla.
    function colocar() {
      document.documentElement.style.setProperty('--cabecera-alto', Math.max(0, cabecera.getBoundingClientRect().bottom) + 'px');
    }
    window.addEventListener('resize', function () { if (abierto()) colocar(); });

    function abrir() {
      colocar();
      panel.hidden = false;
      boton.setAttribute('aria-expanded', 'true');
      cabecera.classList.add('cabecera--menu-abierto');
      ui.bloquearScroll(true);
      // El resto de la página queda inerte mientras el panel tapa la pantalla.
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === cabecera || el.tagName === 'SCRIPT' || el.inert) return;
        el.inert = true;
        inertes.push(el);
      });
      var primero = panel.querySelector('a, button');
      if (primero) primero.focus();
    }

    function cerrar(devolverFoco) {
      if (!abierto()) return;
      panel.hidden = true;
      boton.setAttribute('aria-expanded', 'false');
      cabecera.classList.remove('cabecera--menu-abierto');
      ui.bloquearScroll(false);
      inertes.forEach(function (el) { el.inert = false; });
      inertes = [];
      if (devolverFoco) boton.focus();
    }

    boton.addEventListener('click', function () { if (abierto()) cerrar(true); else abrir(); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && abierto()) cerrar(true);
    });
    // Un enlace del panel (por ejemplo "#contacto") cierra el menú.
    panel.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) cerrar(false);
    });
    // Al pasar a escritorio el panel no tiene sentido: se cierra.
    var escritorio = window.matchMedia('(min-width: 640px)');
    var alCambiar = function (e) { if (e.matches) cerrar(false); };
    if (escritorio.addEventListener) escritorio.addEventListener('change', alCambiar);
    else escritorio.addListener(alCambiar);
  }

  // ------------------------------------------------------------------------------------------
  // Cabecera
  // ------------------------------------------------------------------------------------------
  function pintarCabecera(ui, r, hueco) {
    var enlaces = leerEnlaces(ui);
    var colecciones = leerColecciones(ui, r);

    // Marca: enlace al inicio con el wordmark.
    var inicio = enlaces.filter(function (e) { return e.clave === 'nav.inicio'; })[0];
    var nombreMarca = ui.t('marca.nombre');
    var etiquetaInicio = ui.t('header.inicio', { brand: nombreMarca, marca: nombreMarca });
    var logo = ui.crear('img', {
      class: 'cabecera__logo',
      src: ui.archivo(RUTA_LOGO),
      width: 380,
      height: 94,
      alt: etiquetaInicio ? '' : ui.t('home.hero_alt') // sin etiqueta para el enlace, el nombre lo da la imagen
    });
    var marca = ui.crear('a', {
      class: 'cabecera__marca',
      href: inicio ? inicio.href : ui.RAIZ,
      'aria-label': etiquetaInicio || null
    }, logo);

    // Acciones: moneda, carrito y botón del menú móvil.
    var acciones = ui.crear('div', { class: 'cabecera__acciones' });
    var moneda = ui.t('header.moneda');
    if (moneda) {
      acciones.appendChild(ui.crear('span', { class: 'cabecera__moneda', title: ui.t('header.moneda_titulo') || null }, [
        ui.crear('img', { class: 'cabecera__bandera', src: ui.archivo(RUTA_BANDERA), width: 20, height: 14, alt: '' }),
        ui.crear('span', { class: 'cabecera__moneda-texto' }, moneda)
      ]));
    }

    carrito.contador = ui.crear('span', { class: 'cabecera__contador', 'aria-hidden': 'true', hidden: true });
    carrito.enlace = ui.crear('a', { class: 'boton-icono cabecera__carrito', href: ui.url('carrito.html') }, [ui.icono('bolsa'), carrito.contador]);
    // Con el carrito de la sección 8 se abre el panel; sin él, el enlace lleva a carrito.html.
    carrito.enlace.addEventListener('click', function (ev) {
      if (VALSA.carrito && typeof VALSA.carrito.abrir === 'function') {
        ev.preventDefault();
        VALSA.carrito.abrir();
      }
    });
    acciones.appendChild(carrito.enlace);

    var etiquetaMenu = ui.t('header.menu');
    var botonMenu = null;
    var panel = null;
    if (enlaces.length && etiquetaMenu) {
      botonMenu = ui.crear('button', {
        type: 'button',
        class: 'boton-icono cabecera__menu-boton',
        'aria-expanded': 'false',
        'aria-controls': 'cabecera-panel',
        'aria-label': etiquetaMenu
      }, [ui.icono('menu', 'cabecera__icono-abrir'), ui.icono('cerrar', 'cabecera__icono-cerrar')]);
      acciones.appendChild(botonMenu);
      panel = ui.crear('div', { class: 'cabecera__panel', id: 'cabecera-panel', hidden: true }, menuMovil(ui, enlaces, colecciones));
    }

    hueco.textContent = '';
    hueco.classList.add('cabecera');
    hueco.appendChild(ui.crear('div', { class: 'cabecera__fila ancho-pagina' }, [marca, menuEscritorio(ui, enlaces, colecciones), acciones]));
    if (panel) {
      hueco.appendChild(panel);
      prepararMenuMovil(ui, hueco, botonMenu, panel);
    }
    pintarContador();
    marcarActivos();

    // Estado "con scroll".
    var revisar = function () { hueco.classList.toggle('cabecera--scroll', window.scrollY > UMBRAL_SCROLL); };
    window.addEventListener('scroll', revisar, { passive: true });
    revisar();
  }

  // ------------------------------------------------------------------------------------------
  // Aviso flotante de WhatsApp: aparece al pasar la portada ([data-portada]) y se esconde al llegar
  // al pie ([data-pie]). En una página sin portada se ve desde el principio.
  // ------------------------------------------------------------------------------------------
  function pintarWhatsapp(ui) {
    var numero = ui.numeroWhatsapp();
    var etiqueta = ui.t('whatsapp.boton');
    if (!numero || !etiqueta || document.querySelector('.aviso-whatsapp[data-flotante]')) return;

    var boton = ui.crear('a', {
      class: 'aviso-whatsapp aviso-whatsapp--oculto',
      href: 'https://wa.me/' + numero,
      target: '_blank',
      rel: 'noopener',
      'aria-label': etiqueta,
      'data-flotante': true
    }, ui.icono('whatsapp'));
    document.body.appendChild(boton);

    var portada = document.querySelector('[data-portada]');
    var pie = document.querySelector('[data-pie]');
    var pasoPortada = !portada;
    var enPie = false;
    function actualizar() {
      boton.classList.toggle('aviso-whatsapp--oculto', !pasoPortada || enPie);
    }
    if ('IntersectionObserver' in window) {
      if (portada) {
        new IntersectionObserver(function (e) {
          pasoPortada = !e[0].isIntersecting && e[0].boundingClientRect.top < 0;
          actualizar();
        }).observe(portada);
      }
      if (pie) {
        new IntersectionObserver(function (e) {
          enPie = e[0].isIntersecting;
          actualizar();
        }).observe(pie);
      }
    } else {
      pasoPortada = true;
    }
    actualizar();
  }

  // ------------------------------------------------------------------------------------------
  // Montaje
  // ------------------------------------------------------------------------------------------
  function montar() {
    var ui = VALSA.interfaz;
    var hueco = document.querySelector('[data-cabecera]');
    if (!ui) return; // sin interfaz.js no hay de dónde sacar textos: no se pinta nada
    ui.cargarDatos().then(function (r) {
      if (!r) return; // sin datos ni respaldo: la cabecera queda vacía
      if (hueco) pintarCabecera(ui, r, hueco);
      pintarWhatsapp(ui);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
