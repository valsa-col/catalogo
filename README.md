# catalogo

Catálogo provisional de **VALSA**, una marca colombiana de collares hechos a mano.

## Qué es

VALSA está construyendo su tienda en Shopify. Mientras se termina, este catálogo cumple esa función:
muestra los collares, deja armar un carrito y cierra el pedido por WhatsApp.

Es un sitio estático: HTML, CSS y JavaScript planos, sin framework, sin dependencias y sin backend. No se
publica el repo entero: `scripts/publicar.mjs` arma la carpeta `publico/` con lo que es público (ver
"Cómo se publica"). Todo el sitio está en español y los precios van en pesos colombianos (COP).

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
├── _headers         caché y encabezados de seguridad de Cloudflare Pages
├── 404.html         página de error para las rutas que no existen
├── scripts/
│   └── publicar.mjs arma publico/ para Cloudflare Pages (ver "Cómo se publica")
├── publico/         salida del build; no está en el repo (.gitignore)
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

El sitio se publica en **Cloudflare Pages**, en https://valsa-catalogo.pages.dev (el subdominio gratuito
de Pages; no hay dominio propio). El proyecto está conectado a la rama `main`: cada push a `main` vuelve
a correr el build y publica solo.

- **Comando de build:** `node scripts/publicar.mjs` (Node sin dependencias: no hay `package.json` ni npm).
- **Directorio de salida:** `publico`.
- **Rama de producción:** `main`.

`scripts/publicar.mjs` borra `publico/`, la vuelve a crear y copia solo esta lista blanca:

- las páginas de la raíz: `index.html`, `tienda.html`, `producto.html`, `coleccion.html`, `carrito.html`,
  las seis legales (`terminos.html`, `privacidad.html`, `garantia.html`, `retracto.html`, `pqr.html`,
  `cuidado-y-uso.html`) y `404.html`;
- `_headers`, `assets/` e `img/` enteras (sin ningún `.zip`);
- de `datos/`, solo `hoja.json`, `respaldo.json` y `fotos-locales.json`.

Después lee la hoja y escribe `sitemap.xml` (portada, tienda, cada colección y cada collar, con la fecha
del build) y `robots.txt`. El dominio de las dos sale de la constante `DOMINIO`, arriba del script.

**Queda fuera:** `docs/`, `pruebas/`, `datos/fuente/` (el Excel), `scripts/`, `README.md`, `.gitignore`,
`.gitattributes` y cualquier `.zip`. No se borran del repo: solo no se copian.

**Si algo falla, no se publica nada.** Si falta un archivo de la lista blanca o la hoja no responde, el
script termina con error y sin `publico/`, y Cloudflare deja en línea la versión anterior.

Para probarlo en local, desde la raíz del repo: `node scripts/publicar.mjs` y, para verlo,
`python3 -m http.server 8000 --directory publico`.

### Pasos en Cloudflare (para Antonio)

No hay dominio propio: todo se queda en el subdominio gratis de pages.dev, así que no se toca DNS, ni
certificados, ni SSL.

1. Crear la cuenta: entra a dash.cloudflare.com/sign-up y regístrate con el correo de VALSA. El plan Free
   es gratis y no pide tarjeta.
2. Abre el correo y confirma la cuenta, y entra al panel.
3. Menú de la izquierda: Workers & Pages, luego Create, luego la pestaña Pages, luego Connect to Git.
4. Autoriza GitHub si lo pide y elige el repo valsa-col/catalogo.
5. En "Set up builds and deployments": Framework preset = None. Build command = node scripts/publicar.mjs.
   Build output directory = publico. Deja la rama de producción en main.
6. Ponle al proyecto el nombre valsa-catalogo. El subdominio sale de ese nombre, así que tiene que ser
   exactamente ese para que el sitio quede en valsa-catalogo.pages.dev. Si Cloudflare avisa que ya está
   tomado, no elijas otro a la ligera: avísame, porque cambia la constante DOMINIO y hay que volver a
   generar el sitemap y el robots.
7. Save and Deploy y espera el primer build, que tarda un par de minutos.
8. Cuando termine, abre https://valsa-catalogo.pages.dev y comprueba que abre la portada.
9. De ahí en adelante, cada push a main vuelve a correr el build y publica solo. No hay nada más que
   configurar: el certificado de *.pages.dev lo pone Cloudflare.

No se usa GitHub Pages: su política no permite alojar una tienda.

## Commits

Los commits los hace Antonio, no Claude Code.
