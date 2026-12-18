# catalogo

Catálogo provisional de **VALSA**, una marca colombiana de collares hechos a mano.

## Qué es

VALSA está construyendo su tienda en Shopify. Mientras se termina, este catálogo cumple esa función:
muestra los collares, deja armar un carrito y cierra el pedido por WhatsApp.

Es un sitio estático: HTML, CSS y JavaScript planos, sin framework, sin paso de build, sin node y sin
backend. Lo que está en el repo es lo que se publica. Todo el sitio está en español y los precios van en
pesos colombianos (COP).

## Cómo funciona

1. **La hoja de Google es la fuente del contenido.** Productos, textos y colecciones viven en la hoja
   "VALSA catálogo" y la página los lee de ahí.
2. **El repo guarda una copia de respaldo.** Si la hoja no responde, la página usa la copia que está en
   `datos/`.
3. **El carrito se guarda en el navegador.** No hay cuentas ni servidor: las piezas elegidas quedan en
   el navegador de quien compra.
4. **El checkout es un mensaje de WhatsApp.** Al cerrar el pedido se arma un mensaje con las piezas y el
   total, y se envía por WhatsApp.

## Cómo se corre en local

Desde la raíz del repo:

```sh
python3 -m http.server 8000
```

y se abre <http://localhost:8000>. No hay que instalar nada.

## Cómo se actualiza el contenido

1. Se edita la hoja **"VALSA catálogo"**, que tiene tres pestañas: `PRODUCTOS`, `TEXTOS` y
   `COLECCIONES`.
   Enlace: <https://docs.google.com/spreadsheets/d/1ZSnsUowG0_ZiOiuTiUN-UqPirnrSxhrUgmWlW7w5oL0/edit>
2. Se recarga la página y el cambio se ve.

No hace falta tocar el repo para cambiar un producto, un texto o una colección.

El respaldo (`datos/respaldo.json`) se regenera abriendo `pruebas/generar-respaldo.html` con el sitio servido en local: descarga el archivo nuevo, que reemplaza al de `datos/`.

## Estructura de carpetas

```
catalogo/
├── README.md        este archivo
├── .gitignore
├── .gitattributes   guarda los CSV de pruebas/fixtures/ byte por byte
├── assets/
│   ├── MANIFIESTO-marca-y-fuentes.txt   qué es cada archivo de marca y de dónde salió
│   ├── css/         hojas de estilo del sitio
│   ├── js/
│   │   └── datos.js carga la hoja (o el respaldo), valida y deja todo en window.VALSA.datos
│   ├── marca/       logos, favicon, silueta de la balsa e iconos/ (SVG)
│   └── fuentes/     Gilda Display y DM Sans en woff2
├── datos/
│   ├── hoja.json           ID de la hoja de Google y gid de cada pestaña
│   ├── respaldo.json       copia congelada de las tres pestañas, en crudo
│   ├── fotos-locales.json  SKU que tienen sus 4 fotos en img/
│   └── fuente/
│       └── VALSA_catalogo_fuente.xlsx   copia del catálogo en Excel, tal como se recibió
├── docs/
│   └── referencia-diseno.md
├── pruebas/         páginas de prueba y mantenimiento, fuera del menú del sitio
│   ├── datos.html              casos de la capa de datos (?caso=sinhoja, ?caso=rotas, …)
│   ├── generar-respaldo.html   regenera datos/respaldo.json y datos/fotos-locales.json
│   └── fixtures/               CSV con filas rotas y pestañas mal armadas para las pruebas
└── img/
    └── LDC-XXX-NNN/  una carpeta por SKU, con 4 fotos:
                      01-1400.jpg, 01-700.jpg, modelo-1400.jpg y modelo-700.jpg
                      (las de 1400 miden 1400x1750; las de 700, 700x875)
```

### Carpetas

- `docs/`: documentación del catálogo.
  - `docs/referencia-diseno.md`: referencia de diseño extraída del tema de Shopify de VALSA
    (tokens, vistas, componentes, textos, móvil y archivos de marca). Manda sobre el diseño de
    cada sección.
- `img/`: fotos de producto, una carpeta por SKU con el nombre `LDC-XXX-NNN`. No se renombran ni se
  reordenan a mano.
- `assets/`: lo que usa la página. `css/` y `js/` para el código; `marca/` y `fuentes/` para los
  archivos de marca, descritos en `assets/MANIFIESTO-marca-y-fuentes.txt`.
- `datos/`: la copia de respaldo del contenido (`respaldo.json`), los datos para encontrar la hoja
  (`hoja.json`) y la lista de fotos que están en el repo (`fotos-locales.json`). `datos/fuente/` guarda el
  Excel original del catálogo.
  Las fotos del repo mandan: Drive (los ids de la hoja) se usa solo para los SKU que no están en
  `fotos-locales.json`, y cada una queda de respaldo de la otra si no carga.
- `pruebas/`: páginas para probar la capa de datos y regenerar el respaldo. No forman parte del sitio.
- `README.md`: este archivo.

## Referencia de diseño

[`docs/referencia-diseno.md`](docs/referencia-diseno.md) es la fuente de verdad visual del catálogo. Se
sacó del tema de Shopify de VALSA y es el documento que manda para colores, tipografías, componentes y
textos. Sus secciones:

1. Tokens: paleta, tipografías, escala de texto, espaciado, radios y sombras, movimiento.
2. Vistas, sección por sección: cabecera, pie, home, tienda, ficha de producto, carrito lateral.
3. Componentes: botones, tarjeta de producto, insignias, filtros, galería, paneles laterales, campos,
   aviso flotante de WhatsApp.
4. Textos y tono.
5. Móvil: puntos de quiebre y comportamiento en pantalla pequeña.
6. Archivos a copiar al repo del catálogo: fuentes, marca e iconos.
7. Qué no se replica.
8. Notas y contradicciones encontradas en el tema.

Si algo del sitio no coincide con ese documento, el documento tiene la razón.

## Páginas del sitio

Estas son las páginas que va a tener el sitio. **Todavía no existen**: se crean en las secciones
siguientes del trabajo.

- `index.html`: inicio.
- `tienda.html`: rejilla de productos con filtros.
- `producto.html`: ficha de un producto; lee el SKU de la dirección (`producto.html?sku=LDC-XXX-NNN`).
- `carrito.html`: carrito de respaldo para cuando el navegador no tiene JavaScript.
- Páginas de contenido y legales.

## Cómo se publica

El sitio se publica en **Cloudflare Pages**, conectado a la rama `main` de este repo: lo que entra a
`main` se publica tal cual, sin paso de build.

No se usa GitHub Pages: su política no permite alojar una tienda.

## Commits

Los commits los hace Antonio, no Claude Code.
