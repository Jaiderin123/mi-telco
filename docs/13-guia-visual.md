# 13 · Guía visual de MiTelco

> **Obligatoria** para `shell` y `mf-consumo`. Complementa la [especificación (12) §6](12-especificacion.md#6-frontend):
> la especificación define **qué** se muestra (textos, estados); esta guía define **cómo se ve**.

## 1. Idea central

El cliente entra con una sola pregunta: **"¿me alcanzan los datos hasta fin de mes?"**. La pantalla la responde en un
vistazo con un elemento propio del mundo móvil: un **medidor segmentado de 20 barras**, como el indicador de señal o
batería de un celular. Ese medidor es lo único llamativo de la interfaz; todo lo demás es sobrio, claro y ordenado.

**Principios**

1. **Un solo protagonista.** El medidor y su porcentaje. Nada compite con él: sin sombras decorativas, sin degradados,
   sin íconos de adorno.
2. **Los números se leen primero.** Número de línea, porcentaje y GB con cifras tabulares, alineadas y grandes donde importan.
3. **El estado se comunica con color + forma + texto**, nunca solo con color (accesibilidad).
4. **Tranquilidad ante fallas.** El aviso de consumo no disponible es informativo (ámbar), no alarmante; el rojo se
   reserva para el consumo crítico y los errores.

## 2. Tokens (CSS custom properties)

Prefijo `--mt-`. Los valores son **idénticos** en ambas apps (ver §7 sobre cómo se declaran).

### Color

| Token | Valor | Uso |
|---|---|---|
| `--mt-fondo` | `#f5f7fa` | Fondo de la página |
| `--mt-superficie` | `#ffffff` | Paneles |
| `--mt-tinta` | `#1f2933` | Texto principal |
| `--mt-tinta-suave` | `#52606d` | Texto secundario (documento, plan, GB) |
| `--mt-linea` | `#d9e2ec` | Bordes y divisores |
| `--mt-medidor-vacio` | `#e4e9ef` | Segmentos vacíos del medidor |
| `--mt-primario` | `#00857c` | Marca, enlaces, nav activa, medidor nivel normal |
| `--mt-primario-hover` | `#006b63` | Hover / pressed de acciones primarias |
| `--mt-advertencia` | `#f2a900` | Franja del aviso degradado |
| `--mt-advertencia-medidor` | `#b07c00` | Segmentos llenos en nivel advertencia (≥ 3:1 sobre blanco y sobre vacío) |
| `--mt-advertencia-fondo` | `#fff4d6` | Fondo del aviso degradado |
| `--mt-advertencia-texto` | `#7a5200` | Texto sobre fondo de advertencia (contraste ≥ 4.5:1) |
| `--mt-critico` | `#d64545` | Medidor nivel crítico; franja de error |
| `--mt-critico-fondo` | `#fde8e8` | Fondo de mensajes de error |
| `--mt-critico-texto` | `#a32a2a` | Texto en rojo (el `#d64545` no alcanza 4.5:1 en texto pequeño) |
| `--mt-foco` | `#00857c` | Anillo de foco |

### Tipografía

Una sola familia: **Atkinson Hyperlegible Next** (Google Fonts, pesos 400, 600 y 800), con *fallback*
`system-ui, sans-serif`. Diseñada para legibilidad máxima: cifras y letras inconfundibles (`0/O`, `1/l/I`).
Todas las cifras usan `font-variant-numeric: tabular-nums`.

| Token | Tamaño / alto de línea | Peso | Uso |
|---|---|---|---|
| `--mt-texto-xs` | 0.8125rem (13px) / 1.4 | 400 | Etiqueta de tipo de línea, ayudas |
| `--mt-texto-s` | 0.875rem (14px) / 1.45 | 400 | Texto secundario, nav, selector |
| `--mt-texto-m` | 1rem (16px) / 1.5 | 400 | Cuerpo |
| `--mt-texto-l` | 1.25rem (20px) / 1.35 | 600 | Número de línea |
| `--mt-texto-xl` | 1.5625rem (25px) / 1.25 | 800 | Saludo "Hola, {nombre}" |
| `--mt-texto-cifra` | 2rem (32px) / 1 | 800 | Porcentaje del medidor |

Reglas: texto en *sentence case* (nunca etiquetas en mayúsculas sostenidas); sin palabras resaltadas con otro color
dentro de un título; longitud de línea ≤ 70 caracteres.

### Espaciado, forma y movimiento

| Token | Valor | Uso |
|---|---|---|
| `--mt-esp-1` … `--mt-esp-7` | 4, 8, 12, 16, 24, 32, 48 px | Escala única de márgenes y rellenos |
| `--mt-radio-control` | 6px | Botones, selector, etiquetas |
| `--mt-radio-panel` | 10px | Paneles |
| `--mt-borde` | `1px solid var(--mt-linea)` | Único estilo de borde |
| `--mt-ancho-contenido` | 960px | Ancho máximo del contenido |
| `--mt-duracion` | 600ms | Animación de llenado del medidor |

Sin `box-shadow` (salvo el anillo de foco). Jerarquía por espacio, borde y peso tipográfico.

## 3. Shell

```
┌──────────────────────────────────────────────────────────────────────────┐
│ MiTelco      Mi consumo   Mis facturas          Cliente de demostración ▾ │  ← header blanco, borde inferior
│              ━━━━━━━━━━                                                    │  ← activo: subrayado primario 3px
└──────────────────────────────────────────────────────────────────────────┘
   (fondo --mt-fondo; <main> centrado, máx. 960px, contenido alineado a la izquierda)
```

- **Marca:** "MiTelco" en peso 800, `--mt-texto-l`, color `--mt-primario`, como texto (sin logo de imagen).
- **Navegación:** enlaces `--mt-texto-s` peso 600 color `--mt-tinta-suave`; el activo en `--mt-tinta` con subrayado
  de 3px `--mt-primario` pegado al borde inferior del header (`routerLinkActive`).
- **Selector de cliente:** `<label>` visible "Cliente de demostración" + `<select>` nativo estilizado (borde, radio
  control, flecha propia). Alineado a la derecha.
- **Móvil (< 640px):** marca y selector en la primera fila; navegación en una segunda fila con scroll horizontal.
- **Páginas locales** ("Próximamente", "Página no encontrada", "Módulo no disponible"): mismo patrón que los mensajes
  de §4.4, con un único botón de acción cuando aplica ("Reintentar").

## 4. Mi consumo

```
Hola, Ana Quispe                                   ← --mt-texto-xl, peso 800
Documento ****9632                                 ← --mt-texto-s, --mt-tinta-suave

┌─ panel (superficie, borde, radio panel) ──────────────────────────────────┐
│ 987 654 321                                                    46.3 %     │ ← número (l, 600)  · cifra (800)
│ Postpago · Postpago Ilimitado 69.90                                        │ ← etiqueta + plan (s, suave)
│ ▮▮▮▮▮▮▮▮▮▯▯▯▯▯▯▯▯▯▯▯                                                     │ ← medidor 20 segmentos
│ 18.5 GB de 40.0 GB usados                                     320 min     │ ← (s, suave)
├───────────────────────────────────────────────────────────────────────────┤ ← divisor entre líneas
│ 912 345 678                                                    70.0 %     │
│ …                                                                          │
└───────────────────────────────────────────────────────────────────────────┘
```

> Formato de cifras (spec §6.2): GB y porcentaje siempre con 1 decimal y punto (`40.0 GB`, `46.3 %`); minutos enteros.

### 4.1 Lista de líneas

Un **único panel** con las líneas separadas por divisores (no una tarjeta flotante por línea). Relleno interno
`--mt-esp-5`; separación entre líneas `--mt-esp-5`.

### 4.2 El medidor (protagonista)

- **20 segmentos** (5 % cada uno) en una fila: `display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px`;
  cada segmento de 12px de alto y radio 2px. Ancho: 100 % del panel (máx. 480px en escritorio).
- Segmentos llenos: `round(porcentaje / 5)`, con mínimo 1 si el porcentaje es > 0.
- Color de los segmentos llenos por nivel: normal `--mt-primario` · advertencia `--mt-advertencia-medidor` ·
  crítico `--mt-critico`. Vacíos: `--mt-medidor-vacio`.
- **Además del color**, el nivel se refuerza con forma: en **crítico** el último segmento lleno parpadea una vez al
  cargar y el porcentaje toma el color `--mt-critico-texto`; en advertencia, el porcentaje toma `--mt-advertencia-texto`.
- Accesibilidad: el contenedor es `role="progressbar"` con `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`
  y `aria-valuetext="46.3 % de datos usados"`; los segmentos son decorativos (`aria-hidden`).
- **Única animación de la página:** al cargar, los segmentos se llenan de izquierda a derecha en `--mt-duracion`
  (escalonado de 30ms por segmento). Con `prefers-reduced-motion: reduce`, sin animación.
- Línea sin datos (`datosTotalesGB == 0`): en lugar del medidor, el texto "Sin datos incluidos" en `--mt-tinta-suave`.

### 4.3 Etiqueta de tipo

"Postpago" / "Prepago" como texto `--mt-texto-xs` peso 600 con borde `--mt-borde` y radio control (no relleno de
color). Seguida del plan.

### 4.4 Mensajes de estado

Mismo patrón para el aviso degradado y los errores: bloque con **franja izquierda de 4px**, fondo tintado, texto en el
color de texto correspondiente y un glifo SVG simple a la izquierda (16px).

| Estado | Franja | Fondo | Texto | Glifo |
|---|---|---|---|---|
| Degradado (`role="status"`) | `--mt-advertencia` | `--mt-advertencia-fondo` | `--mt-advertencia-texto` | Barras de señal con una tachadura |
| Error / 404 | `--mt-critico` | `--mt-critico-fondo` | `--mt-critico-texto` | Círculo con signo de exclamación |

El aviso degradado va **entre el saludo y el panel**, para que el cliente vea primero sus datos y luego por qué falta el consumo.

### 4.5 Carga

El texto "Cargando tu consumo…" y, debajo, un medidor vacío (20 segmentos `--mt-medidor-vacio`) con una pulsación suave de
opacidad. Con `prefers-reduced-motion`, sin pulsación.

### 4.6 Botones

Botón primario ("Reintentar"): fondo `--mt-primario`, texto blanco, peso 600, radio control, alto mínimo 40px;
hover `--mt-primario-hover`. Sin flechas ni íconos decorativos en el texto.

## 5. Accesibilidad (mínimo exigido)

- Contraste ≥ 4.5:1 en todo texto (por eso existen los tokens `*-texto`) y ≥ 3:1 en elementos gráficos con
  significado (WCAG 1.4.11): segmentos llenos vs. superficie y vs. vacíos. **Verificado** para los tres niveles.
- Foco visible en todo elemento interactivo: `outline: 2px solid var(--mt-foco); outline-offset: 2px`.
- Landmarks `header`, `nav`, `main`; un único `h1` por página ("Hola, {nombre}" o el título del mensaje).
- Objetivos táctiles ≥ 40px de alto.

## 6. Qué **no** hacer

- Tarjetas individuales con sombra por cada línea, degradados, glassmorphism.
- Etiquetas en MAYÚSCULAS, numeraciones decorativas (01/02/03), flechas `→` en botones.
- Animaciones de entrada en cada sección o hover animado en cada elemento.
- Colores literales en los componentes: siempre `var(--mt-…)`.

## 7. Implementación de los tokens en dos apps independientes

- Cada app tiene el **mismo** archivo `src/styles/_tokens.scss` con un mixin `@mixin mt-tokens { --mt-fondo: …; … }`.
- **shell:** aplica `@include mt-tokens` en `:root` (en `styles.scss`) y carga la fuente en `index.html`.
- **mf-consumo:** aplica `@include mt-tokens` en el `:host` de su **componente de página** (no en `:root`), para que
  funcione igual solo (puerto 4201) y dentro del shell, sin depender de los estilos globales del host. También carga la
  fuente en su `index.html` (modo standalone); dentro del shell la carga el shell.
- Si un token cambia, se cambia en **ambos** archivos `_tokens.scss` (a futuro: paquete compartido de *design tokens*).
