/*
 * tienda.js · la tienda del catálogo de VALSA (tienda.html; documento, 2.4 y 3.7).
 *
 * Pinta todos los collares con VALSA.tarjeta() y los filtra en memoria, sin recargar:
 *   - Filtros, en el orden del documento: colección (COLECCIONES), color (los que aparezcan en los datos),
 *     precio (mínimo y máximo) y orden (novedad, precio ascendente, precio descendente).
 *   - Dentro de una categoría los valores se suman (azul o rojo); entre categorías se cruzan (colección y
 *     color y precio). El precio cuenta como un solo filtro.
 *   - El estado vive en la URL: coleccion, color (varios valores separados por comas), min, max y orden.
 *     Al cargar se lee y se valida (lo que no existe en los datos se ignora en silencio); cada cambio la
 *     reescribe con replaceState, sin recargar ni crear historial.
 *
 * Sin paginación: con el catálogo de hoy (unas decenas de piezas) se pintan todas las tarjetas de una vez
 * y las fotos van con loading="lazy", así que solo se descargan las que se ven.
 * OJO: si el catálogo pasara de unas 120 piezas, revisar esto (pintar por tandas o paginar).
 *
 * No lleva ningún texto, producto, color ni precio escrito: todo sale de los datos y de TEXTOS.
 * Necesita datos.js, interfaz.js y tarjeta.js, en cualquier orden.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.tienda) return;

  // Valores del parámetro "orden" y su texto en TEXTOS. El primero es el de por defecto (no va en la URL).
  var ORDENES = [
    { valor: 'novedad', clave: 'tienda.orden_novedad' },
    { valor: 'precio-asc', clave: 'tienda.orden_precio_asc' },
    { valor: 'precio-desc', clave: 'tienda.orden_precio_desc' }
  ];
  var ORDEN_POR_DEFECTO = ORDENES[0].valor;
  var ESPERA_PRECIO_MS = 500; // pausa al escribir un precio antes de filtrar

  var ui = null;
  var collares = [];    // en el orden de la hoja
  var tarjetas = [];    // el <article> de cada collar, mismo índice que collares
  var colecciones = []; // [{ slug, nombre }] en el orden de COLECCIONES
  var colores = [];     // [{ clave, nombre }]: clave sin tildes y en minúsculas, nombre como en la hoja
  var rango = { min: null, max: null };
  var estado = { colecciones: [], colores: [], min: null, max: null, orden: ORDEN_POR_DEFECTO };
  var el = {};          // referencias al DOM

  // ------------------------------------------------------------------------------------------
  // Utilidades
  // ------------------------------------------------------------------------------------------

  function normalizar(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  function unicos(lista) {
    return lista.filter(function (x, i) { return lista.indexOf(x) === i; });
  }

  function contiene(lista, x) { return lista.indexOf(x) !== -1; }

  // Precio de la URL o de un campo: solo dígitos (se aceptan puntos o espacios de miles al escribir).
  function leerPrecio(valor, deCampo) {
    var s = String(valor == null ? '' : valor).trim();
    if (deCampo) s = s.replace(/[$.\s\u00a0]/g, '');
    if (!/^\d+$/.test(s)) return null;
    var n = parseInt(s, 10);
    return n > 0 ? n : null;
  }

  // "80.000" (sin el signo) para el valor de un campo.
  function numeroConMiles(n) {
    return n == null ? '' : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // "$70.000 – $110.000": el rango real de los datos o el del filtro de precio.
  function textoRango(min, max) {
    return VALSA.datos.precio(min) + ' – ' + VALSA.datos.precio(max);
  }

  function nombreColeccion(slug) {
    for (var i = 0; i < colecciones.length; i++) if (colecciones[i].slug === slug) return colecciones[i].nombre;
    return slug;
  }

  function nombreColor(clave) {
    for (var i = 0; i < colores.length; i++) if (colores[i].clave === clave) return colores[i].nombre;
    return clave;
  }

  function contarFiltros() {
    return estado.colecciones.length + estado.colores.length + (estado.min !== null || estado.max !== null ? 1 : 0);
  }

  // ------------------------------------------------------------------------------------------
  // Datos que salen de la lista de collares
  // ------------------------------------------------------------------------------------------

  function prepararDatos(r) {
    collares = r.collares.slice();
    colecciones = r.colecciones.filter(function (c) { return c.slug && c.nombre; })
      .map(function (c) { return { slug: c.slug, nombre: c.nombre }; });

    // Colores: los que aparezcan en los collares, sin repetir (sin distinguir tildes ni mayúsculas),
    // en orden alfabético.
    var vistos = {};
    collares.forEach(function (c) {
      (c.colores || []).forEach(function (nombre) {
        var clave = normalizar(nombre);
        if (clave && !vistos[clave]) {
          vistos[clave] = true;
          colores.push({ clave: clave, nombre: nombre });
        }
      });
    });
    colores.sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });

    collares.forEach(function (c) {
      if (rango.min === null || c.precio_cop < rango.min) rango.min = c.precio_cop;
      if (rango.max === null || c.precio_cop > rango.max) rango.max = c.precio_cop;
    });
  }

  // ------------------------------------------------------------------------------------------
  // URL
  // ------------------------------------------------------------------------------------------

  function leerURL() {
    var q = new URLSearchParams(window.location.search);
    function lista(nombre) {
      return String(q.get(nombre) || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }
    var slugs = colecciones.map(function (c) { return c.slug; });
    var claves = colores.map(function (c) { return c.clave; });
    estado.colecciones = unicos(lista('coleccion').map(function (s) { return s.toLowerCase(); }))
      .filter(function (s) { return contiene(slugs, s); });
    estado.colores = unicos(lista('color').map(normalizar)).filter(function (k) { return contiene(claves, k); });
    estado.min = leerPrecio(q.get('min'));
    estado.max = leerPrecio(q.get('max'));
    var orden = q.get('orden');
    estado.orden = ORDENES.some(function (o) { return o.valor === orden; }) ? orden : ORDEN_POR_DEFECTO;
  }

  // Escribe el estado en la URL, con los valores en el orden del panel. Las comas quedan a la vista.
  function escribirURL() {
    var partes = [];
    function agregar(nombre, valores) {
      if (valores.length) partes.push(nombre + '=' + valores.map(encodeURIComponent).join(','));
    }
    agregar('coleccion', colecciones.filter(function (c) { return contiene(estado.colecciones, c.slug); })
      .map(function (c) { return c.slug; }));
    agregar('color', colores.filter(function (c) { return contiene(estado.colores, c.clave); })
      .map(function (c) { return c.nombre; }));
    if (estado.min !== null) partes.push('min=' + estado.min);
    if (estado.max !== null) partes.push('max=' + estado.max);
    if (estado.orden !== ORDEN_POR_DEFECTO) partes.push('orden=' + estado.orden);
    var url = window.location.pathname + (partes.length ? '?' + partes.join('&') : '') + window.location.hash;
    if (url !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(window.history.state, '', url);
    }
  }

  // ------------------------------------------------------------------------------------------
  // Filtrar y ordenar
  // ------------------------------------------------------------------------------------------

  function pasa(c) {
    if (estado.colecciones.length && !contiene(estado.colecciones, c.coleccion)) return false;
    if (estado.colores.length && !(c.colores || []).some(function (x) { return contiene(estado.colores, normalizar(x)); })) return false;
    if (estado.min !== null && c.precio_cop < estado.min) return false;
    if (estado.max !== null && c.precio_cop > estado.max) return false;
    return true;
  }

  // Índices ordenados. A igualdad, manda el orden de la hoja. Novedad: fecha_alta de la más nueva a la más
  // vieja; los que no tienen fecha van al final.
  function ordenar(indices) {
    return indices.slice().sort(function (a, b) {
      var ca = collares[a];
      var cb = collares[b];
      var d = 0;
      if (estado.orden === 'precio-asc') d = ca.precio_cop - cb.precio_cop;
      else if (estado.orden === 'precio-desc') d = cb.precio_cop - ca.precio_cop;
      else {
        var fa = ca.fecha_alta || '';
        var fb = cb.fecha_alta || '';
        d = fa === fb ? 0 : (!fa ? 1 : !fb ? -1 : (fa < fb ? 1 : -1));
      }
      return d || a - b;
    });
  }

  // ------------------------------------------------------------------------------------------
  // Pintar
  // ------------------------------------------------------------------------------------------

  function pintarTarjetas() {
    el.rejilla.innerHTML = collares.map(function (c) { return VALSA.tarjeta(c); }).join('');
    tarjetas = Array.prototype.slice.call(el.rejilla.children);
  }

  function casilla(nombre, valor, texto, muestra) {
    var partes = [ui.crear('input', { type: 'checkbox', name: nombre, value: valor })];
    if (muestra) {
      var cuadro = ui.crear('span', { class: 'muestra-color', 'aria-hidden': 'true' });
      cuadro.style.setProperty('--muestra', 'var(--swatch-' + muestra + ', var(--swatch-sin-token))');
      partes.push(cuadro);
    }
    partes.push(texto);
    return ui.crear('label', { class: 'casilla' }, partes);
  }

  function pintarPanel() {
    var opcionesColeccion = document.querySelector('[data-opciones-coleccion]');
    colecciones.forEach(function (c) { opcionesColeccion.appendChild(casilla('coleccion', c.slug, c.nombre)); });

    // El cuadro usa --swatch-<color sin tildes>; si esa variable no existe, --swatch-sin-token.
    var opcionesColor = document.querySelector('[data-opciones-color]');
    colores.forEach(function (c) {
      opcionesColor.appendChild(casilla('color', c.clave, c.nombre, c.clave.replace(/[^a-z0-9]+/g, '-')));
    });

    // Grupos sin opciones (no debería pasar) no se muestran.
    Array.prototype.forEach.call(document.querySelectorAll('[data-grupo="coleccion"], [data-grupo="color"]'), function (g) {
      if (!g.querySelector('input')) g.hidden = true;
    });

    // Precio: los extremos reales como ejemplo en los campos y el rango debajo.
    el.precioMin.placeholder = numeroConMiles(rango.min);
    el.precioMax.placeholder = numeroConMiles(rango.max);
    if (rango.min !== null) el.rango.textContent = textoRango(rango.min, rango.max);

    ORDENES.forEach(function (o) {
      var texto = ui.t(o.clave);
      if (texto) el.orden.appendChild(ui.crear('option', { value: o.valor }, texto));
    });
    if (!el.orden.options.length) document.querySelector('[data-grupo="orden"]').hidden = true;
  }

  // Pone los controles del panel como dice el estado (al cargar, al quitar un chip o al limpiar).
  // Los campos de precio no se tocan mientras se escribe en ellos.
  function sincronizarControles(origen) {
    Array.prototype.forEach.call(el.panel.querySelectorAll('input[name="coleccion"]'), function (i) {
      i.checked = contiene(estado.colecciones, i.value);
    });
    Array.prototype.forEach.call(el.panel.querySelectorAll('input[name="color"]'), function (i) {
      i.checked = contiene(estado.colores, i.value);
    });
    if (origen !== 'precio') {
      el.precioMin.value = numeroConMiles(estado.min);
      el.precioMax.value = numeroConMiles(estado.max);
    }
    if (el.orden.querySelector('option[value="' + estado.orden + '"]')) el.orden.value = estado.orden;
  }

  function pintarChips() {
    if (!el.chips) return;
    var chips = [];
    // A la vista solo el valor ("Raíces ×"); "Quitar Raíces" va como aria-label del botón.
    // Sin esa etiqueta el chip no se pinta: un botón que quita algo tiene que decir qué hace.
    function chip(tipo, valor, nombre) {
      var etiqueta = ui.t('tienda.quitar_filtro', { name: nombre, nombre: nombre });
      if (!etiqueta || !nombre) return;
      chips.push(ui.crear('li', null, ui.crear('button', {
        type: 'button',
        class: 'chip',
        'aria-label': etiqueta,
        'data-quitar': tipo,
        'data-valor': valor
      }, [nombre, ui.icono('cerrar')])));
    }
    colecciones.forEach(function (c) { if (contiene(estado.colecciones, c.slug)) chip('coleccion', c.slug, c.nombre); });
    colores.forEach(function (c) { if (contiene(estado.colores, c.clave)) chip('color', c.clave, c.nombre); });
    if (estado.min !== null || estado.max !== null) {
      chip('precio', '', textoRango(estado.min !== null ? estado.min : rango.min, estado.max !== null ? estado.max : rango.max));
    }
    el.chips.textContent = '';
    chips.forEach(function (c) { el.chips.appendChild(c); });
    el.chips.hidden = !chips.length;
  }

  function pintarContadores(n) {
    var datosConteo = { count: n, n: n };
    var conteo = ui.t(n === 1 ? 'tienda.contador_uno' : 'tienda.contador_varios', datosConteo);
    if (el.contador.textContent !== conteo) el.contador.textContent = conteo;

    var botonResultados = ui.t(n === 1 ? 'tienda.resultados_uno' : 'tienda.resultados_varios', datosConteo);
    if (el.verResultados) {
      el.verResultados.textContent = botonResultados;
      el.verResultados.hidden = !botonResultados;
    }

    // Insignia del botón "Filtros": el número a la vista y, para lectores de pantalla, "N filtros activos".
    var activos = contarFiltros();
    el.filtrosNumero.textContent = activos ? String(activos) : '';
    el.filtrosNumero.hidden = !activos;
    el.filtrosActivos.textContent = activos
      ? ui.t(activos === 1 ? 'tienda.filtros_activos_uno' : 'tienda.filtros_activos_varios', { count: activos, n: activos })
      : '';
  }

  // Aplica el estado: filtra, ordena, mueve las tarjetas, pinta chips y contadores y reescribe la URL.
  function aplicar(origen) {
    var indices = [];
    for (var i = 0; i < collares.length; i++) if (pasa(collares[i])) indices.push(i);
    var visibles = ordenar(indices);
    var esVisible = {};
    visibles.forEach(function (i) {
      esVisible[i] = true;
      tarjetas[i].hidden = false;
      el.rejilla.appendChild(tarjetas[i]); // queda en el orden pedido
    });
    tarjetas.forEach(function (t, i) { if (!esVisible[i]) t.hidden = true; });

    el.rejilla.hidden = !visibles.length;
    el.vacio.hidden = !!visibles.length;
    pintarChips();
    pintarContadores(visibles.length);
    sincronizarControles(origen);
    escribirURL();
    // El activo del menú depende de si hay una colección filtrada (Colecciones) o no (Tienda).
    if (VALSA.cabecera && typeof VALSA.cabecera.marcarActivos === 'function') VALSA.cabecera.marcarActivos();
  }

  // ------------------------------------------------------------------------------------------
  // Panel lateral
  // ------------------------------------------------------------------------------------------

  function abrirPanel() {
    if (el.panel.open) return;
    el.panel.classList.remove('cerrando');
    el.panel.showModal(); // modal: el resto de la página queda inerte y el foco no sale del panel
    ui.bloquearScroll(true);
    el.abrir.setAttribute('aria-expanded', 'true');
  }

  // Cierra con la animación de salida (.cerrando) y después close(). Si la animación no corre (movimiento
  // reducido), un reloj de respaldo cierra igual.
  function cerrarPanel() {
    if (!el.panel.open || el.panel.classList.contains('cerrando')) return;
    el.panel.classList.add('cerrando');
    var hecho = false;
    function terminar() {
      if (hecho) return;
      hecho = true;
      el.panel.classList.remove('cerrando');
      el.panel.close();
    }
    el.panel.addEventListener('animationend', terminar, { once: true });
    setTimeout(terminar, 400);
  }

  function prepararPanel() {
    el.abrir.addEventListener('click', abrirPanel);
    if (el.cerrar) el.cerrar.addEventListener('click', cerrarPanel);
    if (el.verResultados) el.verResultados.addEventListener('click', cerrarPanel);

    // Escape: se cierra con la animación en vez del cierre seco del navegador.
    el.panel.addEventListener('cancel', function (ev) {
      ev.preventDefault();
      cerrarPanel();
    });
    // Foco atrapado: el <dialog> modal deja salir el foco hacia el navegador después del último control.
    // Tab en el último vuelve al primero y Mayúsculas+Tab en el primero va al último.
    el.panel.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab') return;
      var enfocables = Array.prototype.filter.call(
        el.panel.querySelectorAll('button, input, select, a[href], [tabindex]:not([tabindex="-1"])'),
        function (x) { return !x.disabled && x.getClientRects().length; }
      );
      if (!enfocables.length) return;
      var primero = enfocables[0];
      var ultimo = enfocables[enfocables.length - 1];
      if (ev.shiftKey && document.activeElement === primero) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primero.focus();
      }
    });
    // Clic en el fondo: el <dialog> solo recibe el clic directo fuera de su contenido.
    el.panel.addEventListener('click', function (ev) {
      if (ev.target === el.panel) cerrarPanel();
    });
    // Al cerrarse por cualquier camino: se libera el scroll y el foco vuelve al botón "Filtros".
    el.panel.addEventListener('close', function () {
      ui.bloquearScroll(false);
      el.abrir.setAttribute('aria-expanded', 'false');
      el.abrir.focus();
    });

    // Controles: cada cambio se aplica al momento.
    el.panel.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.name === 'coleccion' || t.name === 'color') {
        var lista = t.name === 'coleccion' ? 'colecciones' : 'colores';
        estado[lista] = t.checked ? unicos(estado[lista].concat(t.value)) : estado[lista].filter(function (v) { return v !== t.value; });
        aplicar();
      } else if (t === el.orden) {
        estado.orden = t.value;
        aplicar();
      } else if (t === el.precioMin || t === el.precioMax) {
        leerCamposPrecio();
        aplicar(); // al salir del campo, el valor queda escrito con puntos de miles
      }
    });
    var reloj = null;
    [el.precioMin, el.precioMax].forEach(function (campo) {
      campo.addEventListener('input', function () {
        clearTimeout(reloj);
        reloj = setTimeout(function () {
          leerCamposPrecio();
          aplicar('precio');
        }, ESPERA_PRECIO_MS);
      });
    });
  }

  function leerCamposPrecio() {
    estado.min = leerPrecio(el.precioMin.value, true);
    estado.max = leerPrecio(el.precioMax.value, true);
  }

  function limpiar() {
    estado.colecciones = [];
    estado.colores = [];
    estado.min = null;
    estado.max = null;
    aplicar();
  }

  // Chips: quitar uno deja el foco en el chip que quedó en su lugar o, si no queda ninguno, en "Filtros".
  function prepararChips() {
    if (!el.chips) return;
    el.chips.addEventListener('click', function (ev) {
      var boton = ev.target.closest('[data-quitar]');
      if (!boton) return;
      var posicion = Array.prototype.indexOf.call(el.chips.querySelectorAll('.chip'), boton);
      var tipo = boton.getAttribute('data-quitar');
      var valor = boton.getAttribute('data-valor');
      if (tipo === 'coleccion') estado.colecciones = estado.colecciones.filter(function (v) { return v !== valor; });
      if (tipo === 'color') estado.colores = estado.colores.filter(function (v) { return v !== valor; });
      if (tipo === 'precio') { estado.min = null; estado.max = null; }
      aplicar();
      var quedan = el.chips.querySelectorAll('.chip');
      if (quedan.length) quedan[Math.min(posicion, quedan.length - 1)].focus();
      else el.abrir.focus();
    });
  }

  // ------------------------------------------------------------------------------------------
  // Montaje
  // ------------------------------------------------------------------------------------------

  function montar() {
    ui = VALSA.interfaz;
    if (!ui || !VALSA.datos || typeof VALSA.tarjeta !== 'function') return;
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
      el = {
        rejilla: document.querySelector('[data-rejilla]'),
        vacio: document.querySelector('[data-vacio]'),
        contador: document.querySelector('[data-contador]'),
        chips: document.querySelector('[data-chips]'),
        abrir: document.querySelector('[data-abrir-filtros]'),
        filtrosNumero: document.querySelector('[data-filtros-numero]'),
        filtrosActivos: document.querySelector('[data-filtros-activos]'),
        panel: document.getElementById('panel-filtros'),
        cerrar: document.querySelector('[data-cerrar-filtros]'),
        verResultados: document.querySelector('[data-ver-resultados]'),
        precioMin: document.querySelector('[data-precio="min"]'),
        precioMax: document.querySelector('[data-precio="max"]'),
        rango: document.querySelector('[data-rango]'),
        orden: document.querySelector('[data-orden]')
      };

      prepararDatos(r);
      leerURL();
      pintarTarjetas();
      pintarPanel();
      prepararPanel();
      prepararChips();
      Array.prototype.forEach.call(document.querySelectorAll('[data-limpiar]'), function (b) {
        b.addEventListener('click', limpiar);
      });
      aplicar();
      Array.prototype.forEach.call(document.querySelectorAll('[data-tienda]'), function (b) { b.hidden = false; });
    });
  }

  VALSA.tienda = { montar: montar, estado: function () { return JSON.parse(JSON.stringify(estado)); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
