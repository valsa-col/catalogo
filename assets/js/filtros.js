/*
 * filtros.js · rejilla de collares con filtros del catálogo de VALSA (documento, 2.4 y 3.7).
 * Lo usan tienda.html (tienda.js) y coleccion.html (coleccion.js): el mismo panel lateral, los mismos
 * chips, la misma URL y el mismo comportamiento.
 *
 *   VALSA.filtros.montar(opciones) -> { estado() }
 *
 * opciones:
 *   collares            los collares que se muestran (la tienda, todos; una colección, los suyos).
 *   colecciones         [{ slug, nombre }] para el filtro de colección; vacía o sin el grupo en el HTML,
 *                       no hay filtro de colección (en coleccion.html la colección ya es la página).
 *   parametrosFijos     parámetros que van siempre al principio de la URL y no son filtros, por ejemplo
 *                       { c: "coral" } en coleccion.html.
 *
 * Qué hace:
 *   - Pinta todas las tarjetas con VALSA.tarjeta() y las filtra en memoria, sin recargar.
 *   - Filtros, en el orden del documento: colección (si la hay), color (los que aparezcan en los collares
 *     que se muestran), precio (mínimo y máximo) y orden (novedad, precio ascendente y descendente).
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
 * El HTML que espera (tienda.html y coleccion.html) se marca con data-*: [data-rejilla], [data-vacio],
 * [data-contador], [data-chips], [data-abrir-filtros], [data-filtros-numero], [data-filtros-activos],
 * #panel-filtros, [data-cerrar-filtros], [data-ver-resultados], [data-precio="min|max"], [data-rango],
 * [data-orden], [data-opciones-coleccion] y [data-opciones-color] (con sus [data-grupo]) y [data-limpiar].
 *
 * No lleva ningún texto, producto, color ni precio escrito: todo sale de los datos y de TEXTOS.
 * Necesita datos.js, interfaz.js y tarjeta.js.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.filtros) return;

  // Valores del parámetro "orden" y su texto en TEXTOS. El primero es el de por defecto (no va en la URL).
  var ORDENES = [
    { valor: 'novedad', clave: 'tienda.orden_novedad' },
    { valor: 'precio-asc', clave: 'tienda.orden_precio_asc' },
    { valor: 'precio-desc', clave: 'tienda.orden_precio_desc' }
  ];
  var ORDEN_POR_DEFECTO = ORDENES[0].valor;
  var ESPERA_PRECIO_MS = 500; // pausa al escribir un precio antes de filtrar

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

  // ------------------------------------------------------------------------------------------
  // Montaje: una rejilla con filtros por página
  // ------------------------------------------------------------------------------------------

  function montar(opciones) {
    var ui = VALSA.interfaz;
    var collares = (opciones.collares || []).slice(); // en el orden de la hoja
    var tarjetas = [];    // el <article> de cada collar, mismo índice que collares
    var colecciones = (opciones.colecciones || []).filter(function (c) { return c.slug && c.nombre; })
      .map(function (c) { return { slug: c.slug, nombre: c.nombre }; });
    var fijos = opciones.parametrosFijos || {};
    var colores = [];     // [{ clave, nombre }]: clave sin tildes y en minúsculas, nombre como en la hoja
    var rango = { min: null, max: null };
    var estado = { colecciones: [], colores: [], min: null, max: null, orden: ORDEN_POR_DEFECTO };
    var el = {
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
      orden: document.querySelector('[data-orden]'),
      opcionesColeccion: document.querySelector('[data-opciones-coleccion]'),
      opcionesColor: document.querySelector('[data-opciones-color]')
    };
    // Sin el grupo de colección en el HTML, no hay filtro de colección.
    if (!el.opcionesColeccion) colecciones = [];

    function contarFiltros() {
      return estado.colecciones.length + estado.colores.length + (estado.min !== null || estado.max !== null ? 1 : 0);
    }

    // --- Datos que salen de la lista de collares ---

    function prepararDatos() {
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

    // --- URL ---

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

    // Escribe el estado en la URL: primero los parámetros fijos y después los filtros, con los valores en
    // el orden del panel. Las comas quedan a la vista.
    function escribirURL() {
      var partes = [];
      Object.keys(fijos).forEach(function (k) { if (fijos[k]) partes.push(k + '=' + encodeURIComponent(fijos[k])); });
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

    // --- Filtrar y ordenar ---

    // Precio para filtrar: si el mínimo es mayor que el máximo, se intercambian (vale lo que está entre los
    // dos números). El estado, la URL y los campos guardan lo que escribió el visitante.
    function limitesPrecio() {
      var min = estado.min;
      var max = estado.max;
      if (min !== null && max !== null && min > max) return { min: max, max: min };
      return { min: min, max: max };
    }

    function pasa(c, limites) {
      if (estado.colecciones.length && !contiene(estado.colecciones, c.coleccion)) return false;
      if (estado.colores.length && !(c.colores || []).some(function (x) { return contiene(estado.colores, normalizar(x)); })) return false;
      if (limites.min !== null && c.precio_cop < limites.min) return false;
      if (limites.max !== null && c.precio_cop > limites.max) return false;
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

    // --- Pintar ---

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
      if (el.opcionesColeccion) {
        colecciones.forEach(function (c) { el.opcionesColeccion.appendChild(casilla('coleccion', c.slug, c.nombre)); });
      }

      // El cuadro usa --swatch-<color sin tildes>; si esa variable no existe, --swatch-sin-token.
      if (el.opcionesColor) {
        colores.forEach(function (c) {
          el.opcionesColor.appendChild(casilla('color', c.clave, c.nombre, c.clave.replace(/[^a-z0-9]+/g, '-')));
        });
      }

      // Grupos sin opciones no se muestran.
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
      // Chip de precio: con los dos, el rango de menor a mayor (aunque en la URL vengan al revés); con uno
      // solo, "Desde $80.000" (tienda.desde_precio) o "Hasta $75.000" (tienda.hasta_precio). Si esa clave
      // faltara, va el precio solo: el chip no se omite, porque es la única forma de ver y quitar ese filtro.
      var limites = limitesPrecio();
      if (limites.min !== null && limites.max !== null) {
        chip('precio', '', textoRango(limites.min, limites.max));
      } else if (limites.min !== null || limites.max !== null) {
        var valor = VALSA.datos.precio(limites.min !== null ? limites.min : limites.max);
        var clave = limites.min !== null ? 'tienda.desde_precio' : 'tienda.hasta_precio';
        chip('precio', '', ui.t(clave, { valor: valor, value: valor }) || valor);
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
      var limites = limitesPrecio();
      for (var i = 0; i < collares.length; i++) if (pasa(collares[i], limites)) indices.push(i);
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
      // El activo del menú depende de la página y de si hay una colección filtrada.
      if (VALSA.cabecera && typeof VALSA.cabecera.marcarActivos === 'function') VALSA.cabecera.marcarActivos();
    }

    // --- Panel lateral ---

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

    prepararDatos();
    leerURL();
    pintarTarjetas();
    pintarPanel();
    prepararPanel();
    prepararChips();
    Array.prototype.forEach.call(document.querySelectorAll('[data-limpiar]'), function (b) {
      b.addEventListener('click', limpiar);
    });
    aplicar();

    return { estado: function () { return JSON.parse(JSON.stringify(estado)); } };
  }

  VALSA.filtros = { montar: montar };
})();
