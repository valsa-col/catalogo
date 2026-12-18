# Referencia de diseño del catálogo VALSA

Este documento manda de aquí en adelante. Recoge los valores y la estructura del tema de Shopify de
VALSA para que el catálogo estático se vea igual, sin tener que volver al tema en cada sección.

- **Fuente:** la carpeta local del tema, `C:\Users\anton\OneDrive\Documentos\GitHub\valsa-theme`
  (rama `main`, commit `fab674b`). Se leyó y no se modificó.
- **Cómo leer las referencias:** cada dato lleva entre paréntesis el archivo del tema de donde sale,
  con la ruta relativa a la raíz del tema. Cuando hay número de línea, es el de ese commit.
- **Unidades:** el tema escribe las medidas en `rem`. Aquí van también en px, con 1rem = 16px.
- **Lo que no está en el tema** se dice explícitamente, junto con dónde se buscó.

---

## 1. Tokens

Todos los tokens viven en `assets/valsa-tokens.css`, en el `:root`. Ningún otro archivo del tema
escribe un hex de color, salvo la bandera de Colombia (`assets/icon-flag-co.svg`) y los archivos de
logo.

### 1.1 Paleta

#### Los cuatro colores de marca (guía de marca v1.1, "Arcilla y oliva")

| Variable | Hex | Para qué se usa | Fuente |
|---|---|---|---|
| `--clay` (arcilla) | `#653024` | Marca y cajas: cabecera, botones, barra inferior del pie, chips de filtro activos, insignia "Agotado", loader. También el texto principal sobre fondos claros. | (assets/valsa-tokens.css:46) |
| `--olive-mineral` (oliva mineral) | `#b9b77f` | Tarjetas de familias de la home, texto y enlaces del bloque del pie, cuadro del color "oliva". En la v1.1 es el fondo de página (ver 1.1.3). | (assets/valsa-tokens.css:47) |
| `--arena` | `#c09c83` | Superficies secundarias (`.surface-light`): franja del pie, bloque "VALSA viene de balsa" de la home, newsletter, "Completa tu look", panel del menú desplegable. | (assets/valsa-tokens.css:48) |
| `--rose-te` (rosa té) | `#dca8b5` | Cuadro del color "rosado", subrayado y borde de los iconos sociales al pasar el mouse en el pie. En la v1.1 es el acento (ver 1.1.3). | (assets/valsa-tokens.css:49) |

#### Derivados y colores fuera de la paleta

| Variable | Hex | Para qué se usa | Fuente |
|---|---|---|---|
| `--clay-soft` | `#703629` | Hover de las cajas de arcilla (botones, iconos de la cabecera, chips). | (assets/valsa-tokens.css:52) |
| `--olive-mineral-soft` | `#cecda1` | Campos, bordes y hover sobre oliva, en la variante v1.1. | (assets/valsa-tokens.css:53) |
| `--arena-soft` | `#d1b4a0` | Separa bloques: pie del carrito, campo del newsletter, hover del menú desplegable y del botón "Ver la colección". Color de respaldo de un cuadro de color sin token. | (assets/valsa-tokens.css:54) |
| `--rose-te-soft` | `#ecc2cc` | Campos y hover sobre rosa, en la variante de prueba (la activa). | (assets/valsa-tokens.css:55) |
| `--clay-text` | `#55281e` | Excepción de pantalla: arcilla oscurecida para texto pequeño sobre arena (4.87:1). También la balsa de la franja del pie y el hover del botón de quitar del carrito. | (assets/valsa-tokens.css:57) |
| `--paper-foto` | `#f4eab9` | Papel sobre el que se fotografían los collares. Va solo detrás de las fotos: tarjetas, galería, miniaturas del carrito, portadas. No es un color de marca. | (assets/valsa-tokens.css:59) |
| `--color-destructive` | `#770005` | Mensajes de error: formulario de producto y newsletter. | (assets/valsa-tokens.css:86) |

#### Papeles de página y acento: prueba activa y variante

El tema tiene dos juegos de valores para tres papeles. Se cambian solo en el archivo de tokens
(assets/valsa-tokens.css:61-68):

| Papel | **Activo hoy: prueba con rosa al fondo** | Variante v1.1: oliva al fondo |
|---|---|---|
| `--page`: fondo de página y texto sobre arcilla | `var(--rose-te)` = `#dca8b5` | `var(--olive-mineral)` = `#b9b77f` |
| `--page-soft`: campos y hover de iconos sobre la página | `var(--rose-te-soft)` = `#ecc2cc` | `var(--olive-mineral-soft)` = `#cecda1` |
| `--accent`: rellenos con texto arcilla; hovers y detalles sobre arcilla | `var(--olive-mineral)` = `#b9b77f` | `var(--rose-te)` = `#dca8b5` |

- **Activo hoy:** la prueba, con el rosa té de fondo y el oliva de acento. El comentario del archivo
  la fecha el 16 de diciembre (assets/valsa-tokens.css:61-68).
- **Elección:** este documento no elige entre las dos. Se decide antes de escribir la primera
  sección del catálogo.
- **Cambio de variante:** solo se cambian esos tres valores. Los componentes usan los papeles,
  nunca `--olive-mineral` ni `--rose-te` directamente.
- **Excepciones que no cambian con la variante:** las tarjetas de familias, el pie y los cuadros de
  color usan los colores de marca a propósito.

#### Texto por superficie

| Variable | Valor en `:root` (página) | En `.surface-dark` (arcilla) | En `.surface-light` (arena) | Fuente |
|---|---|---|---|---|
| `--ink`: texto | `--clay` | `--on-clay` | `--clay-text` | (assets/valsa-tokens.css:74, 249-265) |
| `--ink-subtle`: texto secundario | `--clay` (sólido, igual que el texto) | `--on-clay` | `--clay-text` | (assets/valsa-tokens.css:77) |
| `--on-clay`: texto sobre arcilla | `var(--page)` | — | — | (assets/valsa-tokens.css:78) |

- **Texto secundario:** sobre la página va en arcilla sólida. La jerarquía se marca con el tamaño
  y el peso, no con transparencias (assets/valsa-tokens.css:75-77).
- **El acento como texto:** solo se lee sobre arcilla. Sobre la página o sobre el papel de foto no
  sirve como texto (assets/valsa-tokens.css:66-67).

#### Roles semánticos: bordes, campos y foco

| Variable | Valor | Uso | Fuente |
|---|---|---|---|
| `--color-background` | `var(--page)` | Fondo del `body` y de los paneles laterales | (assets/valsa-tokens.css:81) |
| `--color-foreground` | `var(--clay)` | Texto del `body` | (assets/valsa-tokens.css:82) |
| `--color-secondary` | `var(--page-soft)` | Hover de botón de icono sobre superficies claras | (assets/valsa-tokens.css:83) |
| `--color-border` | arcilla al 18 % (`color-mix`) | Bordes y filetes | (assets/valsa-tokens.css:87) |
| `--color-input` | arcilla al 25 % | Borde de campos y del botón "Filtros" | (assets/valsa-tokens.css:88) |
| `--color-ring` | `var(--clay)` | Anillo de foco: 2px sólido con 2px de separación (critical.css:104-107). Sobre arcilla es `--on-clay`. | (assets/valsa-tokens.css:89) |
| `--color-overlay` | negro al 80 % | Fondo detrás de los paneles laterales | (assets/valsa-tokens.css:189) |

#### Contrastes que documenta el tema

Las cifras salen de los comentarios de assets/valsa-tokens.css. El tema las mide con
`scripts/contraste.mjs`.

- **Pares que pasan:** arcilla sobre oliva 5.07:1, arcilla sobre rosa 5.15:1, arcilla sobre papel
  de foto 8.65:1, `--clay-text` sobre arena 4.87:1 y destructivo sobre oliva 5.68:1.
- **Arcilla sobre arena da 4.16:1:** solo sirve para texto grande.
- **Pares que no sirven para texto:** rosa sobre oliva 1.02, rosa sobre arena 1.24, rosa sobre
  papel 1.68 y oliva sobre papel 1.71.

### 1.2 Tipografías

| Familia | Pesos disponibles | Archivos | Uso | Fuente |
|---|---|---|---|---|
| **Gilda Display** (`--font-display`, respaldo `serif`) | Solo 400. El tema prohíbe darle más peso; si un título necesita presencia, se sube el tamaño. | `assets/gilda-display-latin.woff2` (20 KB) y `assets/gilda-display-latin-ext.woff2` (13 KB) | Todos los `h1`, `h2` y `h3`, enlaces del menú móvil, título de la línea del carrito, total del carrito | (assets/valsa-tokens.css:11-26, 91-92; assets/critical.css:50-55) |
| **DM Sans** (`--font-sans`, respaldo `sans-serif`) | 400 y 500, en un solo archivo variable (`font-weight: 400 500`). El 500 es `--font-weight-medium` y es solo para DM Sans. | `assets/dm-sans-latin.woff2` (62 KB) y `assets/dm-sans-latin-ext.woff2` (31 KB) | Texto, botones, etiquetas, sobretítulos, precios, campos | (assets/valsa-tokens.css:27-42, 93-95; assets/critical.css:30) |

- **Origen de los archivos:** los woff2 están dentro del tema. Son las mismas familias, pesos y
  subconjuntos que el sitio de referencia carga de Google Fonts. Licencia SIL OFL 1.1
  (`FONTS-LICENSE.md` en la raíz del tema; assets/valsa-tokens.css:7-10).
- **Subconjuntos:** cada familia trae un archivo `latin` y uno `latin-ext`, separados por
  `unicode-range`. Las dos usan `font-display: swap`.
- **Carga:** solo se precarga Gilda Display `latin`. DM Sans no se precarga porque competía con la
  foto del hero en móvil (snippets/head-styles.liquid).
- **Sobretítulo (`.tagline`):** DM Sans 500, mayúsculas, 0.72rem (11.5px) y tracking 0.42em
  (assets/valsa-tokens.css:240-246).
  - Se usa encima de los títulos: "Seis familias", la familia en la ficha, las leyendas del panel
    de filtros y los encabezados de columna del pie.
- **Insignias:** DM Sans, 0.65rem (10.4px), mayúsculas y tracking 0.18em (assets/base.css:845-853).
- **Botones:** DM Sans, 14px. Los de la ficha, el carrito y los filtros van en 500; el del newsletter
  va en 400. El tracking es 0.025em en los botones rellenos (assets/base.css).

### 1.3 Escala de texto e interlineado

| Variable | Tamaño | Interlineado (variable `--text-*--line-height`) | Uso visto en el tema |
|---|---|---|---|
| `--text-2xs` | 0.65rem · 10.4px | — (sin variable; las insignias no fijan interlineado, el contador usa `line-height: 1`) | Insignias, contador del carrito |
| `--text-xs` | 0.75rem · 12px | 16px (`calc(1 / 0.75)`) | Meta de tarjeta, SKU, nota de envío, chips, barra inferior del pie |
| `--text-sm` | 0.875rem · 14px | 20px | Enlaces de nav, botones, precio en tarjeta, cuerpo del pie, campos |
| `--text-base` | 1rem · 16px | 24px | Definido, sin uso explícito (el cuerpo hereda 16px del navegador) |
| `--text-lg` | 1.125rem · 18px | 28px | Título de tarjeta, precio en la ficha, enlaces del menú móvil |
| `--text-xl` | 1.25rem · 20px | 28px | Definido, sin uso |
| `--text-2xl` | 1.5rem · 24px | 32px | Nombre de familia, título de panel lateral, total del carrito, newsletter (móvil) |
| `--text-3xl` | 1.875rem · 30px | 36px | Títulos de sección en móvil |
| `--text-4xl` | 2.25rem · 36px | 40px | Títulos de sección desde 640px; título de la ficha en móvil |
| `--text-5xl` | 3rem · 48px | 1 | Título de la ficha desde 640px |
| `--text-7xl` | 4.5rem · 72px | 1 | Título del hero de `/coleccion` desde 640px |

(assets/valsa-tokens.css:97-131)

- **Interlineados sueltos:** `--leading-none` 1 (sin uso), `--leading-snug` 1.375 (título de "La
  del collar") y `--leading-relaxed` 1.625 (párrafos largos y descripciones).
- **Trackings:**
  - `--tracking-wide` 0.025em (nav, botones);
  - `--tracking-badge` 0.18em;
  - `--tagline-size` 0.72rem y `--tracking-tagline` 0.42em;
  - `--tracking-tight` -0.025em y `--tracking-wordmark` 0.22em, definidos pero sin uso.
- **Tokens definidos sin uso en el tema:** `--text-hero-mobile` (2.6rem) y `--wordmark-scale`
  (1.35em). El hero ya no pinta texto: su título es el logo en SVG (sections/hero.liquid).

### 1.4 Espaciado y contenedores

**Escala de espaciado:** sigue los pasos de Tailwind, donde 1 = 0.25rem = 4px
(assets/valsa-tokens.css:133-156).

| Variable | px | Variable | px | Variable | px |
|---|---|---|---|---|---|
| `--space-0-5` | 2 | `--space-4` | 16 | `--space-14` | 56 |
| `--space-1` | 4 | `--space-5` | 20 | `--space-16` | 64 |
| `--space-1-5` | 6 | `--space-6` | 24 | `--space-20` | 80 |
| `--space-2` | 8 | `--space-7` | 28 | `--space-24` | 96 |
| `--space-2-5` | 10 | `--space-8` | 32 | `--space-28` | 112 |
| `--space-3` | 12 | `--space-9` | 36 | `--space-36` | 144 |
| `--space-3-5` | 14 | `--space-10` | 40 | `--space-40` | 160 |
| | | `--space-12` | 48 | `--space-72` | 288 (sin uso) |

**Contenedores:**

| Variable | Ancho máximo | Uso | Fuente |
|---|---|---|---|
| `--container-6xl` = `--page-width` | 72rem · 1152px | Cabecera, pie, rejillas, ficha | (assets/valsa-tokens.css:159, 165) |
| `--container-2xl` | 42rem · 672px | "La del collar", hero de `/coleccion` | (assets/valsa-tokens.css:160) |
| `--container-xl` | 36rem · 576px | Base de la columna de páginas legales (528px) | (assets/valsa-tokens.css:161) |
| `--container-band` | 30rem · 480px | "VALSA viene de balsa" | (assets/valsa-tokens.css:162) |
| `--container-md` | 28rem · 448px | Newsletter, ancho del carrito lateral | (assets/valsa-tokens.css:163) |
| `--container-xs` | 20rem · 320px | Definido sin uso (el texto del pie escribe 20rem a mano) | (assets/valsa-tokens.css:164) |
| `--panel-width` | 23.75rem · 380px | Panel de filtros desde 640px | (assets/valsa-tokens.css:167) |
| `--touch-target` | 2.75rem · 44px | Área táctil mínima de botones de icono | (assets/valsa-tokens.css:166) |

**Márgenes laterales:**

- **Secciones:** usan `--section-margin` (24px a cada lado de la columna de 1152px).
- **Cabecera y pie:** usan `--page-margin` (16px dentro de la fila de 1152px)
  (assets/valsa-tokens.css:168-169).
- **Contenedor de sección (`.container`):** es una rejilla de tres columnas; los hijos van en la
  central (assets/critical.css:131-169).
  - La columna central mide `min(ancho máximo, 100% − 48px)`.
  - `.container--2xl`, `--xl`, `--band` y `--md` angostan esa columna.
  - Un hijo con `.full-width` ocupa todo el ancho.
  - `.container--center` centra el texto.
- **Fila de cabecera y pie (`.page-width`):** máximo 1152px, centrada, con 16px de relleno lateral
  (assets/critical.css:118-123).

**Alturas del logo**, desde móvil (assets/valsa-tokens.css:176-177, 230-235):

- **Cabecera:** `--header-logo-height`, 32px en móvil y 40px desde 640px.
- **Pie:** `--footer-logo-height`, 44px en móvil y 56px desde 640px.

### 1.5 Radios y sombras

**Radios** (assets/valsa-tokens.css:179-184). El diseño es cuadrado por defecto.

| Variable | Valor | Uso |
|---|---|---|
| `--radius` | 0.625rem · 10px | Valor base de referencia, no se aplica solo |
| `--radius-none` | 0 | Definido sin uso (el reset ya pone 0) |
| `--radius-sm` | 6px | Fotos de producto (tarjeta, galería), miniaturas del carrito |
| `--radius-md` | 8px | Botones: agregar, ir a pagar, filtros, botón de tarjeta, "Ver la colección", "Ver {familia}", quitar del carrito |
| `--radius-full` | 9999px | Botones de icono, contador del carrito, iconos sociales, WhatsApp, flechas y puntos de la galería |

**Sombras** (assets/valsa-tokens.css:186-188, 210). El diseño es plano.

| Variable | Valor | Uso |
|---|---|---|
| `--shadow-sm` | `0 1px 3px 0 rgb(0 0 0 / .1), 0 1px 2px -1px rgb(0 0 0 / .1)` | Botón de agregar de la ficha, "Ir a pagar", botones de contorno de `/coleccion` y del carrito vacío, panel del menú desplegable |
| `--shadow-elevated` | `0 14px 34px -12px` arcilla al 45 % | Botón flotante de WhatsApp |
| `--shadow-lg` | `0 10px 15px -3px rgb(0 0 0 / .1), 0 4px 6px -4px rgb(0 0 0 / .1)` | Hoja de los paneles laterales (filtros, carrito) |

### 1.6 Movimiento

**Curvas** (assets/valsa-tokens.css:213-214):

- `--ease-out-soft`: `cubic-bezier(0.22, 1, 0.36, 1)`. Es la curva de marca y va en casi todo.
- `--ease-standard`: `cubic-bezier(0.4, 0, 0.2, 1)`. Va en la salida del loader y en el cierre de
  los paneles.

| Variable | Duración | Qué se mueve | Fuente |
|---|---|---|---|
| `--duration-hover` | 200ms | Color, fondo, borde y subrayado al pasar el mouse; giro de 180° de la flecha de los desplegables; escala 1.05 del botón de WhatsApp | (assets/valsa-tokens.css:215; assets/base.css) |
| `--duration-reveal` + `--reveal-distance` | 900ms, 26px | Bloques que suben 26px y aparecen (opacidad 0 → 1) la primera vez que entran en pantalla | (assets/valsa-tokens.css:220-221; assets/base.css:481-488) |
| Escalonado del reveal | 60, 70 u 80ms por bloque | Los bloques de una sección que entran juntos arrancan uno tras otro; el retraso deja de crecer después del sexto | (assets/valsa-motion.js) |
| `--duration-appear` / `--duration-appear-settle` + `--appear-scale` | 1100ms / 1300ms, 1.04 | Portadas de `/coleccion`: el marco aparece y la foto pasa de 1.04 a 1, sin subir | (assets/valsa-tokens.css:222-224) |
| `--duration-card-swap` | 900ms | Segunda foto de la tarjeta, que entra con un fundido sobre la primera | (assets/valsa-tokens.css:225) |
| `--duration-hero-parallax` + `--hero-zoom` | 1600ms, 1.12 | Foto del hero: escala fija de 1.12 y desplazamiento hacia abajo de `min(scroll, 700) × 0.18` px, suavizado en 1.6s | (assets/valsa-tokens.css:226-227; assets/valsa-motion.js) |
| `--duration-panel-in` / `--duration-panel-out` | 500ms / 300ms | Paneles laterales: la hoja entra desde la derecha (curva de marca) y el fondo aparece | (assets/valsa-tokens.css:218-219) |
| `--duration-viewer-zoom` | 250ms | Zoom con clic en el visor de fotos | (assets/valsa-tokens.css:217) |
| `--duration-loader-out` | 700ms | Fundido de salida del loader | (assets/valsa-tokens.css:216) |
| Animación `rock` | 4.5s, infinita | Balsa del loader: se mece entre −5° y 5° y sube 6px | (assets/base.css:514-522, 570-575) |

- **El loader:**
  - **Cuándo sale:** una vez por sesión del navegador, sobre arcilla, con la balsa en el color de
    acento y la palabra "Valsa".
  - **Cuándo se va:** a los 2.1s o con la primera rueda, toque o tecla (assets/valsa-loader.js).
  - **Red de seguridad:** a los 6s desaparece aunque el script no corra (assets/base.css:561).
- **Reglas:**
  - Solo se animan `transform` y `opacity`.
  - El estado oculto del reveal lo pone el JS, nunca el CSS de base.
  - Lo que ya está en pantalla al cargar no se anima (assets/valsa-motion.js).
- **Con `prefers-reduced-motion: reduce`:** todo aparece de una vez. No hay parallax, zoom,
  transición de paneles ni fundido de la tarjeta, y la balsa del loader no se mece (assets/base.css).

---

## 2. Vistas, sección por sección

### 2.1 Cabecera (sections/header.liquid; assets/base.css:97-342)

**Comportamiento general**

- **Fija arriba:** `position: sticky; top: 0`, z-index 50 (assets/critical.css:181-185).
- **Superficie:** arcilla, con el texto en `--on-clay` y el foco en `--on-clay`. La separa de la
  página un borde inferior de 1px en `--on-clay` al 15 %.
- **Fila interna:** `.page-width` en flex, con los elementos repartidos a los extremos y 12px de
  relleno arriba y abajo.

**Orden de izquierda a derecha**

1. **Logo:** el wordmark `valsa-wordmark-rosa-v11.svg` (380 × 94, proporción 4.04:1), con 32px de
   alto en móvil y 40px desde 640px.
   - Enlaza a la home con la etiqueta "VALSA, ir al inicio".
2. **Navegación** (`.site-nav`): oculta por debajo de 640px y en flex desde 640px, con 32px entre
   enlaces.
   - **Enlaces:** 14px con tracking 0.025em; hover en `--accent`.
   - **Ítem con hijos** ("Colecciones"): un botón de 40px de alto con una flecha de 16px que gira
     180° al abrir.
   - **Panel del desplegable:** cuelga del borde de la cabecera y no empuja la página.
     - Fondo arena, borde `--color-border` sin borde superior, `--shadow-sm` y 8px de relleno
       vertical.
     - Los enlaces van en `--clay-text`, a 14px, con relleno de 8 × 16px.
     - Hover: fondo `--arena-soft`. La página actual va subrayada.
   - **Cómo se abre:** al pasar el mouse (solo con puntero fino) o con clic. Se cierra al salir, con
     Esc o con clic fuera, con 150ms de gracia (assets/valsa-nav.js).
   - **Contenido:** sale del menú `main-menu` del admin: "Tienda" y "Colecciones", con las seis
     colecciones como hijos. Esos textos no están en el tema: son del admin (AGENTS.md del tema).
3. **Acciones** (`.site-header__actions`, 4px de separación):
   - **Nota de moneda:** la bandera de Colombia (20 × 14) y "COP", con
     `title="Precios en pesos colombianos"`.
     - No es interactiva: no tiene hover ni entra en el orden de tabulación.
     - Por debajo de 640px solo se ve la bandera; "COP" queda para lectores de pantalla.
   - **Cuenta** (`icon-user.svg`): solo si la tienda tiene cuentas de clientes.
   - **Carrito** (`icon-bag.svg`), con su contador cuando hay piezas.
     - El contador es un círculo de 18px en `--accent` con texto arcilla de 10.4px en 500.
     - Va en la esquina superior derecha, desplazado 2px hacia afuera.
   - **Menú móvil** (`icon-menu.svg`, que pasa a `icon-close.svg` cuando está abierto): solo por
     debajo de 640px.

**Menú móvil** (por debajo de 640px)

- **Mecanismo:** un `<details>` nativo, así que funciona sin JS.
- **Panel:** cuelga a todo el ancho bajo la cabecera, en arcilla, con un borde superior al 15 % y
  16px de relleno.
- **Enlaces:** Gilda Display de 18px, con 12px de relleno vertical.
- **"Colecciones":** se abre como acordeón. Los hijos van en DM Sans de 14px, con 16px de sangría y
  8px de relleno vertical.

### 2.2 Pie (sections/footer.liquid; sections/footer-group.json; assets/base.css:344-449)

**De arriba abajo**

1. **Franja de arena** (`.site-footer__band`): 64px de alto.
   - Lleva centrada una balsa decorativa de 25.6 × 16px en `--clay-text` al 28 %.
   - En la ficha de producto la franja sale sin balsa, porque esa página ya termina con el divisor
     de la balsa.
2. **Bloque de enlaces** (`.site-footer__grid`, dentro de `.page-width`):
   - **Superficie:** arcilla, con el texto en `--olive-mineral`, el color de marca y no el papel.
     Así se ve igual con cualquier variante de página.
   - **Medidas:** 64px de relleno vertical y 48px de separación.
   - **Columnas:** 1 en móvil, 2 desde 640px y 4 desde 1024px.
   - **Orden de los bloques** (sections/footer-group.json):
     1. **Marca:**
        - El lockup horizontal `valsa-lockup-horizontal-oliva-v11.svg` (689 × 185, proporción
          3.73:1), con 44px de alto en móvil y 56px desde 640px. Según el comentario del Liquid,
          el lockup ya trae el lema "Joyería hecha a mano".
        - Debajo, el texto "Collares hechos a mano en Colombia, uno por uno." a 14px, con
          interlineado relajado y 320px de ancho máximo.
        - Luego los iconos sociales: círculos con borde de 1px en el color del texto al 25 %,
          8px de relleno e icono de 16px. En hover, el borde y el icono pasan a rosa té.
     2. **"Ayuda":** el menú `ayuda` del admin.
     3. **"Legal":** el menú `legal` del admin, que incluye la SIC con su URL externa.
     4. **"Tienda":** el texto "Precios en pesos colombianos." y la línea de envío (ver 4.2).
   - **Encabezados de columna:** usan el estilo `.tagline`.
   - **Enlaces:** 14px, separados 12px. En hover se subrayan en rosa té, con 4px de separación.
     Los externos (URL con `://` de otro dominio) abren en pestaña nueva.
3. **Barra inferior** (`.site-footer__bottom`): arcilla, texto `--on-clay` de 12px, centrado.
   - **Medidas:** relleno de 24 × 16px y un borde superior de 1px en oliva al 30 %.
   - **Contenido:** "© {año} {razón social} · NIT {nit} · {ciudad}". Hoy la razón social es "VALSA",
     el NIT está vacío y la ciudad es "Colombia" (sections/footer-group.json).

- **Contenido de los menús:** los enlaces de "Ayuda" y "Legal" no están en el tema. Viven en el
  admin de Shopify.
- **Iconos sociales:** solo se pintan si están llenos los ajustes globales de Instagram, WhatsApp o
  correo. Hoy ninguno tiene valor en config/settings_data.json.

### 2.3 Home (templates/index.json)

El orden es el de `"order"` en templates/index.json.

**1. Hero** (sections/hero.liquid, snippets/hero-image.liquid, snippets/hero-lockup.liquid;
assets/base.css:586-636)

- **Caja:** raíz propia `.hero surface-dark` (arcilla), de `100svh` de alto como mínimo.
  - El contenido va centrado en ambos ejes, con 24px de margen lateral.
- **Foto de fondo:** ocupa todo, recortada con `object-fit: cover`, al 40 % de opacidad.
  - Tiene la escala de 1.12 y el parallax (ver 1.6).
  - Encima va un velo radial de arcilla al 50 % en el centro, 39 % al 55 % y 17.5 % en el borde.
  - **Qué foto es:** la del ajuste global "Portada". Hoy es `coral_portada.png`, un archivo
    subido al admin que no está en el tema (config/settings_data.json). Sin ese ajuste, se usa la
    primera foto del producto más antiguo.
  - En móvil se sirve el archivo de 750px (snippets/hero-image.liquid).
- **Título (`h1`):** es el lockup vertical completo, `valsa-lockup-vertical-rosa-balsa-oliva-v11.svg`
  (letras rosa, balsa oliva), de 379 × 297 y `max-width: 100%`.
  - Su `alt` es "VALSA, accesorios hechos a mano".
  - No hay más texto, botón ni indicador de scroll.
- **En los dos tamaños:** se comporta igual en escritorio y en móvil. Solo cambia el tamaño de
  archivo de la foto.

**2. "VALSA viene de balsa"** (sections/brand-story.liquid; assets/base.css:1929-1958)

- **Superficie:** en la home es arena (`surface: light` en templates/index.json); la sección viene
  en arcilla por defecto.
- **Caja:** contenedor de 480px, centrado, con 48px de relleno vertical (64px desde 640px).
- **Contenido, en orden:**
  - una balsa de 40 × 24px, en el color del texto al 70 %;
  - el título `h2` de 30px (36px desde 640px), 16px más abajo;
  - el párrafo con interlineado relajado, 16px más abajo.

**3. Familias** (sections/families.liquid; assets/base.css:665-760)

- **Caja:** fondo de página, con 64px de relleno vertical (96px desde 640px).
- **Cabecera centrada:** el sobretítulo "Seis familias" y el `h2` "Cada una tiene su ritmo", de 30px
  (36px desde 640px), con 40px de aire debajo.
- **Rejilla:** 2 columnas en móvil y 3 desde 1024px (3 × 2), con 12px de separación.
- **Tarjeta:**
  - **Caja:** fondo `--olive-mineral` (fijo, no el papel de acento) con borde de 1px en arcilla al
    12 %; en hover el borde pasa a arcilla.
  - **Foto:** cuadrada (1:1, es la única excepción a la regla de 4:5), sobre papel de foto.
  - **Cuerpo:** 12px de relleno (16px desde 640px), con el nombre en `h3` Gilda de 24px arcilla y
    la frase a 14px arcilla.
  - **Sin foto:** la tarjeta muestra solo el nombre.
  - **Enlace:** lleva a la colección de la familia.
- **Las seis familias, en orden** (templates/index.json): Coral, Cobra, Huerta, Sistema Solar,
  Elemento y Recuerdos. Sus frases están en 4.2.

**4. "La del collar"** (sections/collection-intro.liquid; assets/base.css:638-663)

- **Superficie:** en la home es arcilla (`surface: dark`); la sección viene en arena por defecto.
- **Caja:** contenedor de 672px, centrado, con 80px de relleno vertical (112px desde 640px).
- **Contenido, en orden:**
  - el sobretítulo: sobre arcilla toma el color del texto, que es el de la página;
  - el `h2` de 30px (36px desde 640px), con interlineado de 1.375;
  - el párrafo relajado;
  - el divisor de la balsa, 40px más abajo.
- **Divisor:** una línea, la balsa y otra línea, en el color del texto (snippets/divider.liquid;
  assets/base.css:524-546).
  - Cada línea mide 64px (112px desde 640px), con 1px de grosor y 25 % de opacidad.
  - La balsa mide 32 × 20px.

**5. Newsletter** (sections/newsletter.liquid; assets/base.css:1960-2045)

- **Superficie:** siempre arena.
- **Caja:** contenedor de 448px, centrado, con 64px de relleno vertical (80px desde 640px).
- **Contenido:** el `h2` de 24px (30px desde 640px) y el texto de 14px.
- **Formulario:** el campo de correo y el botón "Quiero saber", apilados en móvil y en fila desde
  640px, con 12px de separación.
  - Debajo va el aviso legal de 12px, con sus enlaces subrayados.

La sección `featured-collection` existe en el tema, pero no está en la home (sections/featured-collection.liquid).

### 2.4 Tienda (templates/collection.json; sections/main-collection.liquid; assets/base.css:924-1232)

**Orden de la página**

1. **Barra** (`.tienda__bar`): fondo de página, 56px de relleno arriba y 24px abajo, y un borde
   inferior de `--color-border` al 50 %.
   - **Botón "Filtros":** es lo primero que se ve; no hay banner ni título visible.
     - El `h1` con el nombre de la colección y el conteo quedan solo para lectores de pantalla.
     - El conteo ("46 collares hechos a mano · precios en COP") se anuncia en cada cambio.
     - Junto al texto, el botón lleva una insignia con el número de filtros activos.
   - **Chips de los filtros activos:** debajo del botón, 16px más abajo, con 8px entre chips.
     - Cada chip es un recuadro en arcilla con texto `--on-clay` de 12px y una ×.
2. **Resultados** (`.tienda__results`): 48px de relleno vertical.
   - **Rejilla:** 2 columnas en móvil, 3 desde 640px y 4 desde 1024px, con 16px entre columnas y
     40px entre filas.
   - **Orden y paginación:** de la más nueva a la más vieja, sin paginación. El tema carga hasta 50
     productos.
   - **Estado vacío:** centrado, con 80px de relleno vertical.
     - El texto es "No encontramos collares con esos filtros. Prueba quitando alguno." y debajo va
       el botón de contorno "Limpiar filtros".
3. **Panel de filtros:** el panel lateral de la sección 3.7, con el título "Filtros".
   - **Grupos, en orden:**
     - **Familia:** solo en la colección `tienda`. Son seis casillas, en 2 columnas.
     - **Color:** una casilla por cada etiqueta `color:` que haya, cada una con su cuadro de color.
     - **Precio:** los campos mínimo "a" máximo, con el rango real debajo
       (por ejemplo "$80.000 – $100.000").
     - **Ordenar:** un desplegable con "novedad", "precio: menor a mayor" y "precio: mayor a menor".
   - **Pie del panel:** "Limpiar" (contorno) y "Ver N resultados" (relleno, ocupa el resto).

**Comportamiento**

- **Filtrado:** el filtro vive en la URL (`familia`, `color`, `min`, `max`, `orden`). Filtra y ordena
  las tarjetas sin recargar y reescribe la URL sin crear historial (assets/valsa-tienda.js).
- **Cómo se combinan:** dentro de una categoría los valores se suman (Coral o Cobra); entre
  categorías se cruzan (familia y color y precio). El precio cuenta como un solo filtro.

### 2.5 Ficha de producto (templates/product.json)

**1. Producto** (sections/main-product.liquid; assets/base.css:1365-1698)

- **Caja:** fondo de página, con 40px de relleno vertical (56px desde 640px).
- **Rejilla:** una columna hasta 1024px y dos columnas iguales desde ahí, con 40px de separación.
  A la izquierda va la galería y a la derecha la información.
- **Galería:** ver 3.6.
- **Columna de información, en orden:**
  1. **Sobretítulo:** la familia (de la etiqueta `familia:`).
  2. **Título `h1`:** 36px en móvil y 48px desde 640px, a 12px del sobretítulo.
  3. **Precio:** 18px, con "COP" al final ("$80.000 COP").
  4. **SKU:** 12px, si existe ("SKU: …").
  5. **Colores:** 14px. Dice "Colores:" seguido de la lista en minúscula con mayúscula inicial
     (`text-transform: capitalize`).
  6. **Tabla de datos:** 2 columnas a 14px, con 16px de separación, 20px de relleno vertical y
     filetes arriba y abajo en `--color-border` al 50 %.
     - Las cuatro filas son Material, Largo, Cierre y Disponibilidad.
     - Material, Largo y Cierre salen de metafields de texto. Sin valor muestran "—".
     - Disponibilidad dice "Disponible" o "Agotado".
  7. **Descripción:** texto plano, con interlineado relajado.
  8. **Nota:** "Pieza única, hecha a mano.", a 14px, con un filete izquierdo de 2px en arcilla y
     16px de sangría.
  9. **Botón "Agregar al carrito":** ver 3.1. Debajo va una línea de estado de 14px que dice
     "{título} está en tu carrito" o muestra el error.
  10. **Línea de envío:** 12px.
  11. **"CÓMO CUIDAR TU PIEZA":** encabezado en estilo sobretítulo.
      - Lleva un filete superior y 20px de relleno.
      - Debajo va una lista con viñetas a 14px y dos párrafos con un enlace a "Cuidado y uso".
- **Sin variantes:** no hay selector de variante ni de cantidad. Siempre se agrega 1 unidad.

**2. "Completa tu look"** (sections/product-related.liquid; assets/base.css:1700-1724)

- **Superficie:** arena, con 64px de relleno vertical.
- **Título:** `h2` de 30px, con 32px de aire debajo.
- **Rejilla:** 2, 3 y 4 columnas (a 640 y 1024px), con 16px entre columnas y 40px entre filas.
- **Qué muestra:** hasta 4 tarjetas de la misma familia, de la más vieja a la más nueva, sin la pieza
  actual. Si no hay ninguna, la sección no sale.

**3. Divisor de la balsa** (sections/section-divider.liquid; assets/base.css:1726-1731)

- **Caja:** fondo de página, con 48px de relleno vertical.
- **Color:** el del texto al 40 %. La página termina aquí, justo antes del pie.

### 2.6 Carrito lateral (sections/cart-drawer.liquid; snippets/cart-line.liquid; assets/base.css:1733-1913)

- **Contenedor:** el panel lateral de 3.7, de 448px (`--container-md`) desde 640px y a pantalla
  completa en móvil.
- **Cabecera:**
  - El título "Tu carrito" en Gilda de 24px.
  - Debajo, el subtítulo de 14px: "Aún no has elegido ningún collar." o "N piezas listas para
    llevar.".
  - A la derecha, la X.
- **Cuerpo vacío:** centrado vertical y horizontalmente.
  - Una bolsa de 40px en el color del texto al 25 %.
  - El texto "Mira la colección y escoge el que te haga falta hoy.".
  - El botón de contorno "Ver la colección": 36px de alto, radio 8px, borde del texto al 30 % y
    `--shadow-sm`; en hover toma `--arena-soft`.
- **Cuerpo con piezas:** una lista con 16px entre líneas. Cada línea lleva un filete inferior y
  tiene:
  - **Miniatura:** 64 × 80px (4:5), radio 6px, sobre papel de foto.
  - **Título:** Gilda de 18px, en una línea con puntos suspensivos si no cabe.
  - **Precio:** 14px.
  - **Fila final:** "1 unidad · Pieza única" a 12px y, a la derecha, el icono de papelera de 16px.
    En hover el icono pasa a `--clay-text`.
- **Pie** (solo con piezas): fondo `--arena-soft`, filete superior y relleno de 20 × 24px.
  - **Subtotal:** el rótulo "Subtotal" a 14px a la izquierda y el total en Gilda de 24px a la
    derecha.
  - **Nota de envío:** 12px.
  - **Botón "Ir a pagar":** a todo el ancho; ver 3.1.
- **Cuándo se abre:** desde la bolsa de la cabecera, y solo después de agregar una pieza.

### 2.7 Otras vistas del tema (fuera del encargo, para tenerlas presentes)

- **`/pages/coleccion`** (templates/page.coleccion.json):
  - **Hero en arcilla:** sobretítulo "Primera colección", `h1` "La del collar" de 48px (72px desde
    640px), un párrafo y la fecha "estreno 15 · 12 · 2026".
  - **Familias:** un bloque por familia, con fondo alterno arena y página.
- **Páginas informativas y legales** (templates/page.json; assets/valsa-pages.css):
  - **Columna:** una sola, centrada, de 528px, con el título de 36px centrado y un filete debajo.
  - **Cuerpo:** 17px; cada `h2` lleva un filete encima.
  - **Cierre:** "Última actualización: diciembre de 2026".
  - **Textos:** los de cada página están en el admin de Shopify, no en el tema.

---

## 3. Componentes

### 3.1 Botones

**Botón primario (relleno de arcilla).** El tema no tiene una sola clase de botón primario: hay una
por contexto, con los mismos valores.

| Clase | Medidas | Tipografía | Hover | Deshabilitado | Vista |
|---|---|---|---|---|---|
| `.product-form__button` | Relleno de 14 × 32px, borde de 1px en arcilla, radio 8px, `--shadow-sm` | DM Sans 14px, 500, tracking 0.025em, `--on-clay` | Fondo y borde `--clay-soft` | Variante `--sold-out` (ver nota) | Ficha (assets/base.css:1607-1638) |
| `.cart-drawer__checkout` | 40px de alto, a todo el ancho, 32px de relleno lateral, radio 8px, `--shadow-sm` | 14px, 500, `--on-clay` | `--clay-soft` | Opacidad 0.5 | Carrito (assets/base.css:1894-1913) |
| `.tienda__button--primary` | 40px de alto, relleno de 8 × 16px, borde de 1px en arcilla, radio 8px | 14px, 500 | Fondo y borde `--clay-soft` | No hay estilo propio | Panel de filtros (assets/base.css:1025-1054) |
| `.newsletter__button` | Relleno de 12 × 24px, **radio 0** | 14px, 400, tracking 0.025em | `--clay-soft` | No hay estilo propio | Newsletter (assets/base.css:1998-2009) |

- **"Agotado" en la ficha** (`.product-form__button--sold-out`): fondo transparente, borde
  `--color-input`, texto en el color de la página y opacidad 0.5.
- **Clase genérica `.button`** (relleno de 14 × 32px, radio 0; assets/base.css:31-47): existe en el
  CSS, pero ninguna plantilla la usa.

**Botón secundario o de contorno.** También va por contexto.

| Clase | Medidas | Tipografía | Hover | Deshabilitado | Vista |
|---|---|---|---|---|---|
| `.product-card__button` | 36px de alto, a todo el ancho, borde de 1px en el color del texto al 25 %, radio 8px, icono "+" de 16px | 14px, 500 | Relleno arcilla, texto `--on-clay` | Opacidad 0.5, cursor `not-allowed` | Tarjeta de producto (assets/base.css:892-922) |
| `.tienda__button--outline` | 40px de alto, borde de 1px en arcilla, radio 8px | 14px, 500 | Relleno arcilla | — | Panel de filtros, estado vacío |
| `.tienda__open` ("Filtros") | 40px de alto, borde de 1px `--color-input`, radio 8px | 14px, 500 | El borde pasa al color del texto | — | Tienda (assets/base.css:933-959) |
| `.cart-drawer__collection` | 36px de alto, borde del texto al 30 %, radio 8px, `--shadow-sm` | 14px, 500 | Fondo `--arena-soft` | — | Carrito vacío |
| `.coleccion-family__button` | 36px de alto, borde `currentColor`, radio 8px, `--shadow-sm` | 14px, 500 | Relleno arcilla | — | `/coleccion` |
| `.button--outline` | Relleno de 8 × 16px, borde del texto al 25 %, radio 0 | 14px | Relleno arcilla | — | Sin uso en las plantillas |

### 3.2 Botón de icono (`.icon-button`; assets/base.css:68-95)

- **Medidas:** un círculo dibujado de 40px (10px de relleno más un icono de 20px), con
  `--radius-full`.
  - Una capa transparente lleva el área táctil a 44px.
- **Color:**
  - **Sobre fondos claros:** el texto en `--ink` y el hover en `--color-secondary`
    (`--page-soft`).
  - **En la cabecera y el visor:** el texto en `--on-clay` y el hover en `--clay-soft`.
- **Dónde aparece:** cuenta, carrito y menú en la cabecera; la X de los paneles laterales y del
  visor.
- **Iconos:** son trazos de 24 × 24 con `stroke-width: 2` en `currentColor` (assets/icon-*.svg).
- **Deshabilitado:** no tiene estilo.

### 3.3 Tarjeta de producto (`.product-card`; snippets/product-card.liquid; assets/base.css:808-922)

- **Foto:** 4:5, radio 6px, sobre papel de foto, recortada con `cover`.
  - **Segunda foto:** si existe, se superpone a la primera y entra con un fundido de 900ms con la
    curva de marca, sin zoom.
  - **Cuándo pasa:** solo en dispositivos que pueden hacer hover (`@media (hover: hover)`); sin
    movimiento reducido es instantáneo.
- **Información:** una fila 12px debajo de la foto.
  - **A la izquierda:** el título en Gilda de 18px y, debajo, la meta a 12px: "Familia · color ·
    color", en una línea con puntos suspensivos.
  - **A la derecha:** el precio a 14px ("$80.000").
- **Botón:** "+ Agregar", de contorno y a todo el ancho, 8px más abajo. Si la pieza está agotada,
  el botón dice "Agotado" y está deshabilitado.
- **Hover de la tarjeta:** solo cambia la foto. El botón tiene su propio hover.
- **Dónde aparece:** la Tienda, "Completa tu look" y `/coleccion`.

### 3.4 Insignias sobre la foto (`.product-card__badge`; assets/base.css:845-862)

- **Posición y forma:** esquina superior izquierda, a 12px de los bordes, con relleno de 4 × 10px.
  - Texto de 10.4px en mayúsculas con tracking 0.18em.
  - Radio 0.
- **"Agotado"** (`--sold-out`): fondo arcilla con texto `--on-clay`. Sale cuando el producto no
  está disponible.
- **"Última unidad"** (`--last`): fondo `--accent` con texto arcilla.
  - Sale cuando la variante tiene inventario rastreado y exactamente 1 unidad.
  - Según el propio comentario del snippet, hoy sale en todas las piezas.
- **Sin estado de hover.**

### 3.5 Selector de color de los filtros (`.tienda-check`, `.tienda-check__swatch`; assets/base.css:1197-1220)

- **Fila:** 44px de alto como mínimo, con 12px de separación y texto de 14px.
  - Contiene una casilla nativa de 16px con `accent-color: var(--clay)`, el cuadro de color y el
    nombre.
- **Cuadro de color:** 16 × 16px, cuadrado (sin radio), con borde de 1px `--color-input`.
  - El color sale de `--swatch-{color}`, que es el nombre de la etiqueta pasado a minúsculas y
    sin tildes.
- **Colores** (assets/valsa-tokens.css:193-209):

| Color | Valor | | Color | Valor |
|---|---|---|---|---|
| vinotinto | `var(--clay)` | | naranja | `#e07a2e` |
| oliva | `var(--olive-mineral)` | | amarillo | `#e2b93b` |
| rosado | `var(--rose-te)` | | cafe | `#6b4428` |
| azul | `#3a6ea5` | | negro | `#1e1a1a` |
| verde | `#4f8a3b` | | gris | `#8c8c8c` |
| aguamarina | `#5fb7ae` | | blanco | `#ffffff` |
| morado | `#7a4e9a` | | dorado | `#c9a54c` |
| rojo | `#b3262e` | | plateado | `#c0c0c0` |
| *(sin token)* | `var(--arena-soft)` | | | |

- **Estados:** el cuadro no tiene hover ni estado deshabilitado. La casilla de familia usa la misma
  fila, sin cuadro.
- **Dónde aparece:** solo en el panel de filtros de la Tienda.

### 3.6 Galería de la ficha y visor a pantalla completa (assets/base.css:1374-1542; assets/valsa-product.js)

**Carrusel** (`.product-gallery__main`)

- **Caja:** radio 6px, sobre papel de foto. Muestra una foto 4:5 a la vez.
- **Desplazamiento:** scroll horizontal nativo con imán (`scroll-snap`) y sin barra visible; en
  táctil se desliza con el dedo.
- **Flechas** (`.product-gallery__arrow`): solo si hay más de una foto.
  - Círculos de 40px, centrados en vertical y a 12px de cada borde, con área táctil de 44px.
  - Fondo de arcilla al 80 % con icono `--on-clay` de 20px; en hover, arcilla sólida.
  - En el primer y el último extremo quedan con opacidad 0.35 y cursor normal.
- **Puntos:** una píldora centrada a 12px del borde inferior, con fondo de página al 80 % y relleno
  de 6 × 10px.
  - Cada punto mide 6px, en arcilla al 30 %; el actual va en arcilla sólida.
- **Teclado y foco:** las flechas ← → cambian de foto cuando el foco está dentro. Solo la foto actual
  entra en el orden de tabulación.
- **Apertura del visor:** con clic o Enter sobre la foto (cursor `zoom-in`).
- **Miniaturas y zoom:** no hay miniaturas ni zoom al pasar el mouse.

**Visor** (`.gallery-viewer`)

- **Caja:** un `<dialog>` a pantalla completa sobre arcilla al 92 %.
  - La foto se pide a 2400px, cabe entera (`contain`) y tiene un margen de 64 × 16px.
- **Zoom:** un clic amplía a 2× en el punto tocado.
  - Con la foto ampliada se arrastra (cursor `grab`).
  - Con dos dedos se pellizca entre 1× y 4×.
- **Cambio de foto:** con las flechas (las mismas de 40px, a 16px de los bordes), con ← → y, a 1×,
  deslizando 50px o más.
- **Cierre:** con la X (botón de icono arriba a la derecha, a 12px) o Esc. Al cerrar, el foco
  vuelve a la foto.
- **Accesibilidad:** atrapa el foco y bloquea el scroll del fondo.

### 3.7 Panel lateral de filtros y del carrito (`.side-panel`; assets/base.css:1098-1232)

- **Estructura:** un `<dialog>` que cubre la pantalla.
  - Detrás va `.side-panel__overlay`, negro al 80 %.
  - Encima, la hoja `.side-panel__sheet`, que entra desde la derecha (500ms con la curva de marca)
    y sale en 300ms.
- **Ancho:** 100 % en móvil.
  - Desde 640px: `--side-panel-width`, que es 380px en los filtros y 448px en el carrito.
  - Desde 640px lleva también un borde izquierdo de 1px.
- **Fondo y sombra:** el fondo es el de página, con `--shadow-lg`.
- **Partes, de arriba abajo:**
  - **Cabecera:** relleno de 16 × 24px y filete inferior. El título va en Gilda de 24px, con la X a
    la derecha.
  - **Cuerpo:** con scroll propio y 24px de relleno.
  - **Pie:** relleno de 16 × 24px, filete superior y 12px entre botones.
- **Cierre:** con la X, Esc o un clic en el fondo.
- **Accesibilidad:**
  - Atrapa el foco y lo devuelve a quien lo abrió.
  - Bloquea el scroll del fondo con `html.is-scroll-locked`.
- **Panel de filtros:**
  - Los grupos van separados 28px, con la leyenda en estilo sobretítulo y 8px de aire debajo.
  - Las opciones van en 2 columnas, con 16px de separación.

### 3.8 Campos de formulario y desplegables

| Clase | Caja | Texto | Foco | Vista |
|---|---|---|---|---|
| `.tienda__input` (precio) | 112px de ancho, borde de 1px `--color-input`, fondo `--page-soft`, relleno de 8 × 12px, radio 0 | 14px, en el color del texto; el placeholder en `--ink-subtle` | El borde pasa al color del texto; sin `outline` | Panel de filtros (assets/base.css:996-1011) |
| `.tienda__select` (Ordenar) | Igual que el campo, a todo el ancho; `<select>` nativo | 14px | Igual | Panel de filtros |
| `.newsletter__input` | Borde de 1px del texto al 25 %, fondo `--arena-soft`, relleno de 12 × 16px, radio 0 | 14px; el placeholder "tu correo" | El borde pasa al color del texto | Newsletter (assets/base.css:1982-1997) |
| Casillas `.tienda-check` | Casilla nativa de 16px en arcilla, fila de 44px | 14px | El anillo de foco global | Panel de filtros |

- **Desplegable de navegación:** está descrito en 2.1.
- **Estado deshabilitado de los campos:** no está definido en el CSS.
- **Mensaje de error del newsletter:** 14px en `--color-destructive`, encima del campo.

### 3.9 Aviso flotante de WhatsApp (`.whatsapp-fab`; snippets/whatsapp-fab.liquid; assets/base.css:451-470)

- **Posición:** fija abajo a la derecha, a 20px de cada borde, con z-index 40.
- **Caja:** un círculo de arcilla con 14px de relleno, el icono de WhatsApp de 20px en `--on-clay`
  y `--shadow-elevated`.
- **Hover:** escala 1.05 en 200ms.
- **Enlace:** abre `https://wa.me/{número}` en una pestaña nueva, con el mensaje "Hola VALSA, vengo
  de {origen} y quiero saber más sobre un collar.".
  - Su etiqueta accesible es "Escribir por WhatsApp".
- **Dónde aparece:** en todas las páginas, pero solo si el ajuste global "Número de WhatsApp" tiene
  valor.
  - Hoy no tiene: el ajuste no aparece en config/settings_data.json. Por eso el botón no se pinta
    en la tienda en vivo y el número no está en el tema.
- **Mismo icono en el pie:** el icono de WhatsApp de los iconos sociales del pie depende del mismo
  ajuste.

---

## 4. Textos y tono

### 4.1 Claves de `locales/es.json`, por vista

Valores exactos. `{{ … }}` es un marcador que el tema reemplaza.

**Cabecera** (`header.*`)

| Clave | Valor |
|---|---|
| `header.home_label` | {{ brand }}, ir al inicio |
| `header.nav_label` | Navegación principal |
| `header.cart_label` | Abrir carrito ({{ count }} piezas) |
| `header.menu_label` | Abrir menú |
| `header.account_label` | Mi cuenta |
| `header.login_label` | Iniciar sesión |
| `header.currency_title` | Precios en pesos colombianos |
| `header.currency_code` | COP |

**Pie** (`footer.*`)

| Clave | Valor |
|---|---|
| `footer.instagram` | Instagram |
| `footer.whatsapp` | WhatsApp |
| `footer.email` | Correo |
| `footer.nit` | NIT |

**WhatsApp y loader**

| Clave | Valor |
|---|---|
| `whatsapp.fab_label` | Escribir por WhatsApp |
| `whatsapp.message` | Hola VALSA, vengo de {{ origin }} y quiero saber más sobre un collar. |
| `loader.label` | Valsa |

**Tienda** (`tienda.*`)

| Clave | Valor |
|---|---|
| `tienda.count.one` | {{ count }} collar hecho a mano · precios en COP |
| `tienda.count.other` | {{ count }} collares hechos a mano · precios en COP |
| `tienda.filters_label` | Filtros (no la usa ninguna plantilla) |
| `tienda.open` | Filtros |
| `tienda.close` | Cerrar filtros |
| `tienda.family` | Familia |
| `tienda.color` | Color |
| `tienda.price` | Precio |
| `tienda.sort` | Ordenar |
| `tienda.to` | a |
| `tienda.price_min` | Precio mínimo |
| `tienda.price_max` | Precio máximo |
| `tienda.sort_newest` | novedad |
| `tienda.sort_price_asc` | precio: menor a mayor |
| `tienda.sort_price_desc` | precio: mayor a menor |
| `tienda.empty` | No encontramos collares con esos filtros. Prueba quitando alguno. |
| `tienda.active_label` | Filtros activos |
| `tienda.active_count.one` | 1 filtro activo |
| `tienda.active_count.other` | {{ count }} filtros activos |
| `tienda.results.one` | Ver 1 resultado |
| `tienda.results.other` | Ver {{ count }} resultados |
| `tienda.remove` | Quitar {{ name }} |
| `tienda.clear` | Limpiar |
| `tienda.clear_all` | Limpiar filtros |

**Tarjeta de producto** (`product_card.*`)

| Clave | Valor |
|---|---|
| `product_card.add` | Agregar |
| `product_card.sold_out` | Agotado |
| `product_card.last_unit` | Última unidad |
| `product_card.image_alt` | Collar {{ title }} |

**Ficha** (`product.*`)

| Clave | Valor |
|---|---|
| `product.add_to_cart` | Agregar al carrito |
| `product.sku` | SKU: {{ sku }} |
| `product.colors` | Colores: |
| `product.material` | Material |
| `product.length` | Largo |
| `product.clasp` | Cierre |
| `product.availability` | Disponibilidad |
| `product.available` | Disponible |
| `product.sold_out` | Agotado |
| `product.empty_value` | — |
| `product.length_value` | {{ value }} cm |
| `product.image_alt` | Collar {{ title }} |
| `product.in_cart` | {{ title }} está en tu carrito |
| `product.add_error` | No pudimos agregar el collar. Revisa su disponibilidad e intenta de nuevo. |
| `product.gallery_label` | Fotos de {{ title }} |
| `product.previous_photo` | Foto anterior |
| `product.next_photo` | Foto siguiente |
| `product.open_photo` | Ampliar foto {{ number }} de {{ title }} |
| `product.close_viewer` | Cerrar |

**Carrito lateral** (`cart.*`)

| Clave | Valor |
|---|---|
| `cart.title` | Tu carrito |
| `cart.empty_subtitle` | Aún no has elegido ningún collar. |
| `cart.subtitle.one` | 1 pieza lista para llevar. |
| `cart.subtitle.other` | {{ count }} piezas listas para llevar. |
| `cart.empty_text` | Mira la colección y escoge el que te haga falta hoy. |
| `cart.view_collection` | Ver la colección |
| `cart.unit` | 1 unidad · Pieza única |
| `cart.remove_item` | Eliminar {{ title }} del carrito |
| `cart.subtotal` | Subtotal |
| `cart.checkout` | Ir a pagar |
| `cart.close` | Cerrar |

**Colección** (`coleccion.*`, `collections.*`)

| Clave | Valor |
|---|---|
| `coleccion.view_family` | Ver {{ name }} |
| `coleccion.cover_alt` | Collares de la familia {{ name }} |
| `collections.title` | Colecciones |

**Vistas que no aplican al catálogo** (constan para que estén completas)

| Clave | Valor |
|---|---|
| `404.title` | 404 |
| `404.not_found` | Esta página no está. |
| `404.back_to_shopping` | Volver a la tienda |
| `search.title` / `search.submit` | Buscar |
| `search.placeholder` | Busca productos, páginas o artículos |
| `search.no_results_html` | No hay resultados para {{ terms }} |
| `search.results_for_html` | {{ count }} resultados para {{ terms }} |
| `password.title` | Esta tienda es privada |
| `password.password` | Contraseña |
| `password.enter` | Entrar |
| `customers.login.title` / `.submit` | Ingresar |
| `customers.login.email` | Correo |
| `customers.login.password` | Contraseña |
| `blog.article_comments` | Comentarios |
| `blog.article_metadata_html` | {{ date }} por {{ author }} |
| `blog.comment_form_title` | Deja un comentario |
| `blog.comment_form_name` / `_email` / `_body` / `_submit` | Nombre / Correo / Comentario / Publicar |
| `gift_card.card` | Tarjeta de regalo |
| `gift_card.expired` | Esta tarjeta de regalo venció |
| `gift_card.expires_on` | Vence el {{ expires_on }} |
| `gift_card.use_at_checkout` | Usa esta tarjeta de regalo al pagar |
| `gift_card.add_to_apple_wallet` | Agregar a Apple Wallet |

### 4.2 Textos por defecto escritos en las secciones y ajustes

Se copian tal cual. Donde la instancia de la plantilla trae otro valor, se indica.

**Hero** (sections/hero.liquid)

- Texto alternativo del logo (`title`): "VALSA, accesorios hechos a mano"

**VALSA viene de balsa** (sections/brand-story.liquid)

- Título: "VALSA viene de balsa"
- Texto: "Una balsa es un bote pequeño con remo: se mueve despacio, con lo justo, y llega igual. Así
  hacemos las piezas: a mano, una por una, sin apuro."

**Familias** (sections/families.liquid; templates/index.json)

- Sobretítulo: "Seis familias"
- Título: "Cada una tiene su ritmo"
- Frases de las familias:
  - Coral: "Largos, livianos y con mil vueltas posibles."
  - Cobra: "Brillo de vidrio que se desliza por el cuello."
  - Huerta: "Redonditos, jugosos y de todos los colores."
  - Sistema Solar: "Pequeñas órbitas para llevar cerca."
  - Elemento: "Fuego, agua, tierra y aire, en piedra."
  - Recuerdos: "Lugares que se quedan contigo."
- Datos de cada familia en `/coleccion` (templates/page.coleccion.json):

| Familia | Material | Largo (cm) | Cierre |
|---|---|---|---|
| Coral | Mostacilla | 230 | Enrollar |
| Cobra | Murano | 180 | Enrollar |
| Huerta | Piedras naturales | 42 | Pico de loro |
| Sistema Solar | Piedras naturales | 42 | Pico de loro |
| Elemento | Piedra picada | 162 | Enrollar |
| Recuerdos | Mostacilla | 42 | Pico de loro |

**La del collar** (sections/collection-intro.liquid)

- Sobretítulo: "La del collar"
- Título: "Collares hechos a mano para mujeres que se divierten con el color."
- Texto: "Hay días en que eliges uno para darle vida a una camiseta blanca. Otros, escoges primero el
  collar y después decides qué ponerte para la fiesta."

**Newsletter** (sections/newsletter.liquid)

- Título: "Un correo de vez en cuando"
- Texto: "Déjanos tu correo y te escribimos cuando haya collares nuevos, cuando salga una pieza que
  valga la pena y cuando haya algo que contar. Poco y bueno."
- Placeholder: "tu correo"
- Botón: "Quiero saber"
- Éxito: "Listo, quedaste en la lista. Te escribimos cuando haya algo que contar."
- Error: "Ese correo no parece estar bien. Revísalo y vuelve a intentarlo."
- Aviso legal: "Al dejar tu correo aceptas los Términos y Condiciones y la Política de Datos, y
  autorizas el envío de novedades de VALSA. Puedes salirte cuando quieras."
  - "Términos y Condiciones" enlaza a `/pages/terminos-y-condiciones`.
  - "Política de Datos" enlaza a `/pages/politica-de-datos`.

**Ficha** (sections/main-product.liquid)

- Nota: "Pieza única, hecha a mano."
- Envío: "Envío a Bogotá y Cundinamarca: $10.000. Resto de Colombia: $17.000. Entrega en 2 a 5 días
  hábiles."
- Encabezado de cuidado: "CÓMO CUIDAR TU PIEZA"
- Texto de cuidado:
  - Lista:
    - "Ponte la pieza de última, después del perfume y la crema."
    - "Quítatela antes de bañarte, dormir o hacer ejercicio."
    - "Evita el agua, el cloro, el sudor y los productos de limpieza. Si se moja, sécala con un paño
      suave."
    - "Guárdala en su bolsa, sola, sin enredarla con otras piezas."
    - "No la jales ni la fuerces: la mostacilla y el hilo no perdonan los tirones."
  - Párrafo: "Los cierres y herrajes son de acero. Con humedad, sudor, perfume, crema o cloro pueden
    oscurecerse o perder el acabado: eso es desgaste por uso, no un defecto de fabricación."
  - Párrafo: "Guía completa: Cuidado y uso", con enlace a `/pages/cuidado-y-uso`.

**Completa tu look** (sections/product-related.liquid)

- Título: "Completa tu look"
- Tarjetas a mostrar: 4

**Carrito** (config/settings_schema.json)

- Nota de envío: "Envío a Bogotá y Cundinamarca: $10.000. Resto de Colombia: $17.000. Entrega en 2 a
  5 días hábiles."

**Pie** (sections/footer.liquid; sections/footer-group.json)

- Texto de marca: "Collares hechos a mano en Colombia, uno por uno."
- Encabezados de columna: "Ayuda", "Legal", "Tienda"
- Columna "Tienda", dos párrafos:
  - "Precios en pesos colombianos."
  - "Envío a Bogotá y Cundinamarca: $10.000. Resto de Colombia: $17.000. Entrega en 2 a 5 días
    hábiles."
- Barra inferior: razón social "VALSA", ciudad "Colombia", NIT vacío.

**Colección** (sections/main-coleccion.liquid)

- Sobretítulo: "Primera colección"
- Título: "La del collar"
- Fecha: "estreno 15 · 12 · 2026"
- Texto: "La del Collar reúne collares hechos a mano para mujeres que se divierten con el color y lo
  llevan con naturalidad. Hay días en que eliges uno para darle vida a una camiseta blanca. Otros,
  escoges primero el collar y después decides qué ponerte para la fiesta. De la universidad al
  trabajo, de una comida entre amigas a una pista llena, cada pieza tiene esa mezcla de energía y
  elegancia que hace que un look se sienta tuyo."

**Páginas legales** (sections/main-page.liquid)

- Cierre: "Última actualización: diciembre de 2026"

**featured-collection** (no está en la home)

- Sobretítulo: "Para empezar"
- Título: "Los primeros en llegar"
- Enlace: "ver todo"

### 4.3 Tono

El tema no tiene una guía de tono escrita. Se buscó en `locales/es.json`, en los esquemas de las
secciones, en `AGENTS.md` y en `BITACORA.md`. Lo que sigue se deduce de los textos de 4.1 y 4.2.

- **Persona:** la marca habla en primera del plural ("te escribimos", "No pudimos agregar", "Así
  hacemos las piezas") y trata a quien lee de **tú**, en un registro cercano ("Déjanos tu correo",
  "Revísalo", "Ponte la pieza", "escoge el que te haga falta hoy"). No usa "usted".
- **Ritmo:** frases cortas y llanas, con imágenes concretas y cotidianas: "una camiseta blanca",
  "una pista llena", "se mueve despacio, con lo justo, y llega igual".
  - Cierra a veces con una fórmula breve: "Poco y bueno.", "sin apuro".
- **Vocabulario que se repite:** collar, pieza, pieza única, hecho a mano, una por una, familia,
  color, colección.
  - Las piezas se llaman "collares" o "piezas". "Producto" solo aparece en el placeholder de la
    búsqueda, que no se usa en la marca.
  - "Joyería" solo aparece en el lema del lockup horizontal, según el comentario de
    sections/footer.liquid.
- **Lo que no aparece en los textos del tema:**
  - signos de exclamación;
  - superlativos ni urgencia de venta ("¡últimas!", "oferta");
  - mayúsculas sostenidas, salvo el encabezado "CÓMO CUIDAR TU PIEZA" y lo que el CSS pone en
    mayúsculas;
  - anglicismos, salvo "look" y "SKU".
  - Esto es una observación, no una lista de palabras prohibidas: el tema no trae esa lista.
- **Precios:** en pesos con punto de miles y sin decimales ("$10.000"). En la ficha se agrega "COP".

---

## 5. Móvil

### 5.1 Puntos de quiebre

El tema usa solo dos, siempre con `min-width` (móvil primero):

- `640px`;
- `1024px`.

Fuera de esos dos, solo hay consultas de capacidad: `(hover: hover)` para la segunda foto de la
tarjeta, `(hover: hover) and (pointer: fine)` para abrir el desplegable al pasar el mouse y
`prefers-reduced-motion` (assets/valsa-tokens.css:171-172; assets/base.css).

| Qué cambia | Menos de 640px | Desde 640px | Desde 1024px |
|---|---|---|---|
| Logo de la cabecera | 32px | 40px | — |
| Navegación | Menú móvil (`<details>`) | Enlaces en línea y desplegable | — |
| "COP" en la cabecera | Solo la bandera | Bandera y "COP" | — |
| Logo del pie | 44px | 56px | — |
| Columnas del pie | 1 | 2 | 4 |
| Rejilla de la Tienda y de "Completa tu look" | 2 columnas | 3 | 4 |
| Familias de la home | 2 columnas, relleno de tarjeta de 12px | relleno de 16px | 3 columnas |
| Ficha | 1 columna, título de 36px | título de 48px | 2 columnas |
| Paneles laterales | Pantalla completa | 380px (filtros) o 448px (carrito) | — |
| Formulario del newsletter | Campo y botón apilados | En fila | — |
| Títulos de sección (`h2`) | 30px | 36px | — |
| Relleno vertical de las secciones | Familias 64, intro 80, historia 48, newsletter 64, ficha 40 | 96, 112, 64, 80, 56 | — |
| Divisor de la balsa | Líneas de 64px | Líneas de 112px | — |

### 5.2 Comportamiento en pantalla pequeña

- **Cabecera:**
  - Sigue fija arriba, en arcilla, con el logo de 32px.
  - A la derecha quedan la bandera, la cuenta (si existe), la bolsa y el botón de menú.
  - El menú se abre bajo la cabecera, a todo el ancho y en arcilla, con "Colecciones" como acordeón.
- **Rejilla de la Tienda:**
  - 2 columnas con 16px de separación.
  - En táctil no hay cambio de foto al pasar el dedo, porque depende de `hover: hover`.
  - El botón "Agregar" de cada tarjeta sigue visible.
- **Ficha:**
  - Una sola columna: primero la galería a todo el ancho de la columna (4:5) y debajo la
    información.
  - El título baja a 36px.
- **Paneles laterales:** ocupan toda la pantalla. La hoja entra desde la derecha y el cuerpo tiene
  scroll propio.
- **Galería:**
  - Se desliza con el dedo, gracias al scroll nativo con imán.
  - Las flechas y los puntos siguen sobre la foto.
  - El visor admite pellizco de 1× a 4× y, a 1×, deslizar 50px para cambiar de foto.
- **Hero:**
  - Igual que en escritorio (100svh, logo centrado).
  - La foto se sirve en el archivo de 750px.

---

## 6. Archivos a copiar al repo del catálogo

**Destinos:** son una propuesta, porque el repo del catálogo todavía no tiene estructura de carpetas.

**Clasificación:**

- **Imprescindible:** lo que el tema usa hoy y el catálogo necesita para verse igual.
- **Opcional:** depende de lo que el catálogo decida mostrar.

Los archivos sin sufijo `-v11` (`valsa-*-crema`, `-vino`, `-oliva.svg`, `-rosa.svg` y los
`*-3x.png`) son de la paleta anterior (v2) y no se copian.

### 6.1 Fuentes

| Ruta en el tema | Destino propuesto | |
|---|---|---|
| `assets/gilda-display-latin.woff2` | `assets/fuentes/gilda-display-latin.woff2` | Imprescindible |
| `assets/gilda-display-latin-ext.woff2` | `assets/fuentes/gilda-display-latin-ext.woff2` | Imprescindible |
| `assets/dm-sans-latin.woff2` | `assets/fuentes/dm-sans-latin.woff2` | Imprescindible |
| `assets/dm-sans-latin-ext.woff2` | `assets/fuentes/dm-sans-latin-ext.woff2` | Imprescindible |
| `FONTS-LICENSE.md` | `assets/fuentes/FONTS-LICENSE.md` | Imprescindible: la OFL pide distribuir la licencia con las fuentes |

### 6.2 Marca

| Ruta en el tema | Uso en el tema | Destino propuesto | |
|---|---|---|---|
| `assets/valsa-wordmark-rosa-v11.svg` | Logo de la cabecera, sobre arcilla | `assets/marca/valsa-wordmark-rosa-v11.svg` | Imprescindible |
| `assets/valsa-lockup-horizontal-oliva-v11.svg` | Logo del pie, sobre arcilla | `assets/marca/valsa-lockup-horizontal-oliva-v11.svg` | Imprescindible |
| `assets/valsa-lockup-vertical-rosa-balsa-oliva-v11.svg` | Título del hero | `assets/marca/valsa-lockup-vertical-rosa-balsa-oliva-v11.svg` | Imprescindible |
| `assets/balsa.svg` | Máscara de `.balsa-mask`: divisor, loader, franja del pie, "VALSA viene de balsa" | `assets/marca/balsa.svg` | Imprescindible |
| `assets/valsa-favicon-v11.svg` | Favicon por código | `assets/marca/valsa-favicon-v11.svg` | Imprescindible |
| `assets/valsa-favicon-180-v11.png` | `apple-touch-icon` (180 × 180) | `assets/marca/valsa-favicon-180-v11.png` | Imprescindible |
| `assets/valsa-lockup-horizontal-arcilla-v11.svg` | Ninguno (versión para arena) | `assets/marca/` | Opcional |
| `assets/valsa-lockup-vertical-oliva-balsa-rosa-v11.svg` | Ninguno | `assets/marca/` | Opcional |
| `assets/valsa-wordmark-oliva-v11.svg` | Ninguno | `assets/marca/` | Opcional |
| `assets/valsa-balsa-rosa-v11.svg` | Ninguno | `assets/marca/` | Opcional |

### 6.3 Iconos

Son trazos de 24 × 24 en `currentColor`, salvo la bandera.

| Ruta en el tema | Uso en el tema | Destino propuesto | |
|---|---|---|---|
| `assets/icon-close.svg` | X de paneles, visor y menú | `assets/iconos/icon-close.svg` | Imprescindible |
| `assets/icon-menu.svg` | Menú móvil | `assets/iconos/icon-menu.svg` | Imprescindible |
| `assets/icon-chevron-down.svg` | Desplegable y acordeón | `assets/iconos/icon-chevron-down.svg` | Imprescindible |
| `assets/icon-chevron-left.svg` | Galería y visor | `assets/iconos/icon-chevron-left.svg` | Imprescindible |
| `assets/icon-chevron-right.svg` | Galería y visor | `assets/iconos/icon-chevron-right.svg` | Imprescindible |
| `assets/icon-flag-co.svg` | Nota de moneda (20 × 14, con colores propios) | `assets/iconos/icon-flag-co.svg` | Imprescindible |
| `assets/icon-whatsapp.svg` | Botón flotante e icono social | `assets/iconos/icon-whatsapp.svg` | Imprescindible |
| `assets/icon-instagram.svg` | Icono social del pie | `assets/iconos/icon-instagram.svg` | Imprescindible |
| `assets/icon-mail.svg` | Icono social del pie | `assets/iconos/icon-mail.svg` | Imprescindible |
| `assets/icon-bag.svg` | Carrito y carrito vacío | `assets/iconos/icon-bag.svg` | Opcional: solo si el catálogo tiene una lista de interés o algo parecido |
| `assets/icon-plus.svg` | Botón "Agregar" de la tarjeta | `assets/iconos/icon-plus.svg` | Opcional: igual que el anterior |
| `assets/icon-trash.svg` | Quitar del carrito | `assets/iconos/icon-trash.svg` | Opcional: igual que el anterior |
| `assets/icon-user.svg` | Cuenta de cliente | — | No aplica (no hay cuentas) |

### 6.4 Lo que no está en el tema

Estos archivos se ven en la tienda en vivo, pero no están en la carpeta del tema. Hay que pedirlos
o bajarlos del admin.

- **Foto del hero:** `coral_portada.png`, un archivo del admin (config/settings_data.json,
  `hero_image`).
- **Favicon en vivo:** `valsa-favicon-solido-180.png`, también del admin (config/settings_data.json,
  `favicon`). Mientras ese ajuste tenga valor, el favicon por código (`valsa-favicon-v11.svg`) no
  se imprime (layout/theme.liquid).
- **Fotos de los collares e imágenes de las colecciones:** son datos de Shopify.

---

## 7. Qué no se replica

| Elemento del tema | En el catálogo |
|---|---|
| Plantillas JSON, etiquetas Liquid y `{% schema %}` (templates/, sections/, snippets/) | Se reemplazan por HTML estático. Las secciones conservan el orden y las clases de este documento. |
| Secciones y bloques editables desde el editor del tema (ajustes, `presets`, `shopify_attributes`, evento `shopify:section:load`) | No van: los textos salen de la pestaña TEXTOS de la hoja de Google del catálogo; el HTML no lleva textos escritos. |
| Carrito nativo de Shopify y carrito lateral (sections/cart-drawer.liquid, assets/valsa-cart.js, assets/valsa-cart-drawer.js, Section Rendering API) | No van. El contacto para comprar está por definir; el tema solo ofrece el enlace de WhatsApp, y hoy sin número. Si se replica el panel, se usa el patrón visual de 3.7. |
| Checkout ("Ir a pagar", `/cart` con `target="_blank"`) | No va: el catálogo no cobra. |
| Cuentas de cliente (icono de cuenta, `routes.account_url`, `customers.*`) | No va. |
| Formulario de correo (`{% form 'customer' %}` con la etiqueta `newsletter`) | No va como formulario de Shopify. Si se quiere mantener la sección, hace falta otro servicio de correo, y esa decisión no está tomada. Sin él, se omite. |
| Filtros por variante y por stock, e insignias según inventario ("Última unidad", "Agotado", "Disponible") | No hay inventario en vivo. Los filtros de familia, color, precio y orden se pueden replicar con datos propios del catálogo; las insignias de stock no, salvo que se mantengan a mano. |
| Paginación de 50 en 50 y `data-total` | No va: el catálogo tiene todas las piezas en el HTML. |
| Precios con `money` de Shopify | Se escriben con el mismo formato: `$80.000` y, en la ficha, "`$80.000 COP`". |
| Imágenes del CDN de Shopify (`image_url`, `srcset`, recorte 1:1 de familias, AVIF o WebP negociado) | Se reemplazan por archivos propios en las mismas proporciones: 4:5 para producto y 1:1 para familias. El tamaño y el formato se preparan aparte. |
| Rutas `routes.*` y colecciones de Shopify (`/collections/tienda?familia=…`, `/collections/coral`) | Se reemplazan por las URLs del catálogo. |
| Menús del admin (`main-menu`, `ayuda`, `legal`) | Se escriben en el HTML. Sus enlaces no están en el tema: hay que pedirlos. |
| Metafields `custom.material`, `custom.largo` y `custom.cierre` | Pasan a ser datos de cada pieza en el catálogo. |
| `content_for_header`, `meta-tags` de Shopify, plantillas de tarjeta de regalo, contraseña, blog, búsqueda y 404 | No van, salvo una 404 propia si el hosting la pide. |
| Excepciones del editor (el loader y el reveal no corren en el editor de temas) | No aplican. |

---

## 8. Notas y contradicciones encontradas en el tema

- **El color de página está en prueba.** El rosa de fondo está activo y la v1.1 (oliva) es la
  variante. El catálogo no puede "verse igual" sin que alguien decida cuál queda.
- **WhatsApp e iconos sociales apagados.** El botón flotante y los iconos sociales del pie no salen
  hoy en la tienda en vivo: no hay número, Instagram ni correo en config/settings_data.json.
- **Archivos fuera del tema.** La foto del hero y el favicon en vivo están en el admin de Shopify.
  Los menús de la cabecera y del pie y el texto de las páginas legales también.
- **NIT vacío.** La barra inferior del pie no muestra NIT (sections/footer-group.json).
- **Radio de los botones.** La regla del tema es "8px en botones" (assets/valsa-tokens.css:183),
  pero estos van a 0:
  - el botón del newsletter (`.newsletter__button`);
  - la clase genérica `.button`;
  - los chips de filtro;
  - los campos de formulario.
- **Clases y tokens sin uso:**
  - **CSS:** `.button` y `.button--outline` existen, pero ninguna plantilla los usa. Tampoco se
    imprimen `.family-card__number` ni `.family-card__meta`.
  - **Tokens definidos sin uso:** `--container-xs`, `--leading-none`, `--radius-none`,
    `--space-72`, `--text-base`, `--text-xl`, `--text-hero-mobile`, `--tracking-tight`,
    `--tracking-wordmark` y `--wordmark-scale`.
- **Comentario desactualizado.** En sections/families.liquid, el comentario de la tarjeta sin foto
  dice "only the name, on sand", pero el CSS la pinta en oliva (`.family-card--empty`,
  assets/base.css:712-714).
- **"Última unidad" sale en todas las piezas** (comentario de snippets/product-card.liquid). En un
  catálogo sin inventario no tiene base.
