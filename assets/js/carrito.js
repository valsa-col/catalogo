/*
 * carrito.js · el carrito del catálogo de VALSA (documento, 2.6 y 3.7).
 *
 * Estado: una lista de { sku, cantidad } en localStorage (CLAVE). No se guardan nombres ni precios: todo
 * se lee de la hoja cada vez, y un SKU que ya no está en la lista de collares se descarta al cargar. Un
 * JSON roto o una clave que no existe dejan el carrito vacío, sin errores.
 *
 * API (window.VALSA.carrito), la que ya llaman cabecera.js, tarjeta.js y producto.js:
 *   agregar(sku)  -> "agregado" | "ya" | "error" (o una promesa con eso si los datos todavía no cargaron)
 *   quitar(sku), vaciar()
 *   contar()      -> número de piezas
 *   piezas()      -> [{ collar, cantidad }] ya resuelta contra los datos
 *   total()       -> suma de precios
 *   abrir(), cerrar()
 * Cada cambio pasa por cambio(): guarda (el único lugar que escribe en localStorage), repinta el panel y
 * la página del carrito, y actualiza el contador de la cabecera (VALSA.cabecera.actualizarCarrito).
 *
 * Panel: un <dialog class="panel-lateral panel-lateral--carrito">, construido la primera vez que hace
 * falta y agregado al final del <body>. Se abre al agregar una pieza y desde la bolsa de la cabecera.
 * En carrito.html (<main data-carrito-pagina>) el mismo carrito se pinta a página completa y la bolsa
 * lleva a él en vez de abrir el panel.
 *
 * El pedido se cierra por WhatsApp (whatsapp.numero, wa.me): no hay pago en el sitio.
 *
 * Va después de interfaz.js y antes de tarjeta.js, para que la tarjeta y la ficha encuentren
 * VALSA.carrito.agregar al pintar. No lleva ningún texto escrito.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.carrito) return;

  var CLAVE = 'valsa.carrito.v1';
  // Piezas únicas: una por referencia. Con piezas repetibles, subir este tope y agregar un selector de cantidad en cada línea.
  var CANTIDAD_MAXIMA = 1;
  var AGREGADO_MS = 1500;   // tiempo que el botón pulsado dice carrito.agregado
  var CIERRE_MS = 400;      // respaldo del cierre animado, por si la animación no corre

  var lineas = leer();      // [{ sku, cantidad }]
  var resultado = null;     // los datos, cuando lleguen
  var panel = null;         // { dialogo, subtitulo, cuerpo, pie, aviso }
  var pagina = null;        // { main, subtitulo, cuerpo, pie, titulo } en carrito.html
  var avisoPagina = null;   // región viva fuera del panel
  var opener = null;        // quien abrió el panel, para devolverle el foco
  var ultimoBoton = null;   // el último botón [data-agregar] pulsado

  // ------------------------------------------------------------------------------------------
  // Estado
  // ------------------------------------------------------------------------------------------

  // Lee y limpia lo guardado: SKU en mayúsculas, sin repetidos, cantidad entre 1 y CANTIDAD_MAXIMA.
  function leer() {
    var crudo = null;
    try { crudo = JSON.parse(window.localStorage.getItem(CLAVE) || '[]'); } catch (e) { return []; }
    if (!Array.isArray(crudo)) return [];
    var vistos = {};
    var lista = [];
    crudo.forEach(function (l) {
      var sku = l && typeof l.sku === 'string' ? l.sku.trim().toUpperCase() : '';
      if (!sku || vistos[sku]) return;
      vistos[sku] = true;
      var cantidad = parseInt(l.cantidad, 10);
      if (!(cantidad >= 1)) cantidad = 1;
      lista.push({ sku: sku, cantidad: Math.min(cantidad, CANTIDAD_MAXIMA) });
    });
    return lista;
  }

  // El único lugar que escribe en localStorage.
  function guardar() {
    try { window.localStorage.setItem(CLAVE, JSON.stringify(lineas)); } catch (e) { /* sin almacenamiento: el carrito vive hasta recargar */ }
  }

  function collarDe(sku) {
    if (!resultado) return null;
    for (var i = 0; i < resultado.collares.length; i++) {
      if (resultado.collares[i].sku === sku) return resultado.collares[i];
    }
    return null;
  }

  // Con los datos cargados, deja solo los SKU que siguen en la lista de collares.
  function depurar() {
    if (!resultado) return false;
    var antes = lineas.length;
    lineas = lineas.filter(function (l) { return !!collarDe(l.sku); });
    return lineas.length !== antes;
  }

  function contar() {
    return lineas.reduce(function (s, l) { return s + l.cantidad; }, 0);
  }

  function piezas() {
    return lineas
      .map(function (l) { return { collar: collarDe(l.sku), cantidad: l.cantidad }; })
      .filter(function (p) { return !!p.collar; });
  }

  function total() {
    return piezas().reduce(function (s, p) { return s + p.collar.precio_cop * p.cantidad; }, 0);
  }

  function cambio() {
    guardar();
    repintar();
    if (VALSA.cabecera && typeof VALSA.cabecera.actualizarCarrito === 'function') VALSA.cabecera.actualizarCarrito(contar());
  }

  // ------------------------------------------------------------------------------------------
  // Avisos (región viva oculta a la vista)
  // ------------------------------------------------------------------------------------------

  // Con el panel abierto, el resto de la página queda inerte: el aviso va en la región del panel.
  function anunciar(texto) {
    if (!texto) return;
    var region = panel && panel.dialogo.open ? panel.aviso : avisoPagina;
    if (!region) return;
    region.textContent = '';
    window.setTimeout(function () { region.textContent = texto; }, 60); // vaciar y volver a escribir: se anuncia aunque se repita
  }

  // ------------------------------------------------------------------------------------------
  // Acciones
  // ------------------------------------------------------------------------------------------

  function t(clave, reemplazos) {
    return VALSA.interfaz ? VALSA.interfaz.t(clave, reemplazos) : '';
  }

  // El botón pulsado dice carrito.agregado durante AGREGADO_MS y vuelve a su texto.
  function confirmarEnBoton(boton) {
    var texto = t('carrito.agregado');
    if (!boton || !texto || boton.hasAttribute('data-agregado')) return;
    var nodo = null;
    for (var i = boton.childNodes.length - 1; i >= 0 && !nodo; i--) {
      if (boton.childNodes[i].nodeType === 3 && boton.childNodes[i].nodeValue.trim()) nodo = boton.childNodes[i];
    }
    if (!nodo) return;
    var original = nodo.nodeValue;
    nodo.nodeValue = texto;
    boton.setAttribute('data-agregado', '');
    window.setTimeout(function () {
      nodo.nodeValue = original;
      boton.removeAttribute('data-agregado');
    }, AGREGADO_MS);
  }

  function estadoFicha(ok) {
    if (VALSA.ficha && typeof VALSA.ficha.estadoCarrito === 'function') VALSA.ficha.estadoCarrito(ok);
  }

  function agregar(sku) {
    sku = String(sku || '').trim().toUpperCase();
    if (!resultado) {
      // Los botones salen con los datos ya cargados; por si acaso, se espera a ellos.
      return VALSA.interfaz.cargarDatos().then(function () { return resultado ? agregar(sku) : 'error'; });
    }
    var boton = ultimoBoton && ultimoBoton.getAttribute('data-agregar') === sku ? ultimoBoton : null;
    ultimoBoton = null;
    var collar = collarDe(sku);
    if (!collar) {
      estadoFicha(false);
      return 'error';
    }
    var linea = lineas.filter(function (l) { return l.sku === sku; })[0];
    if (linea && linea.cantidad >= CANTIDAD_MAXIMA) {
      // Ya está: no se agrega, no se abre el panel y el botón no cambia.
      anunciar(t('ficha.ya_en_carrito', { title: collar.nombre }));
      estadoFicha(true);
      return 'ya';
    }
    if (linea) linea.cantidad += 1;
    else lineas.push({ sku: sku, cantidad: 1 });
    cambio();
    confirmarEnBoton(boton);
    estadoFicha(true);
    abrir();
    anunciar(t('carrito.agregado_aviso', { title: collar.nombre }));
    return 'agregado';
  }

  function quitar(sku) {
    sku = String(sku || '').trim().toUpperCase();
    var collar = collarDe(sku);
    var antes = lineas.length;
    lineas = lineas.filter(function (l) { return l.sku !== sku; });
    if (lineas.length === antes) return;
    cambio();
    if (collar) anunciar(t('carrito.quitar_aviso', { title: collar.nombre }));
  }

  function vaciar() {
    if (!lineas.length) return;
    lineas = [];
    cambio();
    anunciar(t('carrito.vacio_subtitulo'));
  }

  // ------------------------------------------------------------------------------------------
  // WhatsApp
  // ------------------------------------------------------------------------------------------

  // El saludo, una línea por pieza ("1 × Nombre · $precio", más la marca de bajo pedido) con el enlace
  // absoluto a su ficha debajo, y al final el total. Nada más: ni SKU a la vista (va solo dentro del
  // enlace, en ?sku=), ni envío ni pago, que se hablan en la conversación.
  function mensajeWhatsapp(lista) {
    var ui = VALSA.interfaz;
    var precio = VALSA.datos.precio;
    var partes = [];
    var saludo = t(contar() === 1 ? 'whatsapp.plantilla_uno' : 'whatsapp.plantilla');
    if (saludo) partes.push(saludo, '');
    lista.forEach(function (p) {
      var linea = p.cantidad + ' × ' + p.collar.nombre + ' · ' + precio(p.collar.precio_cop);
      if (p.collar.insignia === 'bajo_pedido') {
        var marca = t('whatsapp.marca_bajo_pedido');
        if (marca) linea += ' ' + marca;
      }
      partes.push(linea, ui.url('producto.html?sku=' + encodeURIComponent(p.collar.sku)));
    });
    var lineaTotal = t('whatsapp.total', { total: precio(total()) });
    if (lineaTotal) partes.push('', lineaTotal);
    return partes.join('\n');
  }

  function enlaceWhatsapp(lista) {
    var numero = VALSA.interfaz.numeroWhatsapp();
    if (!numero) return '';
    return 'https://wa.me/' + numero + '?text=' + encodeURIComponent(mensajeWhatsapp(lista));
  }

  // ------------------------------------------------------------------------------------------
  // Pintado (el panel y carrito.html usan las mismas piezas)
  // ------------------------------------------------------------------------------------------

  function subtitulo() {
    var n = contar();
    if (!n) return t('carrito.vacio_subtitulo');
    return n === 1 ? t('carrito.subtitulo_uno') : t('carrito.subtitulo_varios', { count: n });
  }

  function pintarVacio(cuerpo) {
    var ui = VALSA.interfaz;
    var partes = [ui.icono('bolsa', 'estado-vacio__icono')];
    var texto = t('carrito.vacio_texto');
    var ver = t('coleccion.volver_tienda'); // "Ver todos los collares": el carrito vacío no tiene una colección de por medio
    if (texto) partes.push(ui.crear('p', { class: 'carrito__vacio-texto' }, texto));
    if (ver) partes.push(ui.crear('a', { class: 'boton boton--contorno', href: ui.url('tienda.html'), 'data-carrito-ver': true }, ver));
    cuerpo.appendChild(ui.crear('div', { class: 'estado-vacio carrito__vacio' }, partes));
  }

  function pintarLinea(p) {
    var ui = VALSA.interfaz;
    var c = p.collar;
    var foto = VALSA.datos.fotos(c).producto;
    var miniatura = ui.crear('div', { class: 'foto carrito__miniatura' + (foto ? '' : ' foto--vacia') }, foto ? ui.crear('img', {
      src: foto.pequena,
      width: 700,
      height: 875,
      alt: '',
      loading: 'lazy',
      decoding: 'async',
      'data-alternativa': foto.alternativaPequena,
      'data-foto': true
    }) : null);

    var fila = [];
    var unidad = t('carrito.unidad');
    fila.push(ui.crear('span', { class: 'carrito__unidad' }, unidad));
    var etiquetaQuitar = t('carrito.quitar', { title: c.nombre });
    if (etiquetaQuitar) {
      fila.push(ui.crear('button', {
        type: 'button',
        class: 'boton-icono carrito__quitar',
        'aria-label': etiquetaQuitar,
        'data-quitar-carrito': c.sku
      }, ui.icono('papelera')));
    }

    return ui.crear('li', { class: 'carrito__linea', 'data-sku': c.sku }, [
      miniatura,
      ui.crear('div', { class: 'carrito__info' }, [
        ui.crear('p', { class: 'carrito__titulo' },
          ui.crear('a', { href: ui.url('producto.html?sku=' + encodeURIComponent(c.sku)) }, c.nombre)),
        ui.crear('p', { class: 'carrito__precio' }, VALSA.datos.precio(c.precio_cop * p.cantidad)),
        ui.crear('div', { class: 'carrito__fila' }, fila)
      ])
    ]);
  }

  function pintarPie(pie, lista) {
    var ui = VALSA.interfaz;
    var etiqueta = t('carrito.subtotal');
    pie.appendChild(ui.crear('div', { class: 'carrito__subtotal' }, [
      etiqueta ? ui.crear('span', { class: 'carrito__subtotal-etiqueta' }, etiqueta) : null,
      ui.crear('span', { class: 'carrito__total' }, VALSA.datos.precio(total()))
    ]));
    var envio = t('whatsapp.pie_envio');
    if (envio) pie.appendChild(ui.crear('p', { class: 'carrito__envio' }, envio));
    var texto = t('carrito.pedido_whatsapp');
    var href = enlaceWhatsapp(lista);
    if (texto && href) {
      pie.appendChild(ui.crear('a', {
        class: 'boton boton--primario boton--ancho carrito__pedido',
        href: href,
        target: '_blank',
        rel: 'noopener'
      }, texto));
    }
  }

  // Pinta subtítulo, cuerpo y pie en un destino (el panel o la página).
  function pintarEn(destino) {
    var ui = VALSA.interfaz;
    var lista = piezas();
    destino.subtitulo.textContent = subtitulo();
    destino.subtitulo.hidden = !destino.subtitulo.textContent;
    destino.cuerpo.textContent = '';
    destino.pie.textContent = '';
    if (!lista.length) {
      pintarVacio(destino.cuerpo);
      destino.pie.hidden = true;
      return;
    }
    destino.cuerpo.appendChild(ui.crear('ul', { class: 'carrito__lista' }, lista.map(pintarLinea)));
    var vaciarTexto = t('carrito.vaciar');
    if (vaciarTexto) destino.cuerpo.appendChild(ui.crear('button', { type: 'button', class: 'carrito__vaciar', 'data-vaciar-carrito': true }, vaciarTexto));
    pintarPie(destino.pie, lista);
    destino.pie.hidden = false;
  }

  function repintar() {
    if (!resultado) return;
    if (panel) pintarEn(panel);
    if (pagina) pintarEn(pagina);
  }

  // Quitar y vaciar dentro de un destino. El foco no se pierde: pasa a la papelera de la línea que quedó
  // en su lugar (o la anterior) o, sin piezas, al botón de ver la colección.
  function escucharAcciones(raiz) {
    raiz.addEventListener('click', function (ev) {
      var quitarBoton = ev.target.closest('[data-quitar-carrito]');
      var vaciarBoton = ev.target.closest('[data-vaciar-carrito]');
      if (!quitarBoton && !vaciarBoton) return;
      var posicion = quitarBoton ? Array.prototype.indexOf.call(raiz.querySelectorAll('[data-quitar-carrito]'), quitarBoton) : 0;
      if (quitarBoton) quitar(quitarBoton.getAttribute('data-quitar-carrito'));
      else vaciar();
      var quedan = raiz.querySelectorAll('[data-quitar-carrito]');
      var destino = quedan.length ? quedan[Math.min(posicion, quedan.length - 1)] : raiz.querySelector('[data-carrito-ver]');
      if (destino) destino.focus({ preventScroll: true });
    });
  }

  // ------------------------------------------------------------------------------------------
  // Panel lateral
  // ------------------------------------------------------------------------------------------

  function construirPanel() {
    if (panel) return panel;
    var ui = VALSA.interfaz;
    var titulo = t('carrito.titulo');
    var etiquetaCerrar = t('carrito.cerrar');
    var cerrarBoton = etiquetaCerrar ? ui.crear('button', { type: 'button', class: 'boton-icono', 'aria-label': etiquetaCerrar }, ui.icono('cerrar')) : null;
    var sub = ui.crear('p', { class: 'carrito__subtitulo' });
    var cuerpo = ui.crear('div', { class: 'panel-lateral__cuerpo' });
    var pie = ui.crear('div', { class: 'panel-lateral__pie', hidden: true });
    var aviso = ui.crear('p', { class: 'oculto-visual', role: 'status', 'aria-live': 'polite' });
    var dialogo = ui.crear('dialog', { class: 'panel-lateral panel-lateral--carrito', 'aria-labelledby': titulo ? 'carrito-titulo' : null }, [
      ui.crear('div', { class: 'panel-lateral__cabecera' }, [
        ui.crear('div', { class: 'carrito__encabezado' }, [
          titulo ? ui.crear('h2', { class: 'panel-lateral__titulo', id: 'carrito-titulo' }, titulo) : null,
          sub
        ]),
        cerrarBoton
      ]),
      cuerpo,
      pie,
      aviso
    ]);
    document.body.appendChild(dialogo);
    panel = { dialogo: dialogo, subtitulo: sub, cuerpo: cuerpo, pie: pie, aviso: aviso };

    if (cerrarBoton) cerrarBoton.addEventListener('click', cerrar);
    // Escape: con la animación de salida en vez del cierre seco del navegador.
    dialogo.addEventListener('cancel', function (ev) { ev.preventDefault(); cerrar(); });
    // Clic en el fondo: el <dialog> solo recibe el clic directo fuera de su contenido.
    dialogo.addEventListener('click', function (ev) { if (ev.target === dialogo) cerrar(); });
    // Foco atrapado: Tab en el último vuelve al primero y Mayúsculas+Tab en el primero va al último.
    dialogo.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab') return;
      var enfocables = Array.prototype.filter.call(
        dialogo.querySelectorAll('button, a[href], input, select, [tabindex]:not([tabindex="-1"])'),
        function (x) { return !x.disabled && x.getClientRects().length; }
      );
      if (!enfocables.length) return;
      var primero = enfocables[0];
      var ultimo = enfocables[enfocables.length - 1];
      if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
      else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
    });
    // Por cualquier camino: se libera el scroll y el foco vuelve a quien abrió el panel.
    dialogo.addEventListener('close', function () {
      ui.bloquearScroll(false);
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
      opener = null;
    });
    escucharAcciones(dialogo);
    pintarEn(panel);
    return panel;
  }

  function abrir() {
    if (!VALSA.interfaz) return;
    // En carrito.html el carrito ya está a la vista: la bolsa lleva al título.
    if (pagina) {
      // Al principio de la página (el título queda bajo la cabecera fija, no detrás) y el foco en el título.
      window.scrollTo(0, 0);
      if (pagina.titulo) pagina.titulo.focus({ preventScroll: true });
      return;
    }
    if (!resultado) { VALSA.interfaz.cargarDatos().then(function () { if (resultado) abrir(); }); return; }
    var p = construirPanel();
    if (p.dialogo.open) return;
    opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    p.dialogo.classList.remove('cerrando');
    p.dialogo.showModal();
    VALSA.interfaz.bloquearScroll(true);
  }

  // Cierra con la animación de salida (.cerrando) y después close(); un reloj de respaldo cierra igual.
  function cerrar() {
    if (!panel || !panel.dialogo.open || panel.dialogo.classList.contains('cerrando')) return;
    var dialogo = panel.dialogo;
    dialogo.classList.add('cerrando');
    var hecho = false;
    function terminar() {
      if (hecho) return;
      hecho = true;
      dialogo.classList.remove('cerrando');
      dialogo.close();
    }
    dialogo.addEventListener('animationend', terminar, { once: true });
    window.setTimeout(terminar, CIERRE_MS);
  }

  // ------------------------------------------------------------------------------------------
  // carrito.html
  // ------------------------------------------------------------------------------------------

  function montarPagina(main) {
    var ui = VALSA.interfaz;
    var titulo = t('carrito.titulo');
    var h1 = titulo ? ui.crear('h1', { class: 'carrito-pagina__titulo', tabindex: '-1' }, titulo) : null;
    var sub = ui.crear('p', { class: 'carrito__subtitulo' });
    var cuerpo = ui.crear('div', { class: 'carrito-pagina__cuerpo' });
    var pie = ui.crear('div', { class: 'carrito-pagina__pie', hidden: true });
    main.appendChild(ui.crear('section', { class: 'carrito-pagina' },
      ui.crear('div', { class: 'contenedor contenedor--2xl' }, ui.crear('div', null, [h1, sub, cuerpo, pie]))));
    pagina = { main: main, titulo: h1, subtitulo: sub, cuerpo: cuerpo, pie: pie };
    escucharAcciones(cuerpo);
    pintarEn(pagina);
  }

  // ------------------------------------------------------------------------------------------
  // Montaje
  // ------------------------------------------------------------------------------------------

  // El botón [data-agregar] pulsado se anota antes de que tarjeta.js llame a agregar(): así se sabe a cuál
  // ponerle carrito.agregado.
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-agregar]') : null;
    if (b) ultimoBoton = b;
  }, true);

  // Otra pestaña cambió el carrito: se relee y se repinta (sin volver a escribir).
  window.addEventListener('storage', function (ev) {
    if (ev.key !== CLAVE) return;
    lineas = leer();
    if (resultado) depurar();
    repintar();
    if (VALSA.cabecera && typeof VALSA.cabecera.actualizarCarrito === 'function') VALSA.cabecera.actualizarCarrito(contar());
  });

  function montar() {
    var ui = VALSA.interfaz;
    if (!ui) return;
    var main = document.querySelector('[data-carrito-pagina]');
    if (main) main.setAttribute('aria-busy', 'true');
    avisoPagina = ui.crear('p', { class: 'oculto-visual', role: 'status', 'aria-live': 'polite', 'data-carrito-aviso': true });
    document.body.appendChild(avisoPagina);
    ui.cargarDatos().then(function (r) {
      if (main) ui.llenarTextos(document); // en carrito.html, el enlace de salto
      if (!r) { if (main) main.removeAttribute('aria-busy'); return; }
      resultado = r;
      if (depurar()) guardar(); // los SKU que ya no están en la hoja se descartan
      if (main) {
        // La pestaña de carrito.html, como en las otras páginas (opcional: sin la clave queda la marca).
        var tituloPestana = ui.t('meta.titulo_carrito', null, { opcional: true });
        if (tituloPestana) document.title = tituloPestana;
        montarPagina(main);
        main.removeAttribute('aria-busy');
      }
      if (VALSA.cabecera && typeof VALSA.cabecera.actualizarCarrito === 'function') VALSA.cabecera.actualizarCarrito(contar());
    });
  }

  VALSA.carrito = {
    agregar: agregar,
    quitar: quitar,
    vaciar: vaciar,
    contar: contar,
    piezas: piezas,
    total: total,
    abrir: abrir,
    cerrar: cerrar
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
