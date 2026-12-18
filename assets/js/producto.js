/*
 * producto.js · la ficha de un collar del catálogo de VALSA (producto.html?sku=<SKU>; documento, 2.5 y 3.6).
 *
 * Espera a VALSA.interfaz.cargarDatos(), busca el collar por su SKU (pasado a mayúsculas) en la lista que
 * ya validó datos.js y pinta dentro de <main data-ficha>:
 *   1. Producto: galería (scroll horizontal con imán, flechas, puntos y teclado) y la columna de datos
 *      (insignia, colección, nombre, precio, SKU, colores, tabla, descripción, nota, botón, envío y
 *      cuidado).
 *   2. Relacionados: hasta MAX_RELACIONADOS piezas de la misma colección, de la más vieja a la más nueva
 *      (fecha_alta y, a igualdad, el orden de la hoja), con VALSA.tarjeta(). Sin ninguna, no sale.
 *   3. El divisor de la balsa, justo antes del pie.
 * La foto abre el visor a pantalla completa (<dialog>): zoom de 2× con clic, arrastre, pellizco de 1× a
 * 4×, cambio de foto con flechas, teclas o deslizando, y cierre con la X o Escape. Al cerrar, la galería
 * queda en la foto en la que quedó el visor, con el foco en ella.
 *
 * Un SKU que no está (o vacío, o sin el parámetro) pinta el estado vacío y nada más. datos.js descarta los
 * collares no disponibles, así que hoy "no existe" y "no disponible" son el mismo caso.
 *
 * El botón "Agregar al carrito" sale deshabilitado hasta que exista VALSA.carrito.agregar (sección 8), la
 * misma condición que usa tarjeta.js; con carrito lleva data-agregar y lo atiende el manejador de
 * tarjeta.js. La línea de estado de debajo se escribe con VALSA.ficha.estadoCarrito(ok), que llamará el
 * carrito cuando responda.
 *
 * No lleva ningún texto escrito. Necesita datos.js, interfaz.js y tarjeta.js.
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.ficha) return;

  var MAX_RELACIONADOS = 4;
  var SIZES_GALERIA = '(min-width: 1024px) 50vw, 100vw'; // media pantalla desde 1024px, el ancho completo antes
  var UMBRAL_DESLIZAR = 50;  // px que hay que deslizar en el visor (a 1×) para cambiar de foto
  var UMBRAL_CLIC = 6;       // px de movimiento por debajo de los cuales un gesto cuenta como clic
  var ZOOM_CLIC = 2;
  var ZOOM_MIN = 1;
  var ZOOM_MAX = 4;

  var ui = null;
  var estadoLinea = null; // <p> de estado bajo el botón
  var collarActual = null;

  function movimientoReducido() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Elementos enfocables visibles dentro de un contenedor (para atrapar el foco del visor).
  function enfocables(raiz) {
    return Array.prototype.filter.call(
      raiz.querySelectorAll('button, a[href], input, select, [tabindex]:not([tabindex="-1"])'),
      function (x) { return !x.disabled && x.getClientRects().length; }
    );
  }

  // Tab y Mayúsculas+Tab dan la vuelta dentro de raiz (el <dialog> modal deja salir el foco al navegador).
  function atraparFoco(raiz) {
    raiz.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab') return;
      var lista = enfocables(raiz);
      if (!lista.length) return;
      var primero = lista[0];
      var ultimo = lista[lista.length - 1];
      if (ev.shiftKey && document.activeElement === primero) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primero.focus();
      }
    });
  }

  // Flecha redonda de la galería y del visor (botón de icono de 40px con área táctil de 44px).
  function flecha(direccion, etiqueta, clase) {
    return ui.crear('button', {
      type: 'button',
      class: 'boton-icono galeria__flecha galeria__flecha--' + direccion + (clase ? ' ' + clase : ''),
      'aria-label': etiqueta
    }, ui.icono(direccion === 'anterior' ? 'izquierda' : 'derecha'));
  }

  // Una flecha en un extremo queda a la vista con opacidad baja y no hace nada (sin sacarla del orden
  // de tabulación, para que el foco no salte).
  function marcarExtremo(boton, enExtremo) {
    if (!boton) return;
    if (enExtremo) boton.setAttribute('aria-disabled', 'true');
    else boton.removeAttribute('aria-disabled');
  }

  // ------------------------------------------------------------------------------------------
  // Visor a pantalla completa
  // ------------------------------------------------------------------------------------------

  // alt: el de cada foto (ficha.alt); etiqueta: la del diálogo (ficha.galeria_alt). alCerrar(i) recibe la
  // foto en la que quedó el visor, para que la galería la siga.
  function crearVisor(fotos, alt, etiqueta, alCerrar) {
    var actual = 0;
    var escala = 1;
    var x = 0;
    var y = 0;

    var etiquetaCerrar = ui.t('ficha.cerrar');
    var cerrar = etiquetaCerrar ? ui.crear('button', {
      type: 'button',
      class: 'boton-icono visor__cerrar',
      'aria-label': etiquetaCerrar
    }, ui.icono('cerrar')) : null;

    var img = ui.crear('img', { class: 'visor__foto', alt: alt, draggable: 'false', decoding: 'async' });
    var escena = ui.crear('div', { class: 'visor__escena' }, img);

    var anterior = null;
    var siguiente = null;
    if (fotos.length > 1) {
      var etiquetaAnterior = ui.t('ficha.foto_anterior');
      var etiquetaSiguiente = ui.t('ficha.foto_siguiente');
      if (etiquetaAnterior) anterior = flecha('anterior', etiquetaAnterior, 'visor__flecha');
      if (etiquetaSiguiente) siguiente = flecha('siguiente', etiquetaSiguiente, 'visor__flecha');
    }

    var dialogo = ui.crear('dialog', {
      class: 'visor superficie-oscura',
      'aria-label': etiqueta || null
    }, [escena, anterior, siguiente, cerrar]);
    document.body.appendChild(dialogo);

    function aplicarTransformacion() {
      img.style.transform = escala === 1 ? '' : 'translate(' + x + 'px, ' + y + 'px) scale(' + escala + ')';
      img.classList.toggle('visor__foto--ampliada', escala > 1);
    }

    // El desplazamiento no deja que la foto ampliada se salga de la escena.
    function limitar() {
      var maxX = (escala - 1) * img.clientWidth / 2;
      var maxY = (escala - 1) * img.clientHeight / 2;
      x = Math.max(-maxX, Math.min(maxX, x));
      y = Math.max(-maxY, Math.min(maxY, y));
    }

    function reiniciarZoom() {
      escala = 1;
      x = 0;
      y = 0;
      aplicarTransformacion();
    }

    // Amplía a "nueva" dejando el punto (px, py), medido desde el centro de la foto, bajo el dedo.
    function ampliarEn(nueva, px, py) {
      x = px * (1 - nueva);
      y = py * (1 - nueva);
      escala = nueva;
      limitar();
      aplicarTransformacion();
    }

    // La foto grande: la de 1400px, la más grande del repo. Cuando exista la copia de 2400px, se cambia en
    // datos.js (armarFoto, campo grande) y aquí no hay que tocar nada.
    function mostrar(i) {
      actual = Math.max(0, Math.min(fotos.length - 1, i));
      var foto = fotos[actual];
      reiniciarZoom();
      img.removeAttribute('data-alternativa');
      if (foto.alternativaGrande) img.setAttribute('data-alternativa', foto.alternativaGrande);
      img.src = foto.grande;
      marcarExtremo(anterior, actual === 0);
      marcarExtremo(siguiente, actual === fotos.length - 1);
    }

    function abrir(i) {
      mostrar(i);
      dialogo.showModal();
      ui.bloquearScroll(true);
      if (cerrar) cerrar.focus();
    }

    if (anterior) anterior.addEventListener('click', function () { if (actual > 0) mostrar(actual - 1); });
    if (siguiente) siguiente.addEventListener('click', function () { if (actual < fotos.length - 1) mostrar(actual + 1); });
    if (cerrar) cerrar.addEventListener('click', function () { dialogo.close(); });

    dialogo.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft' && actual > 0) { ev.preventDefault(); mostrar(actual - 1); }
      if (ev.key === 'ArrowRight' && actual < fotos.length - 1) { ev.preventDefault(); mostrar(actual + 1); }
    });
    atraparFoco(dialogo);

    // Escape cierra (comportamiento del <dialog>); por cualquier camino, al cerrar se libera el scroll y la
    // galería queda en la foto en la que quedó el visor, con el foco en ella.
    dialogo.addEventListener('close', function () {
      ui.bloquearScroll(false);
      reiniciarZoom();
      if (alCerrar) alCerrar(actual);
    });

    // Gestos sobre la escena: clic (zoom), arrastre (con zoom), deslizar (a 1×) y pellizco (dos dedos).
    var punteros = {};
    var gesto = null;

    function distancia(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function lista() { return Object.keys(punteros).map(function (k) { return punteros[k]; }); }

    escena.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === 'mouse') return;
      escena.setPointerCapture(ev.pointerId);
      punteros[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var p = lista();
      if (p.length === 2) {
        gesto = { tipo: 'pellizco', distancia: distancia(p[0], p[1]), escala: escala };
      } else if (p.length === 1) {
        gesto = { tipo: 'uno', inicioX: ev.clientX, inicioY: ev.clientY, x: x, y: y, movido: 0 };
      }
      img.classList.add('visor__foto--moviendo');
    });

    escena.addEventListener('pointermove', function (ev) {
      if (!punteros[ev.pointerId] || !gesto) return;
      punteros[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var p = lista();
      if (gesto.tipo === 'pellizco' && p.length === 2) {
        escala = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, gesto.escala * distancia(p[0], p[1]) / gesto.distancia));
        if (escala === 1) { x = 0; y = 0; }
        limitar();
        aplicarTransformacion();
      } else if (gesto.tipo === 'uno') {
        var dx = ev.clientX - gesto.inicioX;
        var dy = ev.clientY - gesto.inicioY;
        gesto.movido = Math.max(gesto.movido, Math.hypot(dx, dy));
        if (escala > 1) {
          x = gesto.x + dx;
          y = gesto.y + dy;
          limitar();
          aplicarTransformacion();
        }
      }
    });

    function soltar(ev) {
      if (!punteros[ev.pointerId]) return;
      delete punteros[ev.pointerId];
      var quedan = lista().length;
      if (gesto && gesto.tipo === 'uno' && ev.type === 'pointerup') {
        var dx = ev.clientX - gesto.inicioX;
        if (gesto.movido < UMBRAL_CLIC) {
          // Clic: a 1× amplía a 2× en el punto tocado; con la foto ampliada, vuelve a 1×.
          img.classList.remove('visor__foto--moviendo');
          if (escala === 1) {
            var caja = img.getBoundingClientRect();
            ampliarEn(ZOOM_CLIC, ev.clientX - (caja.left + caja.width / 2), ev.clientY - (caja.top + caja.height / 2));
          } else {
            reiniciarZoom();
          }
        } else if (escala === 1 && Math.abs(dx) >= UMBRAL_DESLIZAR) {
          if (dx < 0 && actual < fotos.length - 1) mostrar(actual + 1);
          if (dx > 0 && actual > 0) mostrar(actual - 1);
        }
      }
      if (gesto && gesto.tipo === 'pellizco' && quedan < 2) {
        if (escala <= 1) reiniciarZoom();
        // El dedo que queda sigue arrastrando desde donde está.
        var resto = lista()[0];
        gesto = resto ? { tipo: 'uno', inicioX: resto.x, inicioY: resto.y, x: x, y: y, movido: UMBRAL_CLIC } : null;
      } else if (!quedan) {
        gesto = null;
      }
      if (!quedan) img.classList.remove('visor__foto--moviendo');
    }
    escena.addEventListener('pointerup', soltar);
    escena.addEventListener('pointercancel', soltar);

    return { abrir: abrir, dialogo: dialogo };
  }

  // ------------------------------------------------------------------------------------------
  // Galería
  // ------------------------------------------------------------------------------------------

  function pintarGaleria(collar) {
    var datosFotos = VALSA.datos.fotos(collar);
    var fotos = [datosFotos.producto, datosFotos.modelo].filter(Boolean);
    var alt = ui.t('ficha.alt', { title: collar.nombre });                  // el de cada foto
    var etiquetaGaleria = ui.t('ficha.galeria_alt', { title: collar.nombre }); // el de la galería

    // Sin fotos: un bloque de color, sin flechas ni puntos ni visor.
    if (!fotos.length) {
      return ui.crear('div', { class: 'galeria' }, ui.crear('div', { class: 'foto foto--vacia galeria__vacia' }));
    }

    // Al cerrar el visor, la galería pasa sin animación a la foto en la que quedó y el foco va a ella.
    // (irSinAnimacion se define más abajo, cuando ya existen la pista y las diapositivas.)
    var irSinAnimacion = null;
    var visor = crearVisor(fotos, alt, etiquetaGaleria, function (i) { if (irSinAnimacion) irSinAnimacion(i); });

    var diapositivas = fotos.map(function (foto, i) {
      var etiqueta = ui.t('ficha.ampliar_foto', { number: i + 1, numero: i + 1, title: collar.nombre });
      var boton = ui.crear('button', {
        type: 'button',
        class: 'foto galeria__foto',
        'aria-label': etiqueta || null,
        tabindex: i === 0 ? '0' : '-1',
        'data-indice': String(i)
      }, ui.crear('img', {
        src: foto.pequena,
        srcset: foto.pequena + ' 700w, ' + foto.grande + ' 1400w',
        sizes: SIZES_GALERIA,
        width: 700,
        height: 875,
        alt: alt,
        loading: i === 0 ? 'eager' : 'lazy',
        fetchpriority: i === 0 ? 'high' : null,
        decoding: 'async',
        draggable: 'false',
        'data-alternativa': foto.alternativaPequena,
        'data-foto': true
      }));
      boton.addEventListener('click', function () { visor.abrir(i); });
      return boton;
    });

    var pista = ui.crear('div', { class: 'galeria__pista' }, diapositivas);
    var galeria = ui.crear('div', { class: 'galeria', role: 'group', 'aria-label': etiquetaGaleria || null }, pista);
    if (fotos.length === 1) {
      irSinAnimacion = function () { diapositivas[0].focus(); };
      return galeria;
    }

    // Flechas y puntos: solo con más de una foto.
    var etiquetaAnterior = ui.t('ficha.foto_anterior');
    var etiquetaSiguiente = ui.t('ficha.foto_siguiente');
    var anterior = etiquetaAnterior ? flecha('anterior', etiquetaAnterior) : null;
    var siguiente = etiquetaSiguiente ? flecha('siguiente', etiquetaSiguiente) : null;
    if (anterior) galeria.appendChild(anterior);
    if (siguiente) galeria.appendChild(siguiente);

    // Puntos, con ficha.foto_numero ("Foto 1 de 2") en cada uno. Sin esa clave no se pintan: un botón sin
    // nombre no sirve, y las flechas y el deslizamiento cubren lo mismo.
    var puntos = [];
    fotos.forEach(function (foto, i) {
      var etiqueta = ui.t('ficha.foto_numero', { number: i + 1, numero: i + 1, count: fotos.length, total: fotos.length });
      if (etiqueta) puntos.push(ui.crear('button', { type: 'button', class: 'galeria__punto', 'aria-label': etiqueta, 'data-indice': String(i) }));
    });
    if (puntos.length === fotos.length) galeria.appendChild(ui.crear('div', { class: 'galeria__puntos' }, puntos));
    else puntos = [];

    var actual = 0;

    function indiceVisible() {
      var ancho = pista.clientWidth || 1;
      return Math.max(0, Math.min(fotos.length - 1, Math.round(pista.scrollLeft / ancho)));
    }

    // Deja la interfaz como dice "actual": una sola foto en el orden de tabulación, punto actual y flechas.
    function marcar(i) {
      actual = i;
      diapositivas.forEach(function (d, k) { d.tabIndex = k === i ? 0 : -1; });
      puntos.forEach(function (p, k) {
        if (k === i) p.setAttribute('aria-current', 'true');
        else p.removeAttribute('aria-current');
      });
      marcarExtremo(anterior, i === 0);
      marcarExtremo(siguiente, i === fotos.length - 1);
    }

    function ir(i, enfocar, sinAnimacion) {
      i = Math.max(0, Math.min(fotos.length - 1, i));
      pista.scrollTo({ left: i * pista.clientWidth, behavior: sinAnimacion || movimientoReducido() ? 'auto' : 'smooth' });
      marcar(i);
      if (enfocar) diapositivas[i].focus({ preventScroll: true });
    }
    irSinAnimacion = function (i) { ir(i, true, true); };

    var pendiente = false;
    pista.addEventListener('scroll', function () {
      if (pendiente) return;
      pendiente = true;
      window.requestAnimationFrame(function () {
        pendiente = false;
        var i = indiceVisible();
        if (i !== actual) marcar(i);
      });
    }, { passive: true });

    if (anterior) anterior.addEventListener('click', function () { if (actual > 0) ir(actual - 1); });
    if (siguiente) siguiente.addEventListener('click', function () { if (actual < fotos.length - 1) ir(actual + 1); });
    puntos.forEach(function (p, i) { p.addEventListener('click', function () { ir(i); }); });

    // ← → con el foco dentro de la galería. Si el foco estaba en una foto, pasa a la nueva.
    galeria.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      var enFoto = document.activeElement && document.activeElement.classList.contains('galeria__foto');
      ir(actual + (ev.key === 'ArrowRight' ? 1 : -1), enFoto);
    });

    // Al cambiar el ancho (girar el teléfono), la pista vuelve a la foto actual.
    window.addEventListener('resize', function () { pista.scrollLeft = actual * pista.clientWidth; });

    marcar(0);
    return galeria;
  }

  // ------------------------------------------------------------------------------------------
  // Columna de datos
  // ------------------------------------------------------------------------------------------

  function nombreColeccion(r, slug) {
    for (var i = 0; i < r.colecciones.length; i++) {
      if (r.colecciones[i].slug === slug) return r.colecciones[i].nombre;
    }
    return '';
  }

  function hayCarrito() {
    return !!(VALSA.carrito && typeof VALSA.carrito.agregar === 'function');
  }

  function pintarDatos(r, collar) {
    var partes = [];
    var sinDato = ui.t('ficha.sin_dato');

    // a. Insignia de bajo pedido, en la columna.
    if (collar.insignia === 'bajo_pedido') {
      var insignia = ui.t('tarjeta.insignia_bajo_pedido');
      if (insignia) partes.push(ui.crear('p', { class: 'ficha__insignia' },
        ui.crear('span', { class: 'insignia insignia--bajo-pedido insignia--en-linea' }, insignia)));
    }
    // b. Colección y c. nombre.
    var coleccion = nombreColeccion(r, collar.coleccion);
    if (coleccion) partes.push(ui.crear('p', { class: 'tagline ficha__coleccion' }, coleccion));
    partes.push(ui.crear('h1', { class: 'ficha__titulo' }, collar.nombre));

    // d. Precio con la moneda, e. SKU, f. colores.
    var precio = VALSA.datos.precio(collar.precio_cop);
    var moneda = ui.t('header.moneda');
    if (precio) partes.push(ui.crear('p', { class: 'ficha__precio' }, moneda ? precio + ' ' + moneda : precio));
    var sku = ui.t('ficha.sku', { sku: collar.sku });
    if (sku) partes.push(ui.crear('p', { class: 'ficha__sku' }, sku));
    var etiquetaColores = ui.t('ficha.colores');
    if (etiquetaColores && collar.colores.length) {
      partes.push(ui.crear('p', { class: 'ficha__colores' }, [
        etiquetaColores + ' ',
        ui.crear('span', { class: 'ficha__colores-lista' }, collar.colores.join(', '))
      ]));
    }

    // g. Tabla: material, largo, cierre y disponibilidad. Sin valor, ficha.sin_dato.
    var largo = collar.largo_cm === null ? '' : ui.t('ficha.largo_valor', { value: collar.largo_cm, valor: collar.largo_cm });
    var filas = [
      ['ficha.material', collar.material],
      ['ficha.largo', largo],
      ['ficha.cierre', collar.cierre],
      ['ficha.disponibilidad', ui.t(collar.disponible ? 'ficha.disponible' : 'ficha.agotado')]
    ];
    var tabla = ui.crear('dl', { class: 'ficha-datos ficha__datos' });
    filas.forEach(function (f) {
      var etiqueta = ui.t(f[0]);
      if (!etiqueta) return;
      tabla.appendChild(ui.crear('dt', null, etiqueta));
      tabla.appendChild(ui.crear('dd', null, f[1] || sinDato));
    });
    if (tabla.children.length) partes.push(tabla);

    // h. Descripción: texto plano; vacía, no se pinta.
    if (collar.descripcion) partes.push(ui.crear('p', { class: 'ficha__descripcion' }, collar.descripcion));

    // i. Nota.
    var nota = ui.t('ficha.nota');
    if (nota) partes.push(ui.crear('p', { class: 'ficha__nota' }, nota));

    // j. Botón y línea de estado. Sin carrito, deshabilitado y sin data-agregar.
    var textoAgregar = ui.t('ficha.agregar');
    if (textoAgregar) {
      var conCarrito = hayCarrito();
      partes.push(ui.crear('button', {
        type: 'button',
        class: 'boton boton--primario boton--grande boton--ancho ficha__agregar',
        disabled: !conCarrito,
        'aria-disabled': conCarrito ? null : 'true',
        'data-agregar': conCarrito ? collar.sku : null
      }, textoAgregar));
      estadoLinea = ui.crear('p', { class: 'ficha__estado', role: 'status', 'aria-live': 'polite' });
      partes.push(estadoLinea);
    }

    // k. Envío.
    var envio = ui.t('ficha.envio');
    if (envio) partes.push(ui.crear('p', { class: 'ficha__envio' }, envio));

    // l. Cuidado: el texto trae HTML de la hoja (lista y párrafos) y se inserta tal cual.
    var tituloCuidado = ui.t('ficha.cuidado_titulo');
    var textoCuidado = ui.t('ficha.cuidado_texto');
    if (tituloCuidado || textoCuidado) {
      var cuidado = ui.crear('div', { class: 'ficha__cuidado' });
      if (tituloCuidado) cuidado.appendChild(ui.crear('h2', { class: 'tagline ficha__cuidado-titulo' }, tituloCuidado));
      if (textoCuidado) {
        var cuerpo = ui.crear('div', { class: 'ficha__cuidado-texto' });
        cuerpo.innerHTML = textoCuidado;
        cuidado.appendChild(cuerpo);
      }
      partes.push(cuidado);
    }

    return ui.crear('div', { class: 'ficha__info' }, partes);
  }

  // ------------------------------------------------------------------------------------------
  // Relacionados
  // ------------------------------------------------------------------------------------------

  // Misma colección, sin la pieza actual, de la más vieja a la más nueva (sin fecha, al final) y, a
  // igualdad, el orden de la hoja.
  function relacionados(r, collar) {
    return r.collares
      .map(function (c, i) { return { c: c, i: i }; })
      .filter(function (x) { return x.c.coleccion === collar.coleccion && x.c.sku !== collar.sku; })
      .sort(function (a, b) {
        var fa = a.c.fecha_alta || '9999-99-99';
        var fb = b.c.fecha_alta || '9999-99-99';
        return fa < fb ? -1 : fa > fb ? 1 : a.i - b.i;
      })
      .slice(0, MAX_RELACIONADOS)
      .map(function (x) { return x.c; });
  }

  function pintarRelacionados(r, collar) {
    var lista = relacionados(r, collar);
    if (!lista.length) return null;
    var rejilla = ui.crear('div', { class: 'rejilla-productos' });
    rejilla.innerHTML = lista.map(function (c) { return VALSA.tarjeta(c, { nivel: 3 }); }).join('');
    var titulo = ui.t('ficha.relacionados_titulo');
    return ui.crear('section', { class: 'relacionados superficie-clara' },
      ui.crear('div', { class: 'contenedor' }, ui.crear('div', null, [
        titulo ? ui.crear('h2', { class: 'relacionados__titulo' }, titulo) : null,
        rejilla
      ])));
  }

  // ------------------------------------------------------------------------------------------
  // Estado vacío
  // ------------------------------------------------------------------------------------------

  function pintarVacio(main) {
    var titulo = ui.t('ficha.no_encontrado');
    var texto = ui.t('ficha.no_encontrado_texto');
    var volver = ui.t('ficha.volver_tienda');
    var partes = [ui.icono('bolsa', 'estado-vacio__icono')];
    if (titulo) partes.push(ui.crear('h1', { class: 'estado-vacio__titulo' }, titulo));
    if (texto) partes.push(ui.crear('p', { class: 'estado-vacio__texto' }, texto));
    if (volver) partes.push(ui.crear('a', { class: 'boton boton--contorno', href: ui.url('tienda.html') }, volver));
    main.appendChild(ui.crear('div', { class: 'contenedor' }, ui.crear('div', { class: 'estado-vacio' }, partes)));
  }

  // ------------------------------------------------------------------------------------------
  // Montaje
  // ------------------------------------------------------------------------------------------

  function skuDeLaURL() {
    return String(new URLSearchParams(window.location.search).get('sku') || '').trim().toUpperCase();
  }

  function llenarHead(collar) {
    var marca = ui.t('marca.nombre');
    document.title = marca ? collar.nombre + ' · ' + marca : collar.nombre;
    if (!collar.descripcion) return; // sin descripción no se agrega la etiqueta
    var meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = ui.crear('meta', { name: 'description' });
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', collar.descripcion);
  }

  function montar() {
    ui = VALSA.interfaz;
    var main = document.querySelector('[data-ficha]');
    if (!ui || !main || !VALSA.datos) return;
    ui.cargarDatos().then(function (r) {
      ui.llenarTextos(document); // el enlace de salto
      if (!r) { main.removeAttribute('aria-busy'); return; } // sin hoja ni respaldo: cabecera y pie vacíos
      var sku = skuDeLaURL();
      var collar = null;
      for (var i = 0; sku && i < r.collares.length; i++) {
        if (r.collares[i].sku === sku) collar = r.collares[i];
      }

      if (!collar) {
        var marca = ui.t('marca.nombre');
        if (marca) document.title = marca;
        pintarVacio(main);
        main.removeAttribute('aria-busy');
        return;
      }

      collarActual = collar;
      llenarHead(collar);
      main.appendChild(ui.crear('section', { class: 'ficha' },
        ui.crear('div', { class: 'contenedor' },
          ui.crear('div', { class: 'ficha__rejilla' }, [pintarGaleria(collar), pintarDatos(r, collar)]))));
      var otros = pintarRelacionados(r, collar);
      if (otros) main.appendChild(otros);
      main.appendChild(ui.crear('div', { class: 'divisor divisor--seccion', 'aria-hidden': 'true' },
        ui.crear('span', { class: 'balsa' })));
      main.removeAttribute('aria-busy');
    });
  }

  VALSA.ficha = {
    montar: montar,
    // Lo llama el carrito (sección 8) cuando responde: ok true escribe "{title} está en tu carrito", false
    // el error. Sin carrito no se escribe nada.
    estadoCarrito: function (ok) {
      if (!estadoLinea || !collarActual || !hayCarrito()) return;
      estadoLinea.textContent = ok ? ui.t('ficha.ya_en_carrito', { title: collarActual.nombre }) : ui.t('ficha.error_agregar');
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar, { once: true });
  else montar();
})();
