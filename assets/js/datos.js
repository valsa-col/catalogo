/*
 * datos.js · capa de datos del catálogo de VALSA.
 * Los datos salen de la hoja de Google "VALSA catálogo" (datos/hoja.json dice cuál) y, si la hoja falla,
 * de la copia congelada datos/respaldo.json. Este archivo no pinta nada: solo carga, valida y entrega.
 *
 * ============================================================================================
 * CONTRATO DE DATOS
 * ============================================================================================
 *
 * Cómo se lee cada pestaña
 *   - Las columnas se buscan por el nombre del encabezado, nunca por la posición. El nombre se compara sin
 *     espacios a los lados, sin mayúsculas y sin tildes ("Precio COP" vale como "precio_cop").
 *   - A todos los valores se les quitan los espacios de los lados. Las filas totalmente vacías se ignoran.
 *   - Si una pestaña no responde, tarda más de 4 segundos, no trae todas las columnas de abajo o no tiene
 *     filas, se usa el respaldo ENTERO (las tres pestañas), nunca una mezcla de hoja y respaldo.
 *     La única excepción son los textos: una clave que no está en la hoja se completa con la del respaldo.
 *
 * PRODUCTOS · un objeto por collar
 *   sku               texto    obligatorio  LDC-XXX-NNN (se pasa a mayúsculas). Si falta o no tiene esa
 *                                           forma, la fila se descarta.
 *   nombre            texto    obligatorio  El nombre visible. Si falta, la fila se descarta.
 *   slug              texto    obligatorio  Sin tildes ni espacios. Si falta, se descarta. Si trae tildes,
 *                                           espacios o mayúsculas, se corrige y se avisa.
 *   coleccion         texto    obligatorio  Tiene que existir como slug en COLECCIONES; si no, se descarta.
 *   color_1           texto    opcional
 *   color_2           texto    opcional
 *   material          texto    opcional
 *   largo_cm          número   opcional     Si no es número, el campo queda en null (la fila sigue).
 *   cierre            texto    opcional
 *   precio_cop        número   obligatorio  Se quitan $, "COP", espacios y puntos de miles antes de
 *                                           convertir. Vacío, cero o no numérico: la fila se descarta.
 *                                           Nunca se muestra un precio en cero.
 *   disponible        booleano obligatorio  Verdadero con TRUE, SI, SÍ, 1 o X (sin distinguir mayúsculas).
 *                                           Cualquier otra cosa, incluido el vacío, es false y el collar
 *                                           no se muestra (no entra en la lista).
 *   insignia          texto    opcional     Solo se acepta "bajo_pedido" (vale "bajo pedido", "Bajo Pedido").
 *                                           Otro valor se ignora con aviso y el collar va sin insignia (null).
 *   descripcion       texto    opcional     Puede venir vacía.
 *   foto_producto_id  texto    opcional     ID de un archivo de Drive. Solo letras, números, _ y -; si trae
 *   foto_modelo_id    texto    opcional     otra cosa, se ignora con aviso.
 *   fecha_alta        fecha    opcional     ISO (AAAA-MM-DD). Para ordenar por novedad; si falta o no es una
 *                                           fecha, queda en null y va al final de ese orden.
 *   destacado         número   opcional     Posición en los destacados de la portada: 1, 2, 3... Salen los
 *                                           de número más bajo, en ese orden. Vacío, 0 o sin la columna: no
 *                                           es destacado (false). Un valor viejo de verdadero (TRUE, SI, SÍ o
 *                                           X) cuenta como destacado sin orden: true, y va después de los
 *                                           numerados. Otro valor (negativo, texto): false, con aviso. No es
 *                                           obligatoria: si la pestaña no la trae, no entra el respaldo por eso.
 *
 *   Un sku o un slug repetido: se queda el primero que pasa la validación y los demás se descartan.
 *   Las filas descartadas por otra razón (incluidas las no disponibles) no reservan su sku ni su slug.
 *
 *   Cada collar validado tiene esta forma (los textos opcionales vacíos quedan en ""):
 *     { sku, nombre, slug, coleccion, color_1, color_2, colores: [color_1, color_2 sin vacíos],
 *       material, largo_cm (número o null), cierre, precio_cop (número > 0), disponible: true,
 *       insignia ("bajo_pedido" o null), descripcion, foto_producto_id, foto_modelo_id,
 *       fecha_alta ("AAAA-MM-DD" o null), destacado (número > 0, true sin orden, o false) }
 *   El orden de la lista es el de la hoja.
 *
 * TEXTOS · clave, valor (la columna "nota" es para quien edita la hoja y no se carga)
 *   Se arma un mapa clave -> valor. Clave vacía: se ignora. Clave repetida: se queda la primera y se avisa.
 *   Todos los textos visibles del sitio salen de aquí. En el JS no queda ningún texto escrito; en
 *   particular el número de WhatsApp sale de whatsapp.numero (solo dígitos, para wa.me) y de
 *   whatsapp.numero_visible (con espacios, para mostrar). Ninguna otra parte del código lo tiene escrito.
 *   Ojo: algunos valores traen HTML a propósito (ficha.cuidado_texto, pie.tienda_texto). Quien pinte decide
 *   si los inserta como HTML; el resto se inserta como texto.
 *   Los marcadores se escriben {{ nombre }} (como en el tema) o {nombre}, y se reemplazan con
 *   VALSA.datos.texto(clave, { nombre: valor }). Los nombres son los que están escritos en la hoja
 *   (count, title, sku, año...).
 *
 * COLECCIONES · nombre, slug, frase, orden, sku_portada, banner_titulo y banner_texto (las tres últimas, opcionales)
 *   slug obligatorio y único (se pasa a minúsculas); fila sin slug o repetida se descarta con aviso.
 *   orden es un número; la lista sale ordenada por él y las que no lo tengan van al final.
 *   sku_portada es el collar cuya foto de modelo va en la tarjeta de la colección en la portada. Se pasa a
 *   mayúsculas; vacío, sin la columna o sin la forma LDC-XXX-NNN: "" (con aviso en el último caso). Si el
 *   SKU no está entre los collares mostrados, se avisa; quien pinte decide qué foto poner en su lugar.
 *   banner_titulo y banner_texto son el título y el texto del banner de coleccion.html, como vienen en la
 *   hoja; vacíos o sin la columna: "".
 *   Forma: { nombre, slug, frase, orden (número o null), sku_portada, banner_titulo, banner_texto } (las
 *   tres últimas, "" si no hay)
 *
 * FOTOS · ver VALSA.datos.fotos()
 *   Manda la copia del repo: img/<SKU>/01-1400.jpg y 01-700.jpg (modelo-1400.jpg y modelo-700.jpg para la
 *   de modelo). Qué SKU la tienen lo dice datos/fotos-locales.json (si esa lista no carga, se asume que
 *   todos la tienen). Drive (https://lh3.googleusercontent.com/d/<id>=w1400, =w700 la pequeña) es la
 *   principal solo cuando el SKU no está en esa lista y la hoja trae id.
 *   Siempre que haya otra fuente se devuelve como alternativa, para el onerror de quien pinta:
 *     - principal local  -> alternativa Drive (si hay id; si no, null);
 *     - principal Drive  -> alternativa local (por si se agregó la carpeta y la lista no se regeneró).
 *   Sin copia local y sin id, la foto es null: se pinta un bloque de color.
 *   Forma de cada foto: { origen: "local" | "drive", grande, pequena, alternativaGrande, alternativaPequena,
 *   localGrande, localPequena }. localGrande y localPequena son la ruta del repo cuando se ofrece (como
 *   principal o como alternativa) y null cuando no.
 *
 * API (todo en window.VALSA.datos)
 *   cargar(opciones)        -> Promise<{ origen, collares, colecciones, textos, avisos }>
 *                              Nunca rechaza. origen es "hoja", "respaldo" o "ninguno" (si hasta el
 *                              respaldo falla; entonces las listas vienen vacías). Una sola carga por
 *                              página: la segunda llamada devuelve la misma promesa.
 *                              opciones, solo para pruebas: { hoja, urls: { PRODUCTOS, TEXTOS, COLECCIONES },
 *                              respaldo, fotosLocales, limiteMs }.
 *   texto(clave, reemplazos) -> string ("" si la clave no existe o si se llama antes de cargar).
 *   precio(numero)          -> "$110.000"
 *   fotos(collar)           -> { producto: {...} | null, modelo: {...} | null }
 */
(function () {
  'use strict';

  var VALSA = (window.VALSA = window.VALSA || {});
  if (VALSA.datos) return; // el script ya se cargó en esta página

  // ------------------------------------------------------------------------------------------
  // Constantes
  // ------------------------------------------------------------------------------------------

  var LIMITE_MS = 4000;
  var PESTANAS = ['PRODUCTOS', 'TEXTOS', 'COLECCIONES'];

  // Columnas que tiene que traer cada pestaña. Si falta alguna, la pestaña no sirve y entra el respaldo.
  var ENCABEZADOS = {
    PRODUCTOS: [
      'sku', 'nombre', 'slug', 'coleccion', 'color_1', 'color_2', 'material', 'largo_cm', 'cierre',
      'precio_cop', 'disponible', 'insignia', 'descripcion', 'foto_producto_id', 'foto_modelo_id',
      'fecha_alta'
    ],
    TEXTOS: ['clave', 'valor'],
    COLECCIONES: ['nombre', 'slug', 'frase', 'orden']
  };

  var INSIGNIAS = ['bajo_pedido'];
  var VERDADEROS = ['true', 'si', '1', 'x']; // se comparan ya sin tildes y en minúsculas ("SÍ" -> "si")
  var FORMA_SKU = /^LDC-[A-Z]{3}-\d{3}$/;
  var FORMA_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  var FORMA_ID_DRIVE = /^[A-Za-z0-9_-]+$/;
  var FORMA_FECHA = /^\d{4}-\d{2}-\d{2}(?:[T ][0-9:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/;
  var DRIVE = 'https://lh3.googleusercontent.com/d/';

  // Raíz del sitio, calculada desde la ubicación de este script (assets/js/datos.js). Así las rutas a
  // datos/ e img/ funcionan igual desde index.html que desde pruebas/datos.html.
  var RAIZ = (function () {
    var script = document.currentScript;
    if (!script) {
      var lista = document.getElementsByTagName('script');
      for (var i = 0; i < lista.length; i++) {
        if (/assets\/js\/datos\.js(?:[?#]|$)/.test(lista[i].src)) script = lista[i];
      }
    }
    if (script && script.src) return new URL('../../', script.src).href;
    return new URL('./', window.location.href).href;
  })();

  // Estado que usan texto() y fotos() una vez terminada la carga.
  var estado = { textos: Object.create(null), fotosLocales: null, avisadosMarcadores: Object.create(null) };
  var promesa = null;

  // ------------------------------------------------------------------------------------------
  // Utilidades
  // ------------------------------------------------------------------------------------------

  function avisar(avisos, mensaje) {
    avisos.push(mensaje);
    if (window.console && console.warn) console.warn('[VALSA datos] ' + mensaje);
  }

  function quitarTildes(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function normalizarEncabezado(h) {
    return quitarTildes(String(h == null ? '' : h).trim().toLowerCase()).replace(/\s+/g, '_');
  }

  function aSlug(s) {
    return quitarTildes(String(s).trim().toLowerCase())
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // Precio: quita $, "COP", espacios y puntos de miles; acepta ",00" al final y comas de miles.
  // Devuelve un entero mayor que cero, o null si no es un precio válido.
  function limpiarPrecio(valor) {
    var s = String(valor == null ? '' : valor).trim();
    s = s.replace(/cop/gi, '').replace(/[$\s\u00a0.]/g, '');
    s = s.replace(/,0{1,2}$/, '');
    if (/^\d{1,3}(?:,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
    if (!/^\d+$/.test(s)) return null;
    var n = parseInt(s, 10);
    return n > 0 ? n : null;
  }

  // Número positivo (acepta coma decimal). null si no es número.
  function leerNumero(valor) {
    var s = String(valor == null ? '' : valor).trim().replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
    var n = parseFloat(s);
    return n > 0 ? n : null;
  }

  // ------------------------------------------------------------------------------------------
  // CSV
  // ------------------------------------------------------------------------------------------

  // Parser de CSV escrito a mano. Soporta: BOM al principio, comillas dobles, comillas escapadas (""),
  // comas y saltos de línea dentro de un campo entre comillas, finales de línea CRLF o LF y campos
  // vacíos al final de la fila. Devuelve una lista de filas, cada una una lista de textos.
  function parsearCSV(texto) {
    texto = String(texto == null ? '' : texto);
    if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);

    var filas = [];
    var fila = [];
    var campo = '';
    var entreComillas = false;
    var n = texto.length;
    var i = 0;
    var c;

    while (i < n) {
      c = texto.charAt(i);

      if (entreComillas) {
        if (c === '"') {
          if (texto.charAt(i + 1) === '"') {
            campo += '"'; // comilla escapada
            i += 2;
          } else {
            entreComillas = false;
            i++;
          }
        } else if (c === '\r' && texto.charAt(i + 1) === '\n') {
          campo += '\n'; // un CRLF dentro del campo se guarda como un solo salto
          i += 2;
        } else {
          campo += c;
          i++;
        }
        continue;
      }

      if (c === '"') {
        entreComillas = true;
        i++;
      } else if (c === ',') {
        fila.push(campo);
        campo = '';
        i++;
      } else if (c === '\r' || c === '\n') {
        fila.push(campo);
        filas.push(fila);
        fila = [];
        campo = '';
        i += c === '\r' && texto.charAt(i + 1) === '\n' ? 2 : 1;
      } else {
        campo += c;
        i++;
      }
    }

    // Última fila cuando el archivo no termina en salto de línea.
    if (campo !== '' || fila.length) {
      fila.push(campo);
      filas.push(fila);
    }
    return filas;
  }

  // Convierte el resultado del parser a la forma cruda del respaldo: { encabezados, filas }.
  function csvATabla(texto) {
    var filas = parsearCSV(texto);
    return { encabezados: filas[0] || [], filas: filas.slice(1) };
  }

  function filaVacia(fila) {
    for (var i = 0; i < fila.length; i++) {
      if (String(fila[i] == null ? '' : fila[i]).trim() !== '') return false;
    }
    return true;
  }

  // Revisa que una tabla cruda sirva: estructura, columnas obligatorias y al menos una fila con datos.
  // Devuelve null si está bien, o el motivo por el que no sirve.
  function revisarTabla(nombre, tabla) {
    if (!tabla || !Array.isArray(tabla.encabezados) || !Array.isArray(tabla.filas)) {
      return nombre + ': no tiene la forma { encabezados, filas }';
    }
    var presentes = tabla.encabezados.map(normalizarEncabezado);
    var faltan = ENCABEZADOS[nombre].filter(function (h) {
      return presentes.indexOf(h) === -1;
    });
    if (faltan.length) {
      return nombre + ': faltan columnas (' + faltan.join(', ') + '); llegaron: ' +
        (tabla.encabezados.join(', ') || 'ninguna');
    }
    var conDatos = tabla.filas.filter(function (f) {
      return Array.isArray(f) && !filaVacia(f);
    });
    if (!conDatos.length) return nombre + ': la pestaña está vacía';
    return null;
  }

  // Arma objetos por nombre de encabezado. Cada objeto lleva _fila: el número de fila en la hoja
  // (la 1 es la de encabezados), para que los avisos digan dónde mirar.
  function tablaAObjetos(tabla) {
    var indice = Object.create(null);
    tabla.encabezados.forEach(function (h, i) {
      var clave = normalizarEncabezado(h);
      if (clave && !(clave in indice)) indice[clave] = i;
    });
    var objetos = [];
    tabla.filas.forEach(function (fila, i) {
      if (!Array.isArray(fila) || filaVacia(fila)) return;
      var o = { _fila: i + 2 };
      for (var clave in indice) {
        var v = fila[indice[clave]];
        o[clave] = v == null ? '' : String(v).trim();
      }
      objetos.push(o);
    });
    return objetos;
  }

  // ------------------------------------------------------------------------------------------
  // Validación
  // ------------------------------------------------------------------------------------------

  function validarColecciones(tabla, avisos) {
    var vistos = Object.create(null);
    var lista = [];
    tablaAObjetos(tabla).forEach(function (o) {
      var donde = 'COLECCIONES fila ' + o._fila;
      var slug = o.slug.toLowerCase();
      if (!slug) return avisar(avisos, donde + ': sin slug, se descarta');
      if (vistos[slug]) {
        return avisar(avisos, donde + ': slug "' + slug + '" repetido (ya está en la fila ' + vistos[slug] + '), se descarta');
      }
      vistos[slug] = o._fila;
      var orden = o.orden === '' ? null : Number(o.orden);
      if (orden !== null && !isFinite(orden)) {
        avisar(avisos, donde + ' (' + slug + '): orden "' + o.orden + '" no es un número, va al final');
        orden = null;
      }
      var skuPortada = String(o.sku_portada || '').toUpperCase();
      if (skuPortada && !FORMA_SKU.test(skuPortada)) {
        avisar(avisos, donde + ' (' + slug + '): sku_portada "' + o.sku_portada + '" sin la forma LDC-XXX-NNN, se ignora');
        skuPortada = '';
      }
      lista.push({
        nombre: o.nombre,
        slug: slug,
        frase: o.frase,
        orden: orden,
        sku_portada: skuPortada,
        banner_titulo: o.banner_titulo || '',
        banner_texto: o.banner_texto || ''
      });
    });
    // Orden estable: por "orden" y, a igual orden o sin él, como vienen en la hoja.
    return lista
      .map(function (c, i) { return { c: c, i: i }; })
      .sort(function (a, b) {
        var oa = a.c.orden === null ? Infinity : a.c.orden;
        var ob = b.c.orden === null ? Infinity : b.c.orden;
        return oa - ob || a.i - b.i;
      })
      .map(function (x) { return x.c; });
  }

  function validarTextos(tabla, avisos) {
    var mapa = Object.create(null);
    var filaDe = Object.create(null);
    tablaAObjetos(tabla).forEach(function (o) {
      var clave = o.clave;
      if (!clave) return; // clave vacía: se ignora
      if (clave in mapa) {
        return avisar(avisos, 'TEXTOS fila ' + o._fila + ': clave "' + clave + '" repetida (ya está en la fila ' +
          filaDe[clave] + '), se queda la primera');
      }
      mapa[clave] = o.valor;
      filaDe[clave] = o._fila;
    });
    return mapa;
  }

  function validarProductos(tabla, colecciones, avisos) {
    var slugsColeccion = Object.create(null);
    colecciones.forEach(function (c) { slugsColeccion[c.slug] = true; });

    var skusVistos = Object.create(null);
    var slugsVistos = Object.create(null);
    var lista = [];

    tablaAObjetos(tabla).forEach(function (o) {
      var sku = o.sku.toUpperCase();
      var donde = 'PRODUCTOS fila ' + o._fila + (sku ? ' (' + sku + ')' : '');
      function descartar(motivo) { avisar(avisos, donde + ': ' + motivo + ', se descarta'); }

      if (!sku) return descartar('sin sku');
      if (!FORMA_SKU.test(sku)) return descartar('sku "' + o.sku + '" sin la forma LDC-XXX-NNN');
      if (!o.nombre) return descartar('sin nombre');

      if (!o.slug) return descartar('sin slug');
      var slug = o.slug;
      if (!FORMA_SLUG.test(slug)) {
        slug = aSlug(o.slug);
        if (!slug) return descartar('slug "' + o.slug + '" no se puede usar');
        avisar(avisos, donde + ': slug "' + o.slug + '" corregido a "' + slug + '"');
      }

      var coleccion = o.coleccion.toLowerCase();
      if (!coleccion) return descartar('sin colección');
      if (!slugsColeccion[coleccion]) return descartar('la colección "' + o.coleccion + '" no existe en COLECCIONES');

      var precio = limpiarPrecio(o.precio_cop);
      if (precio === null) return descartar('precio "' + o.precio_cop + '" vacío, en cero o no numérico');

      if (VERDADEROS.indexOf(quitarTildes(o.disponible.toLowerCase())) === -1) {
        return avisar(avisos, donde + ': disponible = "' + o.disponible + '", no se muestra');
      }

      if (skusVistos[sku]) return descartar('sku repetido (ya está en la fila ' + skusVistos[sku] + ')');
      if (slugsVistos[slug]) return descartar('slug "' + slug + '" repetido (ya está en la fila ' + slugsVistos[slug] + ')');
      skusVistos[sku] = o._fila;
      slugsVistos[slug] = o._fila;

      // Campos opcionales: un valor malo se ignora, la fila sigue.
      var largo = null;
      if (o.largo_cm) {
        largo = leerNumero(o.largo_cm);
        if (largo === null) avisar(avisos, donde + ': largo_cm "' + o.largo_cm + '" no es un número, se ignora');
      }

      var insignia = null;
      if (o.insignia) {
        var forma = quitarTildes(o.insignia.toLowerCase()).replace(/[\s-]+/g, '_');
        if (INSIGNIAS.indexOf(forma) !== -1) insignia = forma;
        else avisar(avisos, donde + ': insignia "' + o.insignia + '" desconocida, va sin insignia');
      }

      var fecha = null;
      if (o.fecha_alta) {
        if (FORMA_FECHA.test(o.fecha_alta) && !isNaN(Date.parse(o.fecha_alta.slice(0, 10)))) fecha = o.fecha_alta.slice(0, 10);
        else avisar(avisos, donde + ': fecha_alta "' + o.fecha_alta + '" no es una fecha ISO, se ignora');
      }

      // destacado: número de orden (> 0), true para un verdadero viejo sin número, false si no.
      var destacado = false;
      var valorDestacado = String(o.destacado || '');
      if (valorDestacado) {
        var posicion = leerNumero(valorDestacado); // null para el 0 y para lo que no es número
        if (posicion !== null) destacado = posicion;
        else if (/^0+(?:[.,]0+)?$/.test(valorDestacado)) destacado = false;
        else if (VERDADEROS.indexOf(quitarTildes(valorDestacado.toLowerCase())) !== -1) destacado = true;
        else avisar(avisos, donde + ': destacado "' + o.destacado + '" no es un número positivo, no va en destacados');
      }

      function leerId(campo) {
        var id = o[campo];
        if (!id) return '';
        if (FORMA_ID_DRIVE.test(id)) return id;
        avisar(avisos, donde + ': ' + campo + ' "' + id + '" no parece un id de Drive, se ignora');
        return '';
      }

      lista.push({
        sku: sku,
        nombre: o.nombre,
        slug: slug,
        coleccion: coleccion,
        color_1: o.color_1,
        color_2: o.color_2,
        colores: [o.color_1, o.color_2].filter(Boolean),
        material: o.material,
        largo_cm: largo,
        cierre: o.cierre,
        precio_cop: precio,
        disponible: true,
        insignia: insignia,
        descripcion: o.descripcion,
        foto_producto_id: leerId('foto_producto_id'),
        foto_modelo_id: leerId('foto_modelo_id'),
        fecha_alta: fecha,
        destacado: destacado
      });
    });
    return lista;
  }

  // ------------------------------------------------------------------------------------------
  // Carga
  // ------------------------------------------------------------------------------------------

  // Pide una URL con cache: 'no-store' y un límite de tiempo. Resuelve con el texto o rechaza con un Error
  // que explica el motivo.
  function pedir(url, limiteMs) {
    return new Promise(function (resolver, rechazar) {
      var control = typeof AbortController === 'function' ? new AbortController() : null;
      var vencido = false;
      var reloj = setTimeout(function () {
        vencido = true;
        if (control) control.abort();
        rechazar(new Error('tardó más de ' + limiteMs / 1000 + ' s'));
      }, limiteMs);

      fetch(url, { cache: 'no-store', credentials: 'omit', signal: control ? control.signal : undefined })
        .then(function (r) {
          if (!r.ok) throw new Error('respondió HTTP ' + r.status);
          return r.text();
        })
        .then(function (texto) {
          clearTimeout(reloj);
          if (!vencido) resolver(texto);
        })
        .catch(function (e) {
          clearTimeout(reloj);
          if (!vencido) rechazar(new Error(e && e.message ? e.message : String(e)));
        });
    });
  }

  function pedirJSON(url, limiteMs) {
    return pedir(url, limiteMs).then(function (texto) {
      try {
        return JSON.parse(texto);
      } catch (e) {
        throw new Error('no es JSON válido');
      }
    });
  }

  // Acepta un objeto ya armado (pruebas) o una URL.
  function obtenerJSON(fuente, limiteMs) {
    if (fuente && typeof fuente === 'object') return Promise.resolve(fuente);
    return pedirJSON(fuente, limiteMs);
  }

  function urlExportacion(archivo, gid) {
    return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(archivo) +
      '/export?format=csv&gid=' + encodeURIComponent(gid);
  }

  // Lee las tres pestañas de la hoja en paralelo. Resuelve con { PRODUCTOS, TEXTOS, COLECCIONES } en forma
  // cruda, o rechaza con el motivo si cualquiera de las tres no sirve.
  function leerHoja(opciones, limiteMs) {
    var urls = opciones.urls || {};
    var faltaAlguna = PESTANAS.some(function (p) { return !urls[p]; });
    var pConfig = faltaAlguna
      ? obtenerJSON(opciones.hoja || RAIZ + 'datos/hoja.json', limiteMs).catch(function (e) {
          throw new Error('datos/hoja.json: ' + e.message);
        })
      : Promise.resolve(null);

    return pConfig.then(function (config) {
      return Promise.all(PESTANAS.map(function (nombre) {
        var url = urls[nombre];
        if (!url) {
          var pestana = config && config.pestanas && config.pestanas[nombre];
          if (!config || !config.archivo || !pestana || !pestana.gid) {
            throw new Error('datos/hoja.json no trae el archivo o el gid de ' + nombre);
          }
          url = urlExportacion(config.archivo, pestana.gid);
        }
        return pedir(url, limiteMs).then(
          function (texto) {
            if (/^\s*<(?:!doctype|html)/i.test(texto)) {
              throw new Error(nombre + ': llegó una página HTML y no un CSV (¿la hoja dejó de ser pública?)');
            }
            var tabla = csvATabla(texto);
            var problema = revisarTabla(nombre, tabla);
            if (problema) throw new Error(problema);
            return tabla;
          },
          function (e) {
            throw new Error(nombre + ': ' + e.message);
          }
        );
      }));
    }).then(function (tablas) {
      return { PRODUCTOS: tablas[0], TEXTOS: tablas[1], COLECCIONES: tablas[2] };
    });
  }

  // Revisa las tres pestañas del respaldo. Devuelve null si sirve, o el motivo.
  function revisarRespaldo(respaldo) {
    if (!respaldo || !respaldo.pestanas) return 'no tiene la forma { pestanas }';
    for (var i = 0; i < PESTANAS.length; i++) {
      var problema = revisarTabla(PESTANAS[i], respaldo.pestanas[PESTANAS[i]]);
      if (problema) return problema;
    }
    return null;
  }

  function resultadoVacio(avisos) {
    estado.textos = Object.create(null);
    return { origen: 'ninguno', collares: [], colecciones: [], textos: {}, avisos: avisos };
  }

  function cargarSinCache(opciones) {
    var avisos = [];
    var limiteMs = opciones.limiteMs || LIMITE_MS;

    // Las tres cargas salen a la vez. El respaldo se pide siempre: hace falta si la hoja falla y, si no,
    // para completar las claves de texto que no estén en la hoja.
    var pRespaldo = obtenerJSON(opciones.respaldo || RAIZ + 'datos/respaldo.json', limiteMs).then(
      function (respaldo) {
        var problema = revisarRespaldo(respaldo);
        if (problema) throw new Error(problema);
        return respaldo;
      }
    ).then(
      function (respaldo) { return { ok: true, valor: respaldo }; },
      function (e) { return { ok: false, motivo: e.message }; }
    );

    var fuenteFotos = opciones.fotosLocales || RAIZ + 'datos/fotos-locales.json';
    var pFotos = (Array.isArray(fuenteFotos) ? Promise.resolve({ skus: fuenteFotos }) : obtenerJSON(fuenteFotos, limiteMs)).then(
      function (datos) {
        if (!datos || !Array.isArray(datos.skus)) throw new Error('no trae la lista "skus"');
        return { ok: true, valor: datos.skus };
      },
      function (e) { return { ok: false, motivo: e.message }; }
    ).then(null, function (e) { return { ok: false, motivo: e.message }; });

    var pHoja = leerHoja(opciones, limiteMs).then(
      function (tablas) { return { ok: true, valor: tablas }; },
      function (e) { return { ok: false, motivo: e.message }; }
    );

    return Promise.all([pHoja, pRespaldo, pFotos]).then(function (r) {
      var hoja = r[0];
      var respaldo = r[1];
      var fotos = r[2];

      // Fotos locales: si la lista no carga, se asume que todas existen y el onerror de quien pinta se
      // encarga del resto.
      if (fotos.ok) {
        estado.fotosLocales = Object.create(null);
        fotos.valor.forEach(function (s) { estado.fotosLocales[String(s).trim().toUpperCase()] = true; });
      } else {
        estado.fotosLocales = null;
        avisar(avisos, 'datos/fotos-locales.json no se pudo leer (' + fotos.motivo + '); se asume que todas las fotos locales existen');
      }

      var origen;
      var tablas;
      if (hoja.ok) {
        origen = 'hoja';
        tablas = hoja.valor;
      } else if (respaldo.ok) {
        origen = 'respaldo';
        tablas = respaldo.valor.pestanas;
        avisar(avisos, 'La hoja no se pudo usar (' + hoja.motivo + '); se usa el respaldo entero' +
          (respaldo.valor.generado ? ', generado el ' + respaldo.valor.generado : ''));
      } else {
        avisar(avisos, 'La hoja no se pudo usar (' + hoja.motivo + ')');
        avisar(avisos, 'El respaldo tampoco (' + respaldo.motivo + '); no hay datos que mostrar');
        return resultadoVacio(avisos);
      }

      if (origen === 'hoja' && !respaldo.ok) {
        avisar(avisos, 'datos/respaldo.json no se pudo leer (' + respaldo.motivo + '); no habrá de dónde completar textos que falten');
      }

      var colecciones = validarColecciones(tablas.COLECCIONES, avisos);
      var textos = validarTextos(tablas.TEXTOS, avisos);
      var collares = validarProductos(tablas.PRODUCTOS, colecciones, avisos);
      var skusMostrados = Object.create(null);
      collares.forEach(function (c) { skusMostrados[c.sku] = true; });
      colecciones.forEach(function (c) {
        if (c.sku_portada && !skusMostrados[c.sku_portada]) {
          avisar(avisos, 'COLECCIONES (' + c.slug + '): sku_portada "' + c.sku_portada + '" no está entre los collares mostrados');
        }
      });

      // Claves que no están en la hoja: se completan con las del respaldo.
      if (origen === 'hoja' && respaldo.ok) {
        var deRespaldo = validarTextos(respaldo.valor.pestanas.TEXTOS, []);
        var completadas = [];
        for (var clave in deRespaldo) {
          if (!(clave in textos)) {
            textos[clave] = deRespaldo[clave];
            completadas.push(clave);
          }
        }
        if (completadas.length) {
          avisar(avisos, 'TEXTOS: ' + completadas.length + ' claves no están en la hoja y se toman del respaldo: ' + completadas.join(', '));
        }
      }

      estado.textos = textos;

      // Copia simple del mapa para quien lo quiera recorrer.
      var textosPlano = {};
      for (var k in textos) textosPlano[k] = textos[k];

      return { origen: origen, collares: collares, colecciones: colecciones, textos: textosPlano, avisos: avisos };
    });
  }

  // ------------------------------------------------------------------------------------------
  // API pública
  // ------------------------------------------------------------------------------------------

  function cargar(opciones) {
    if (promesa) return promesa;
    promesa = cargarSinCache(opciones || {}).then(null, function (e) {
      // No debería pasar; está para cumplir la promesa de no rechazar nunca.
      var avisos = [];
      avisar(avisos, 'Error inesperado al cargar los datos: ' + (e && e.message ? e.message : e));
      return resultadoVacio(avisos);
    });
    return promesa;
  }

  function texto(clave, reemplazos) {
    var valor = estado.textos[clave];
    if (typeof valor !== 'string') return '';
    return valor.replace(/\{\{\s*([^{}]+?)\s*\}\}|\{\s*([^{}\s]+)\s*\}/g, function (todo, a, b) {
      var nombre = a || b;
      if (reemplazos && Object.prototype.hasOwnProperty.call(reemplazos, nombre) && reemplazos[nombre] != null) {
        return String(reemplazos[nombre]);
      }
      if (!estado.avisadosMarcadores[clave + '|' + nombre] && window.console && console.warn) {
        estado.avisadosMarcadores[clave + '|' + nombre] = true;
        console.warn('[VALSA datos] texto("' + clave + '"): falta el reemplazo para {{ ' + nombre + ' }}');
      }
      return todo;
    });
  }

  function precio(numero) {
    var n = Number(numero);
    if (numero === null || numero === '' || !isFinite(n)) return '';
    n = Math.round(n);
    var signo = n < 0 ? '-' : '';
    return signo + '$' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function tieneCopiaLocal(sku) {
    if (!FORMA_SKU.test(sku)) return false;
    if (estado.fotosLocales === null) return true; // sin lista: se intenta la local y el onerror pasa a Drive
    return !!estado.fotosLocales[sku];
  }

  // La copia del repo manda; Drive queda de alternativa. Si el SKU no tiene copia local según la lista,
  // Drive pasa a ser la principal y la ruta local queda de alternativa, por si la lista está desactualizada.
  function armarFoto(sku, id, prefijo) {
    var hayLocal = tieneCopiaLocal(sku);
    var hayDrive = !!(id && FORMA_ID_DRIVE.test(id));
    if (!hayLocal && !hayDrive) return null;

    var localGrande = RAIZ + 'img/' + sku + '/' + prefijo + '-1400.jpg';
    var localPequena = RAIZ + 'img/' + sku + '/' + prefijo + '-700.jpg';

    if (hayLocal) {
      return {
        origen: 'local',
        grande: localGrande,
        pequena: localPequena,
        alternativaGrande: hayDrive ? DRIVE + id + '=w1400' : null,
        alternativaPequena: hayDrive ? DRIVE + id + '=w700' : null,
        localGrande: localGrande,
        localPequena: localPequena
      };
    }
    return {
      origen: 'drive',
      grande: DRIVE + id + '=w1400',
      pequena: DRIVE + id + '=w700',
      alternativaGrande: localGrande,
      alternativaPequena: localPequena,
      localGrande: localGrande,
      localPequena: localPequena
    };
  }

  function fotos(collar) {
    var sku = collar && collar.sku ? String(collar.sku).toUpperCase() : '';
    if (!sku) return { producto: null, modelo: null };
    return {
      producto: armarFoto(sku, collar.foto_producto_id, '01'),
      modelo: armarFoto(sku, collar.foto_modelo_id, 'modelo')
    };
  }

  VALSA.datos = {
    cargar: cargar,
    texto: texto,
    precio: precio,
    fotos: fotos,
    // Solo para las páginas de pruebas/: no usar desde el sitio.
    interno: {
      RAIZ: RAIZ,
      PESTANAS: PESTANAS,
      ENCABEZADOS: ENCABEZADOS,
      parsearCSV: parsearCSV,
      csvATabla: csvATabla,
      revisarTabla: revisarTabla,
      urlExportacion: urlExportacion,
      pedir: pedir,
      limpiarPrecio: limpiarPrecio
    }
  };
})();
