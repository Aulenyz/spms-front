# Sistema de diseño del front de SPMS (Aulenyx)

Estado: propuesta para adoptar de forma incremental.
Fecha de la auditoría: 2026-11-29. Base medida: `develop` en `c75c554`.
Alcance: `spms-front` (React 18, Vite 6, TypeScript 5.6, Tailwind 3.4). No cambia código de la app: este documento es la referencia que deben seguir los PR de front.

Convenciones del documento: "gz" es tamaño gzip. "Medido" significa que salió de `npm run build-dev`, de Lighthouse local o de un bundle de prueba con esbuild; "estimado" significa que se calculó a partir de esas medidas y debe confirmarse con el build real al implementarlo.

## Índice

0. Resumen y las 5 decisiones
1. Principios
2. Decisión de stack
3. Tokens de diseño
4. Catálogo de componentes base
5. Patrones de pantalla
6. Rendimiento: presupuestos y mejoras priorizadas
7. Accesibilidad y checklist de PR
8. Plan de migración por fases
- Anexo A. Línea base medida del repo
- Anexo B. Comparativa de librerías
- Anexo C. Fuentes

---

## 0. Resumen y las 5 decisiones

El front ya tiene bases sólidas: code splitting por ruta con `React.lazy`, `manualChunks` por vendor, TanStack Query con `staleTime` y `keepPreviousData`, modo oscuro definido por tokens (hoy apagado por decisión de producto) y una capa de componentes propios (`src/components/ui`, `src/components/io`, `src/components/shared`). Lo que falta es consistencia y accesibilidad, no una librería nueva.

Cifras clave medidas (detalle en el Anexo A):

| Métrica | Valor medido |
|---|---|
| JS inicial (entry + dependencias estáticas, pantalla de login) | 83,1 KB gz |
| JS al entrar a `/auth` (login completo) | 144,7 KB gz |
| JS al entrar a `/home` autenticado | 248,3 KB gz |
| JS al entrar al listado de facturas | 216,5 KB gz |
| CSS bloqueante en `/auth` | 57 KB transferidos (53,0 `index` + 3,0 `vendor-ui` + 1,1 CSS de Google Fonts) |
| De ese CSS, Font Awesome | aprox. 24,7 KB gz (124 KB sin comprimir) más 157 KB de fuente `woff2` (solo `solid`; `brands` y `regular` se piden si se usan) |
| Lighthouse móvil simulado en `/auth` | Rendimiento 83, Accesibilidad 86, FCP 3,4 s, LCP 3,6 s, TBT 0 ms, CLS 0 |
| Recursos que bloquean el render en `/auth` | ahorro estimado por Lighthouse: 1.810 ms (Google Fonts 948 ms, `index.css` 1.355 ms) |

Las 5 decisiones principales:

1. **No se adopta una librería de componentes completa.** Se mantiene Tailwind 3.4 y los componentes propios, y se añade una capa fina de primitivas headless (`radix-ui`) más componentes copiados al repo al estilo shadcn. Mantine queda descartada (la v9 exige React 19.2) y Untitled UI / Catalyst / Tailwind Plus quedan descartadas por exigir Tailwind 4 y/o licencia.
2. **Tokens semánticos como CSS variables, mapeados en `tailwind.config.js`.** Se consolidan los dos sistemas actuales (`--tw-*` del kit y `--accent/--surface/...` de `index.css`) en uno, se corrigen los contrastes que hoy fallan AA y se reemplazan los valores arbitrarios (`rounded-[22px]`, `z-[9999]`, `text-[11px]`) por escalas con nombre.
3. **Rendimiento antes que apariencia.** Orden de ataque: fuente variable autoalojada, sacar de la carga inicial del shell los modales pesados (`RegisterPaymentModal`, `SettingsModal`, `SchoolYearModal`, `AssistantChat`), quitar `framer-motion` del login y reemplazar Font Awesome por iconos SVG tree-shakeables (Lucide). Presupuestos medibles verificados en CI.
4. **Accesibilidad como requisito de componente, no de pantalla.** Modal/Drawer, Select/Combobox, Tabs, Tooltip y menús pasan a primitivas con foco, teclado y ARIA resueltos. `FormField` asocia siempre `label` e `input` (hoy el `Input` tiene `htmlFor="email"` fijo).
5. **Migración por adaptadores, sin reescritura.** Cada componente nuevo conserva las props del existente (`CenterModal`, `LeftModal`, `RightModal`, `DropdownSelect`, `SearchSelect`) para migrar los 100+ puntos de uso sin tocarlos, y se retira lo viejo cuando no quedan usos. Nueve fases (0 a 8), de la más barata a la más grande (sección 8).

---

## 1. Principios

1. **Sobrio y educativo.** Interfaz limpia, color con propósito: el color de identidad de cada módulo (`data-tone`) es el único acento decorativo; el resto es neutro. Sin gradientes ni sombras que compitan con los datos.
2. **Denso pero legible.** Es una herramienta de trabajo diario para secretaría y administración. Texto base 14 px, mínimo 12 px (11 px solo en etiquetas en mayúsculas). Nada de 9-10 px.
3. **Responsive real.** Se diseña primero para 360 px y se escala. Las tablas con muchas columnas se desplazan dentro de su tarjeta; las acciones críticas siguen visibles en móvil.
4. **Accesible por defecto (WCAG 2.2 AA).** Contraste, foco visible, teclado completo, nombres accesibles, objetivos táctiles de al menos 24 px (preferible 40 px en móvil).
5. **Consistente.** Una forma de hacer cada cosa: un botón, un modal, una tabla, un selector. Si falta una variante se añade al componente, no se improvisa en la pantalla.
6. **Rápido.** La velocidad es parte del diseño: presupuestos de bundle y Web Vitals (sección 6) tienen el mismo peso que la guía visual.
7. **Estados siempre.** Todo dato tiene estados de carga, vacío, error y sin permiso, resueltos con los componentes estándar.
8. **El humano decide.** Lo que propone la IA nunca se aplica solo: se muestra como sugerencia y la persona confirma.
9. **Movimiento con criterio.** Solo para explicar cambios de estado (aparición de un panel, confirmación). Respeta `prefers-reduced-motion`.

---

## 2. Decisión de stack

### 2.1 Qué se elige

| Capa | Decisión | Instalar | Peso (gz, medido con esbuild, techo) |
|---|---|---|---|
| Estilos | Tailwind 3.4 actual + tokens CSS (sección 3). Tailwind 4 queda como decisión posterior (fase 8) | nada | 0 |
| Primitivas accesibles | Radix a través del paquete unificado `radix-ui` | `npm i radix-ui` (1.8.1) | Dialog 14,2 KB; Dialog+Popover+DropdownMenu+Tooltip+Tabs 38,0 KB; con Select, Checkbox y Switch (8 primitivos) 46,6 KB |
| Combobox y paleta de comandos | `cmdk` sobre Popover/Dialog de Radix (patrón shadcn) | `npm i cmdk` (1.1.1) | 17,9 KB solo; Radix (5 primitivos) + `cmdk` juntos 42,3 KB |
| Variantes de componentes | `class-variance-authority` y `clsx` (ya instalado). Sin `tailwind-merge` | `npm i class-variance-authority` (0.7.1) | 0,56 KB |
| Iconos | Lucide por importación nombrada | `npm i lucide-react` (1.84.0) | 30 iconos = 4,4 KB; 121 iconos (los que usa hoy el repo) estimado 15-18 KB |
| Tablas | Componente `DataTable` propio sobre el HTML y `table-shell` actuales. TanStack Table v9 solo si una pantalla necesita ordenar/seleccionar en cliente | opcional `@tanstack/react-table` (9.3.1) | opcional 11,9 KB |
| Virtualización | Solo para listas en cliente de más de 200 filas | opcional `@tanstack/react-virtual` (3.14.29) | opcional 11,3 KB |
| Toasts | Mantener `react-toastify` detrás de una fachada `notify`; migrar a Sonner es opcional | opcional `sonner` (2.0.8) | Sonner 9,7 KB frente a 9,8 KB de react-toastify: el peso no cambia |
| Gráficas | Mantener Chart.js (ya registra solo lo necesario) | nada | Chart.js (barras + dona) 61,0 KB frente a Recharts 135,3 KB |
| Fuente | Plus Jakarta Sans variable autoalojada | `npm i @fontsource-variable/plus-jakarta-sans` (5.3.0) | 27,3 KB `woff2` latino, todos los pesos |
| Motion | CSS para microinteracciones; `framer-motion` solo con `LazyMotion` si hace falta | nada | quita 37,2 KB gz del login |
| Formularios | Mantener `react-hook-form` + `yup` | nada | 0 |
| Selector de fechas | Mantener `react-datepicker` pero fuera del shell; evaluar `react-day-picker` 10 en la fase 7 | nada ahora | hoy 45,2 KB (`vendor-date`); `react-day-picker` 20,5 KB (medido) |

### 2.2 Por qué Radix y no otra cosa

El repo tiene 29 archivos con modales propios, 20 con `DropdownSelect` y 11 con `SearchSelect`, ninguno con trampa de foco, restauración de foco ni `aria` completo (`CenterModal` tiene `role="dialog"` pero un `id` fijo `center-modal-title`; `LeftModal`/`RightModal` no tienen rol ni `aria-modal`). Eso es lo que más conviene delegar a primitivas probadas, y es lo único que se necesita de una librería: el resto (botones, tarjetas, tablas, badges) ya existe y se normaliza con tokens.

Razones concretas para `radix-ui`:

- **Peso medido menor.** Para el mismo conjunto (Dialog, Popover, Menu, Tooltip, Tabs) Radix pesa 38,0 KB gz frente a 76,4 KB gz de Base UI (93,2 KB con Combobox) en el mismo bundle de prueba; el paquete unificado permite importar solo lo usado.
- **Compatible con React 18** (peer `^16.8 || ^17 || ^18 || ^19`). Base UI, React Aria, Headless UI y Ark UI también lo son, pero Mantine 9 no.
- **Encaja con "componentes copiados al repo".** shadcn/ui es ese patrón sobre Radix o Base UI; el changelog oficial confirma que Radix sigue soportado y que cada actualización sale para ambas bases. La migración posterior a Base UI, si algún día conviene, puede hacerse componente a componente y coexistir.
- **Sin dependencia de runtime de estilos.** Solo atributos `data-state` que Tailwind 3.4 consume con `data-[state=open]:`.

Lo que Radix no trae: Combobox, Toast ni DatePicker. Por eso `cmdk` para el combobox/paleta y se mantiene `react-datepicker` o se evalúa `react-day-picker`.

### 2.3 Alternativas descartadas (y cuándo reconsiderar)

| Alternativa | Veredicto | Motivo |
|---|---|---|
| **shadcn/ui vía CLI** | Descartada como herramienta, adoptada como patrón | La CLI genera código para su propia convención de tokens y Tailwind; aquí ya hay un kit de plugins propio (`src/assets/plugins`, 25 plugins, 2.429 líneas) y tokens existentes. Se copian los patrones a mano. Desde julio de 2026 shadcn usa Base UI por defecto en proyectos nuevos; el repo no es nuevo y Radix sigue soportado. |
| **Base UI** (`@base-ui/react` 1.9.0) | Segunda opción, vigilar | Estable desde 1.0.0 (dic. 2025), 37 componentes incluyendo Combobox, Drawer, Toast y Field, y es la base por defecto de shadcn desde julio de 2026. Pesa más en el bundle de prueba (Dialog 23,9 KB, Tooltip 34,0 KB, Combobox 51,9 KB, Toast 26,3 KB). Reconsiderar si se quiere Combobox y Toast del mismo proveedor y el presupuesto lo permite. |
| **React Aria Components** (1.22.1) | Descartada ahora | La mejor accesibilidad e internacionalización (DatePicker, Calendar, Table, 13 calendarios, RTL), pero un DatePicker pesa 60,1 KB gz y un ComboBox/Select 52,5 KB, y su modelo de estilos exige reescribir los componentes. Reconsiderar solo para el selector de fechas si falla `react-datepicker`. |
| **Headless UI** (2.2.10) | Descartada | Cubre Dialog, Menu, Listbox, Combobox, Popover y Tabs, pero sin tooltip, toast ni fechas; en el bundle de prueba 66,6 KB gz para un subconjunto. Menos cobertura que Radix y más peso. |
| **Ark UI** (5.40.1) | Descartada | 45+ componentes agnósticos de framework basados en máquinas de estado; es potente pero introduce otro modelo mental y no aporta nada que Radix no cubra para este caso. |
| **Mantine** (9.8.3) | Descartada | La v9 exige React 19.2 en todos los paquetes `@mantine/*`. Además impone su propio sistema de estilos y tema, que chocaría con Tailwind y los tokens. |
| **Tailwind Plus / Catalyst** | Descartada | Es de pago y se apoya en Headless UI; el valor está en plantillas de marketing y aplicación genéricas, no en este dominio. Útil solo como inspiración visual. |
| **Untitled UI React** | Descartada | Base MIT sobre React Aria y Tailwind 4.3, con PRO de pago (desde 349 USD). Exige migrar a Tailwind 4 y a su sistema de tokens. |
| **Tailwind 4 ahora** | Aplazada | Requiere Safari 16.4+, Chrome 111+, Firefox 128+; los plugins JS del kit y `safelist` necesitan `@config`/`@source inline`. Es viable, pero no aporta nada a corto plazo y aumenta el riesgo. Los tokens de la sección 3 se escriben como CSS variables precisamente para que el salto a `@theme` sea mecánico. |
| **Reescribir con otro kit** | Descartada | No hay presupuesto de riesgo para tocar 198 `.tsx`. |

### 2.4 Qué se queda como está

- `react-hook-form` + `yup`, `@tanstack/react-query`, `react-router-dom`, `chart.js`, `react-dropzone`, `browser-image-compression`, `clsx`.
- Los componentes de tarjeta, cabecera de página, listados y paginador existentes (`DataTableCard`, `PageHeader`, `Pager`, `EmptyState`, `DetailSection`, `MetricCard`, `SectionTabs`): se tokenizan y se les corrigen detalles de a11y, no se reemplazan.

---

## 3. Tokens de diseño

### 3.1 Problema actual

Hay dos sistemas de tokens que conviven:

1. El kit de plugins (`tailwind.config.js` + `src/assets/plugins/*`): variables `--tw-primary`, `--tw-gray-*`, etc., con paleta y sombras de otro producto (naranja de marca `#FF6F1E`, `coal`, `boxShadows` por modo).
2. El sistema propio de `src/index.css` (`:root`): `--surface`, `--text-primary`, `--accent`, `--border-soft`, `--shadow-card`, `data-tone` por módulo.

Los puentes entre ambos son parciales (`--tw-primary: var(--accent)`). Consecuencias medidas: 519 de 581 `style={{...}}` inline son `var(--...)` porque Tailwind no expone los tokens propios (por ejemplo `src/modules/organization/OrganizationRoleForm.tsx`, `src/modules/organization/OrganizationForm.tsx`), 446 valores arbitrarios de Tailwind (`[...]`) y 10 radios distintos (`rounded-[10|12|14|16|18|20|22|24|28|32px]`, más `--radius-card: 26px`). Z-index: 29 usos de `z-[9999]`, 2 de `9998`, uno de `10000` y el contenedor de toasts en `20000`.

### 3.2 Contraste: valores a corregir (medido)

Ratios calculados sobre blanco (AA exige 4,5:1 para texto normal y 3:1 para texto grande y componentes de interfaz):

| Token | Valor actual | Ratio | Valor propuesto | Ratio |
|---|---|---|---|---|
| `--text-tertiary` | `#8a90a8` | 3,16 (falla; Lighthouse lo marca en `/auth`) | `#646a88` | 5,30 (4,66 sobre `--surface-soft`) |
| `--accent` sky | `#0284c7` | 4,10 (falla con texto blanco) | `#0369a1` | 5,93 |
| `--accent` emerald / `--success` | `#059669` | 3,77 | `#047857` | 5,48 |
| `--accent` amber / `--warning` | `#d97706` | 3,19 | `#b45309` | 5,02 |
| `--accent` teal | `#0d9488` | 3,74 | `#0f766e` | 5,47 |
| `--accent` pink | `#db2777` | 4,60 (pasa, pero 3,91 sobre su tinte) | `#be185d` | 6,04 |
| `--danger` | `#e11d48` | 4,70 (3,91 sobre `--danger-soft`) | `#be123c` | 5,24 sobre `--danger-soft` |
| `--text-tertiary` en oscuro | `#8186ad` | 3,80 sobre `--surface-soft` | `#9499c0` | 4,85 |

Esto afecta al texto de los botones primarios de los módulos sky, emerald, amber y teal (texto blanco sobre fondo de acento), a las etiquetas de estado y a todo el texto terciario. Se cambia solo el valor del token, sin renombrar, para que no haya que tocar pantallas.

### 3.3 Paleta (CSS variables)

Se conserva la nomenclatura existente de `index.css` (ya usada en cientos de sitios) y se añaden los tokens que faltan. Pegar en `src/styles/tokens.css` e importar desde `index.css`:

```css
/* src/styles/tokens.css */
@layer base {
  :root {
    /* Superficies y texto */
    --app-bg: #f5f6fa;
    --surface: #ffffff;
    --surface-muted: #f9fafc;
    --surface-soft: #eef0f6;
    --surface-overlay: #ffffff;               /* modales, popovers, menús */
    --text-primary: #1b2038;                  /* 16,0:1 */
    --text-secondary: #555c78;                /* 6,6:1 */
    --text-tertiary: #646a88;                 /* 5,3:1 (antes #8a90a8, 3,16:1) */
    --text-on-accent: #ffffff;
    --border-soft: rgba(31, 37, 68, 0.09);
    --border-strong: rgba(31, 37, 68, 0.17);
    --focus-ring: #2563eb;                    /* 5,2:1 sobre blanco; no depende del acento del módulo */

    /* Estado (siempre texto + icono, nunca solo color) */
    --success: #047857;  --success-soft: #d1fae5;
    --warning: #b45309;  --warning-soft: #fef3c7;
    --partial: #a16207;  --partial-soft: #fef9c3;
    --danger:  #be123c;  --danger-soft:  #ffe4e6;
    --info:    #0369a1;  --info-soft:    #e0f2fe;

    /* Acento del módulo (se redefine con [data-tone]) */
    --tone-bright: #818cf8;
    --accent: #4f46e5;                        /* 6,3:1 con texto blanco */
    --accent-deep: #3730a3;
    --accent-soft: #e0e7ff;

    /* Radios: 5 pasos (sustituyen los 10 valores arbitrarios) */
    --radius-sm: 8px;      /* chips, inputs pequeños */
    --radius-md: 12px;     /* botones, inputs, menús */
    --radius-lg: 16px;     /* tarjetas internas, tablas */
    --radius-xl: 22px;     /* tarjetas de página, modales, cabeceras */
    --radius-full: 9999px;

    /* Sombras */
    --shadow-card: 0 1px 2px rgba(27, 32, 56, 0.05), 0 8px 24px rgba(27, 32, 56, 0.05);
    --shadow-soft: 0 8px 22px rgba(31, 37, 68, 0.06);
    --shadow-pop: 0 10px 30px rgba(27, 32, 56, 0.14);     /* menús, popovers */
    --shadow-modal: 0 24px 60px rgba(27, 32, 56, 0.22);   /* modales y drawers */

    /* Movimiento */
    --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
    --ease-standard: cubic-bezier(0.2, 0, 0, 1);
    --dur-fast: 120ms;
    --dur-base: 200ms;
    --dur-slow: 300ms;

    /* Puente temporal con el kit (se elimina en la fase 3) */
    --tw-primary: var(--accent);
    --tw-primary-active: var(--accent-deep);
    --tw-primary-light: var(--accent-soft);
  }

  [data-tone="sky"]     { --tone-bright: #38bdf8; --accent: #0369a1; --accent-deep: #075985; --accent-soft: #e0f2fe; }
  [data-tone="violet"]  { --tone-bright: #a78bfa; --accent: #7c3aed; --accent-deep: #5b21b6; --accent-soft: #ede9fe; }
  [data-tone="emerald"] { --tone-bright: #34d399; --accent: #047857; --accent-deep: #065f46; --accent-soft: #d1fae5; }
  [data-tone="pink"]    { --tone-bright: #f472b6; --accent: #be185d; --accent-deep: #9d174d; --accent-soft: #fce7f3; }
  [data-tone="amber"]   { --tone-bright: #fbbf24; --accent: #b45309; --accent-deep: #92400e; --accent-soft: #fef3c7; }
  [data-tone="teal"]    { --tone-bright: #2dd4bf; --accent: #0f766e; --accent-deep: #115e59; --accent-soft: #ccfbf1; }
  [data-tone="indigo"]  { --tone-bright: #818cf8; --accent: #4f46e5; --accent-deep: #3730a3; --accent-soft: #e0e7ff; }

  .dark {
    --app-bg: #12142a;
    --surface: #1b1e3a;
    --surface-muted: #20244a;
    --surface-soft: #272b55;
    --surface-overlay: #20244a;
    --text-primary: #f1f2ff;
    --text-secondary: #b4b8d8;
    --text-tertiary: #9499c0;
    --border-soft: rgba(255, 255, 255, 0.08);
    --border-strong: rgba(255, 255, 255, 0.15);
    --focus-ring: #93c5fd;
    --success: #34d399; --success-soft: rgba(52, 211, 153, 0.16);
    --warning: #fbbf24; --warning-soft: rgba(251, 191, 36, 0.16);
    --partial: #fde047; --partial-soft: rgba(253, 224, 71, 0.16);
    --danger:  #fb7185; --danger-soft:  rgba(251, 113, 133, 0.16);
    --info:    #7dd3fc; --info-soft:    rgba(125, 211, 252, 0.16);
    --shadow-card: 0 16px 40px rgba(0, 0, 0, 0.35);
    --shadow-soft: 0 10px 26px rgba(0, 0, 0, 0.28);
    --shadow-pop: 0 14px 36px rgba(0, 0, 0, 0.5);
    --shadow-modal: 0 28px 70px rgba(0, 0, 0, 0.6);
  }

  .dark [data-tone], .dark[data-tone] {
    --accent: var(--tone-bright);
    --accent-soft: color-mix(in srgb, var(--tone-bright) 18%, transparent);
    --text-on-accent: #0b0d1c;
  }

  /* Movimiento reducido: se anulan duraciones y animaciones decorativas */
  @media (prefers-reduced-motion: reduce) {
    :root { --dur-fast: 0.01ms; --dur-base: 0.01ms; --dur-slow: 0.01ms; }
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      scroll-behavior: auto !important;
      transition-duration: 0.01ms !important;
    }
  }

  /* Foco visible unificado (WCAG 2.4.7, 2.4.11) */
  :where(a, button, input, select, textarea, summary, [role="button"], [role="tab"], [tabindex]):focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
    border-radius: var(--radius-sm);
  }
}
```

Notas:

- El modo oscuro hoy está apagado (`FORCE_LIGHT_MODE = true` en `src/app/providers/ThemeProvider.tsx`) por decisión de producto. La regla es: **todo componente nuevo usa solo tokens**, de modo que el oscuro funcione al reactivarlo, pero no se exige QA visual en oscuro hasta que se reactive. Hoy hay clases que lo romperían: `RightModal.tsx` usa `bg-white` fijo, y hay 22 usos de `bg-white` y 112 de colores crudos (`text-red-500`, `bg-slate-*`, `text-gray-*`).
- Los colores de gráficas (`METHOD_COLORS` en `src/modules/home/Dashboard/Dashboard.tsx`) son hex fijos; se leen de tokens en la fase 4.
- `[data-tone]` sigue siendo la identidad de cada módulo (`src/app/navigation/menu.ts`).

### 3.4 Tipografía

- Familia: **Plus Jakarta Sans variable**, autoalojada con `@fontsource-variable/plus-jakarta-sans` (el archivo latino cubre todo el español y pesa 27,3 KB `woff2` para todos los pesos). Se elimina el `<link>` a Google Fonts de `index.html`, que hoy es CSS bloqueante de otro origen (Lighthouse: 948 ms de ahorro estimado solo en ese recurso).

```ts
// src/main.tsx
import "@fontsource-variable/plus-jakarta-sans/wght.css";
```

```html
<!-- index.html: precarga del archivo latino (ajustar el nombre con hash tras el build) -->
<link rel="preload" as="font" type="font/woff2" crossorigin
      href="/assets/plus-jakarta-sans-latin-wght-normal.woff2">
```

- Escala (se mantienen los nombres ya definidos en `tailwind.config.js`, que existen en el código):

| Clase | px / interlínea | Uso |
|---|---|---|
| `text-2xs` | 11 / 12 | Solo etiquetas en mayúsculas y contadores (mínimo absoluto) |
| `text-xs` | 12 / 16 | Texto auxiliar, cabeceras de tabla, ayudas de campo |
| `text-sm` | 14 / 20 | **Texto base de la app**, celdas, campos, botones |
| `text-md` | 15 / 22 | Texto destacado, descripciones de cabecera |
| `text-base` | 16 / 24 | Cuerpo en pantallas de lectura y móvil |
| `text-lg` | 18 / 28 | Título de tarjeta o sección |
| `text-xl` | 20 / 28 | Título de modal y de página en móvil |
| `text-2xl` | 24 / 32 | Título de página en escritorio |

- Pesos permitidos: 400, 500, 600, 700. Se retira `font-extrabold` (800; hoy en el título de `CenterModal`). Números en tablas con `tabular-nums`.
- Prohibido: `text-4xs`, `text-3xs` y `text-[10px]`/`text-[9px]` (hoy 5 usos de `text-4xs`, 8 de `text-[10px]`). Los 26 usos de `text-[11px]` pasan a `text-2xs`.

### 3.5 Espaciado y layout

Se usa la escala de 4 px de Tailwind (`1 = 4 px`). No se añaden valores arbitrarios de espaciado: si hace falta una pausa distinta, se revisa el diseño. Reglas:

- Separación entre bloques de una pantalla: `space-y-6` (24 px); entre campos de un formulario: `space-y-4`; entre icono y texto: `gap-2`.
- Padding de tarjeta: `p-4` en móvil, `p-5`/`p-6` desde `sm`.
- Contenedor de página: ancho completo con `px-4 sm:px-6 xl:px-8`.
- Alturas de control: `h-8` (sm, filas de tabla y filtros), `h-10` (por defecto, formularios), `h-11` (táctil en móvil). Objetivo táctil mínimo 24 × 24 px (WCAG 2.5.8), recomendado 40 px.

### 3.6 Z-index

Capas con nombre. Reemplazan los `z-[9999]`, `z-[9998]`, `z-[10000]`, `z-[9000]` y el `20000` de `<ToastContainer>`:

| Token | Valor | Uso |
|---|---|---|
| `z-base` | 0 | Contenido |
| `z-sticky` | 10 | Cabeceras de tabla fijas |
| `z-header` | 20 | Barra superior |
| `z-sidebar` | 30 | Menú lateral |
| `z-dropdown` | 40 | Menús, popovers, selects |
| `z-overlay` | 50 | Fondo de modales y drawers |
| `z-modal` | 60 | Modales y drawers |
| `z-toast` | 70 | Notificaciones |
| `z-tooltip` | 80 | Tooltips |

Radix renderiza en un portal al final de `body`, así que el orden del DOM más estos valores resuelven los casos de modal sobre modal sin números mágicos.

### 3.7 Mapeo en `tailwind.config.js` (listo para pegar)

Se añade dentro de `theme.extend` (no sustituye lo existente; los nombres nuevos no chocan con `primary`, `success`, `danger`, `gray`, etc. del kit, que se retiran en la fase 3). El helper `alpha` usa `color-mix`, que `index.css` ya emplea, para soportar `bg-accent/10` con variables hex:

```js
// tailwind.config.js (parte superior)
const alpha = (variable) => ({opacityValue} = {}) =>
    opacityValue === undefined
        ? `var(${variable})`
        : `color-mix(in srgb, var(${variable}) calc(${opacityValue} * 100%), transparent)`;
```

```js
// dentro de theme.extend
colors: {
    app: alpha('--app-bg'),
    surface: {
        DEFAULT: alpha('--surface'),
        muted: alpha('--surface-muted'),
        soft: alpha('--surface-soft'),
        overlay: alpha('--surface-overlay'),
    },
    fg: {
        DEFAULT: alpha('--text-primary'),
        secondary: alpha('--text-secondary'),
        muted: alpha('--text-tertiary'),
        onaccent: alpha('--text-on-accent'),
    },
    line: {DEFAULT: alpha('--border-soft'), strong: alpha('--border-strong')},
    accent: {
        DEFAULT: alpha('--accent'),
        deep: alpha('--accent-deep'),
        soft: alpha('--accent-soft'),
        bright: alpha('--tone-bright'),
    },
    status: {
        success: {DEFAULT: alpha('--success'), soft: alpha('--success-soft')},
        warning: {DEFAULT: alpha('--warning'), soft: alpha('--warning-soft')},
        partial: {DEFAULT: alpha('--partial'), soft: alpha('--partial-soft')},
        danger: {DEFAULT: alpha('--danger'), soft: alpha('--danger-soft')},
        info: {DEFAULT: alpha('--info'), soft: alpha('--info-soft')},
    },
    focus: alpha('--focus-ring'),
},
borderRadius: {
    sm: 'var(--radius-sm)',
    md: 'var(--radius-md)',
    lg: 'var(--radius-lg)',
    xl: 'var(--radius-xl)',
    full: 'var(--radius-full)',
},
boxShadow: {
    card: 'var(--shadow-card)',
    soft: 'var(--shadow-soft)',
    pop: 'var(--shadow-pop)',
    modal: 'var(--shadow-modal)',
},
zIndex: {
    base: '0', sticky: '10', header: '20', sidebar: '30',
    dropdown: '40', overlay: '50', modal: '60', toast: '70', tooltip: '80',
},
transitionDuration: {fast: 'var(--dur-fast)', base: 'var(--dur-base)', slow: 'var(--dur-slow)'},
transitionTimingFunction: {out: 'var(--ease-out)', standard: 'var(--ease-standard)'},
keyframes: {
    'fade-in': {from: {opacity: '0'}, to: {opacity: '1'}},
    'fade-out': {from: {opacity: '1'}, to: {opacity: '0'}},
    'pop-in': {from: {opacity: '0', transform: 'translateY(4px) scale(0.98)'}, to: {opacity: '1', transform: 'none'}},
    'slide-in-right': {from: {transform: 'translateX(100%)'}, to: {transform: 'none'}},
    'slide-in-left': {from: {transform: 'translateX(-100%)'}, to: {transform: 'none'}},
    shimmer: {'100%': {transform: 'translateX(100%)'}},
},
animation: {
    'fade-in': 'fade-in var(--dur-base) var(--ease-out)',
    'pop-in': 'pop-in var(--dur-base) var(--ease-out)',
    'slide-in-right': 'slide-in-right var(--dur-slow) var(--ease-out)',
    'slide-in-left': 'slide-in-left var(--dur-slow) var(--ease-out)',
},
```

Uso: `bg-surface text-fg border border-line rounded-lg shadow-card`, `bg-accent text-fg-onaccent`, `bg-status-success-soft text-status-success`, `z-modal`. Con esto se elimina el patrón `style={{color: "var(--text-secondary)"}}` (519 usos) a medida que se tocan las pantallas.

Reglas sobre el kit actual (`src/assets/plugins/*`, clases `btn`, `input`, `select`, `table`, `card`, `badge`, `tabs`...): se siguen usando mientras los componentes de la sección 4 no los reemplacen, pero **no se añaden clases nuevas al kit ni a `index.css`**: las variantes nuevas van en el componente con `cva` y utilidades de Tailwind.

---

## 4. Catálogo de componentes base

Ubicación objetivo (se crea con la fase 1 y se llena por fases):

```text
src/components/ui/        primitivos de presentación (Button, Badge, Card, Skeleton, EmptyState...)
src/components/forms/     FormField, Input, Select, Combobox, DatePicker, Checkbox, Switch
src/components/overlay/   Dialog, Drawer, Popover, Tooltip, DropdownMenu, Command
src/components/data/      DataTable, Pager, FilterBar, StatTile
src/components/feedback/  notify (toasts), ErrorState, InlineAlert
src/lib/cn.ts             export const cn = (...i) => clsx(i)
```

Hoy los componentes están repartidos en `src/components/io` (formularios), `src/components/ui` (presentación) y `src/components/shared` (modales y tooltip). La migración mueve archivos solo cuando se reescribe el componente; no se hace un renombrado masivo.

Reglas generales de todo componente:

1. Acepta `className` y reenvía `ref` y atributos nativos (`React.forwardRef`, props del elemento HTML).
2. Variantes con `cva` y tokens; sin colores crudos ni `style` inline.
3. Estados explícitos: `loading`, `disabled`, `invalid` y, en los de datos, vacío y error.
4. Nombre accesible obligatorio por tipos (por ejemplo, un `IconButton` exige `label`).
5. Iconos con `aria-hidden` cuando acompañan texto; hoy 334 de 340 `<i className="fa ...">` carecen de `aria-hidden`.

### 4.1 Inventario: qué existe, qué se migra, qué se crea

Medido en el repo (conteo de archivos o usos):

| Componente | Hoy (ruta) | Usos | Acción |
|---|---|---|---|
| Button | clase `btn` del kit (`src/assets/plugins/components/btn.js`); 141 usos de `btn`, 129 de `btn-sm`; además 33 `<button>` con Tailwind suelto, `icon-button`, `row-action` en `index.css` | 223 `<button>` | **Crear** `Button` y `IconButton`; migrar por adaptador (`btn btn-sm btn-primary` equivale a `<Button size="sm">`) |
| Input / FormField | `src/components/io/Input.tsx` (con `htmlFor="email"` fijo), `TextareaInput`, `PasswordInput`; 46 archivos con `<input>` directo | 82 `<input>` directos, 8 `<Input>` | **Crear** `FormField`; migrar `Input`, `TextareaInput`, `PasswordInput` |
| Select nativo | `src/components/io/output/Select.tsx`, `SelectInput.tsx` | 9 archivos con `<select>` | Mantener nativo para listas cortas dentro de `FormField` |
| Select con buscador / Combobox | `src/components/io/input/DropdownSelect.tsx` (193 líneas, 69 usos), `SearchSelect.tsx` (199 líneas, 36 usos), `business/*Select.tsx` | 20 y 11 archivos | **Crear** `Select` y `Combobox` (Popover + cmdk); `DropdownSelect` y `SearchSelect` pasan a delegar en ellos con la misma API |
| DatePicker | `src/components/io/DatePicker.tsx`, `DateRangePicker.tsx`, `CalendarHeader.tsx` + 132 líneas de CSS `spms-date-calendar` | 11 archivos | Mantener; envolver en `FormField`; cargarlo fuera del shell (sección 6) |
| DataTable | HTML + clase `table-shell` (24 usos) dentro de `DataTableCard` (19 archivos, 75 usos); 1 tabla con clases propias; sin `scope="col"` en la mayoría (39 `scope` en 115 `<th>`), 0 `<caption>` | 23 archivos con `<table>` | **Crear** `DataTable` presentacional (columnas tipadas, estados); `DataTableCard` y `Pager` se conservan |
| Modal / Drawer | `src/components/shared/CenterModal.tsx` (33 usos), `LeftModal.tsx` (83), `RightModal.tsx` (25); `RegisterPaymentModal.tsx` con su propio `fixed inset-0`; `AssistantChat` con su propio panel | 29 archivos | **Crear** `Dialog` y `Drawer` sobre Radix; `CenterModal`/`LeftModal`/`RightModal` pasan a ser adaptadores con las props actuales |
| Card | `SurfaceCard`, `DataTableCard`, `DetailSection` (11 archivos), `MetricCard`; clases `surface-card`, `page-header` | 2 + 19 + 11 + 2 | **Migrar** a tokens; `Card` base con `cva` |
| Badge / Pill | `StatusBadge`/`Badge` (`detail-badge`), `billing-pill-*`, `EnrollmentStatusPill`, `GradeTypePill` (con `bg-blue-50`/`text-blue-900` crudos), `StudentGenderPill`, `CourseActivePill` | 9+ variantes | **Crear** `Badge` con tonos de estado; las pills de dominio pasan a mapear estado → tono |
| Tabs | `SectionTabs` (`section-tabs`), tabs del kit | 2 archivos | **Migrar** sobre `radix-ui` Tabs |
| EmptyState | `src/components/ui/feedback/EmptyState.tsx` | 33 archivos, 106 usos | **Migrar** (añadir variante `error` y acción) |
| Skeleton | no existe; `LoadingContent` (23 archivos, 87 usos) muestra un indicador | 0 | **Crear** |
| Toast | `react-toastify` directo en 46 archivos (137 usos) | 137 | **Crear** fachada `notify` |
| PageHeader | `src/components/ui/layout/PageHeader.tsx` (19 archivos, 58 usos) | 58 | **Migrar** (sin degradados innecesarios, breadcrumb opcional) |
| Tooltip / Menu | `src/components/shared/Tooltip.tsx`, `OptionsMenu`, `ExportMenu` (estado abierto y clic fuera a mano) | 4 + 2 | **Crear** `Tooltip` y `DropdownMenu` sobre Radix |
| Command palette | no existe | 0 | **Crear** (opcional, fase 7) |
| Icon | 340 `<i className="fa fa-...">` en 128 archivos, 121 iconos distintos | 340 | **Crear** `Icon` (Lucide) y mapa de equivalencias (fase 3) |

### 4.2 API propuesta

Los tipos son contratos de referencia; las variantes exactas pueden ajustarse sin romper la forma general.

**Button**

```tsx
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";   // primary = btn-primary; secondary = btn; ghost = btn-light
  size?: "sm" | "md" | "lg";                                // sm 32 px, md 40 px, lg 44 px
  loading?: boolean;          // muestra spinner, deshabilita y pone aria-busy
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  asChild?: boolean;          // para <Link> sin envolver
};
type IconButtonProps = Omit<ButtonProps, "children"> & {icon: IconName; label: string}; // label obligatorio
```

Reglas: una sola acción `primary` por vista o por pie de modal; las destructivas usan `danger` y confirmación; el texto del botón es un verbo ("Guardar cambios", no "Aceptar"). Estados: `loading` bloquea doble envío; `disabled` explica el motivo con tooltip cuando no es obvio.

**FormField, Input, Textarea**

```tsx
type FormFieldProps = {
  label: string;
  htmlFor?: string;            // se autogenera con useId si se omite; el hijo recibe id y aria-describedby
  required?: boolean;          // pinta asterisco y aria-required (texto "obligatorio" para lectores)
  hint?: string;               // ayuda bajo el campo
  error?: string;              // mensaje; el hijo recibe aria-invalid y aria-errormessage
  children: React.ReactNode | ((p: {id: string; describedBy?: string; invalid: boolean}) => React.ReactNode);
};
```

Reglas: el error aparece bajo el campo (no `absolute right-0` como hoy en `Input.tsx`, que se solapa en móvil), con icono y texto; se valida al salir del campo y al enviar; el primer campo con error recibe foco al enviar. Compatible con `react-hook-form` vía `register`/`Controller`.

**Select y Combobox**

```tsx
type Option<T extends string | number = string> = {value: T; label: string; description?: string; disabled?: boolean};
type SelectProps<T> = {value: T | null; onChange: (v: T | null) => void; options: Option<T>[];
  placeholder?: string; clearable?: boolean; disabled?: boolean; invalid?: boolean; loading?: boolean};
type ComboboxProps<T> = SelectProps<T> & {
  onSearch?: (q: string) => void;       // búsqueda remota con debounce de 250 ms
  emptyText?: string;                   // "Sin resultados para «q»"
  minChars?: number;
};
```

Reglas: menos de 8 opciones y sin búsqueda, `select` nativo; con búsqueda o remoto, `Combobox` (rol `combobox` + `listbox`, navegación con flechas, Escape cierra, `aria-activedescendant`). Muestra estados: cargando (esqueleto de 3 filas), vacío, error con reintentar. Mantiene `placeholderData: keepPreviousData` en la consulta para no parpadear (ya se hace en `CourseSearchSelect.tsx`).

**DatePicker**: envuelto en `FormField`, entrada de texto con formato `dd/MM/yyyy` además del calendario (teclado y lectores de pantalla), `min`/`max`, y `invalid`. Reglas: no depende del selector nativo del sistema (se mantiene el calendario con marca).

**DataTable**

```tsx
type Column<Row> = {
  id: string; header: string;
  cell: (row: Row) => React.ReactNode;
  align?: "start" | "end"; width?: string;
  numeric?: boolean;              // tabular-nums y alineación a la derecha
  sortable?: boolean;             // solo orden en servidor: dispara onSortChange
  hideBelow?: "sm" | "md" | "lg"; // oculta la columna en pantallas menores
  sticky?: boolean;
};
type DataTableProps<Row> = {
  caption: string;                // texto accesible (sr-only por defecto)
  columns: Column<Row>[];
  rows: Row[] | undefined;
  getRowId: (r: Row) => string | number;
  state: "loading" | "ready" | "error";
  error?: {message: string; onRetry: () => void};
  empty?: {title: string; description?: string; action?: React.ReactNode};
  onRowClick?: (r: Row) => void;  // además de un enlace real en la primera columna
  density?: "compact" | "comfortable";
  sort?: {id: string; dir: "asc" | "desc"}; onSortChange?: (s) => void;
  footer?: React.ReactNode;       // normalmente <Pager/>
};
```

Reglas: la paginación y el orden son del servidor (así funcionan hoy los listados, con `Pager`); `th scope="col"`, `aria-sort` en la columna activa; carga con 5-8 filas esqueleto del mismo alto; vacío con `EmptyState` y acción de crear o limpiar filtros; error con reintento; en móvil la tabla se desplaza horizontalmente dentro de su tarjeta con la primera columna fija. Virtualización: solo con listas en cliente de más de 200 filas (hoy, `ValidationConsole` en la carga masiva de estudiantes; `src/modules/student/bulk-upload/ValidationConsole.tsx`).

**Dialog y Drawer**

```tsx
type DialogProps = {open: boolean; onOpenChange: (o: boolean) => void;
  title: string; description?: string; size?: "sm" | "md" | "lg" | "xl";
  footer?: React.ReactNode; dismissible?: boolean; children: React.ReactNode};
type DrawerProps = DialogProps & {side?: "right" | "left"};
```

Reglas: `Dialog` para confirmaciones y formularios cortos (hasta 5 campos); `Drawer` (derecha) para crear/editar y detalle con formulario largo; los formularios con cambios sin guardar piden confirmación al cerrar. Radix aporta trampa de foco, retorno del foco al disparador, `Escape`, `aria-modal`, `aria-labelledby` único y bloqueo de scroll. Tamaños: sm 400 px, md 560 px, lg 720 px, xl 960 px, siempre `max-h` con scroll interno y `w-full` en móvil (drawer a pantalla completa). Un máximo de dos capas (un modal sobre un drawer).

**Card**

```tsx
type CardProps = {as?: "section" | "div" | "article"; padding?: "none" | "sm" | "md"; tone?: "default" | "muted" | "accent"};
// Subcomponentes: Card.Header (title, description, actions), Card.Body, Card.Footer
```

Una tarjeta por unidad de contenido; sin tarjetas dentro de tarjetas más de un nivel. Radio `rounded-xl`, sombra `shadow-card` solo en tarjetas de nivel página.

**Badge**

```tsx
type BadgeProps = {tone?: "neutral" | "success" | "warning" | "danger" | "info" | "accent"; icon?: IconName; dot?: boolean; children: string};
```

Siempre texto (no solo color) y contraste AA con los tokens `status-*`. Los estados de dominio (matrícula, factura, recibo) se mapean a un tono en un único archivo por dominio, no con clases de color en cada pill.

**Tabs**: sobre Radix Tabs (flechas izquierda/derecha, `aria-selected`, panel asociado). `Tabs.Trigger` admite contador. Cuando las pestañas son rutas (por ejemplo `/users`, `/users/roles`), se usa navegación real con `NavLink` y `aria-current="page"`.

**EmptyState**

```tsx
type EmptyStateProps = {title: string; description?: string; icon?: IconName; action?: React.ReactNode;
  variant?: "empty" | "filtered" | "error" | "forbidden"; compact?: boolean};
```

Variantes: sin datos (invita a crear), sin resultados por filtros (ofrece "Limpiar filtros"), error (con reintentar) y sin permiso (explica qué rol lo permite).

**Skeleton**: `<Skeleton className="h-4 w-32"/>` con `animate-pulse` desactivado bajo `prefers-reduced-motion`; presets `SkeletonRows`, `SkeletonCard`. Se usa en lugar de indicadores centrados cuando se conoce la forma (tablas, tarjetas, detalle). Mientras se carga, la altura se reserva (`min-h`) para evitar CLS.

**Toast (`notify`)**

```ts
notify.success("Rol creado.");
notify.error("No se pudo guardar.", {action: {label: "Reintentar", onClick}});
notify.promise(promise, {loading: "Guardando…", success: "Guardado", error: "No se pudo guardar"});
```

Una fachada fina en `src/components/feedback/notify.ts` sobre `react-toastify` (hoy). Los 137 usos se migran a `notify` por búsqueda y reemplazo; cambiar el motor a Sonner después toca un solo archivo. Reglas: un toast confirma una acción que ya terminó; los errores de formulario van junto al campo, no en toast; no más de 3 simultáneos; los mensajes de error siguen el patrón de `apiErrorMessage` en `src/app/query/queryClient.ts`; viven 4 s (8 s si llevan acción); contenedor con `role="status"`/`aria-live="polite"` (`assertive` para errores).

**PageHeader**

```tsx
type PageHeaderProps = {title: string; description?: string; icon?: IconName; eyebrow?: string;
  breadcrumb?: {label: string; to?: string}[]; actions?: React.ReactNode; tabs?: React.ReactNode};
```

Un único `h1` por pantalla (hoy solo `PageHeader`, `DetailHeader`, `AuthShell` y dos pantallas más lo emiten). Las acciones principales a la derecha; en móvil pasan debajo del título.

**Tooltip y DropdownMenu**: sobre Radix. El tooltip solo complementa (no es la única fuente de información) y se abre también con foco. `DropdownMenu` reemplaza el estado abierto/cerrado manual de `ExportMenu.tsx` y `OptionsMenu.tsx` (navegación con flechas, `Escape`, foco devuelto).

**Icon**

```tsx
<Icon name="users" size={16} />        // aria-hidden por defecto
<Icon name="alert" label="Atención" /> // role="img" con aria-label cuando es el único contenido
```

Mapa `src/components/ui/icons.ts` con importaciones nombradas de `lucide-react` (nunca importaciones dinámicas por nombre, para conservar el tree-shaking). Tamaños 14/16/20/24 px, trazo 1,75.

---

## 5. Patrones de pantalla

Todos los patrones usan los componentes de la sección 4 y respetan los estados (carga, vacío, error, sin permiso). Ejemplos existentes en el repo se indican como referencia de partida.

### 5.1 Listado con filtros y paginación

Estructura, igual en todas las listas:

1. `PageHeader` con título "Listado de …" y una frase. Sin acciones ni antetítulo.
2. `PageToolbar`: contadores por estado (`CountChip`) a la izquierda, cuando la API los entrega; acciones a la derecha (exportar y secundarias, y la principal "Nuevo …").
3. `DataTableCard`: título con el nombre en plural y filtros a la derecha (`FilterBar`, `FilterDropdown`, `SearchInput`).
4. Los registros: `table-shell` con `TableState`, o una rejilla de tarjetas con `ListState`, para cargando, error y vacío.
5. `Pager` en el pie; en tablas, 10 filas por defecto, y en tarjetas, un múltiplo de las columnas de la rejilla.

- Los filtros no llevan etiqueta visible: el texto de la opción sin valor dice qué filtra ("Todos los estados"). Filtran solos, sin botón. El buscador va al final.
- El estado de un registro es un punto de color con texto (`StatusDot`).
- La fila se abre con "Detalles" a la derecha (`TableDetailAction`). En teléfono esa columna queda fija y muestra solo la flecha.
- Se muestran en tarjetas los cursos, las materias, las áreas especializadas, las categorías de pago, las materias de un curso base y los representantes de un estudiante; las demás listas, en tabla. Encabezado, barra de acciones, filtros y estados son los mismos en los dos casos.
- Filtros en la URL (`useQueryParams`, ya existe) para que el enlace sea compartible y el botón atrás funcione; búsqueda con debounce de 300 ms (`useDebouncedValue`, ya existe); el cambio de filtro reinicia a la página 0.
- Consulta con `placeholderData: keepPreviousData` (ya usado en `ListSpecializationPage.tsx`, `OrganizationListPage.tsx`): la tabla no parpadea al paginar; se atenúa con `aria-busy` mientras refresca.
- Prefetch de la página siguiente al enfocar/pasar el cursor por "Siguiente" (`queryClient.prefetchQuery` con el mismo `staleTime`).
- Estados: carga inicial con filas esqueleto; vacío "Aún no hay X" con acción de crear; vacío filtrado con "Limpiar filtros"; error con reintento; sin permiso con `RequireAuthority`.
- Acciones de fila: en la última columna, con texto; un menú (`OptionsMenu`) cuando son tres o más. En teléfono la acción puede quedar como icono si conserva su nombre accesible.
- Exportaciones (Excel, PDF) en la `PageToolbar`, cargadas bajo demanda (`ExportExcelButton` ya es un chunk de 17,9 KB gz).

Referencia: `src/modules/student/ListStudentPage.tsx`.

### 5.2 Detalle con pestañas

`DetailHeader` (avatar/logo, nombre, `Badge` de estado, acciones) → `Tabs` → paneles con `DetailSection`/`Card`.

- Las pestañas que son rutas usan `NavLink`; las que son contenido, `Tabs`. El estado de la pestaña va en la URL (`?tab=`). Si no caben, saltan de línea; no se cortan.
- El título del encabezado se lee completo (salta de línea); una foto que no carga se reemplaza por las iniciales o el avatar genérico.
- Cada panel carga sus datos solo al abrirse (`enabled` según la pestaña activa) y se pre-carga al pasar el cursor.
- Imágenes con `width`/`height` y `alt` real (nombre) o `alt=""` si son decorativas; hoy `UserAvatar.tsx` y `DetailHeader.tsx` pintan `<img>` sin dimensiones ni `loading`.
- Referencia: `src/modules/organization/OrganizationDetailsPage.tsx`, `src/modules/course/template/CourseTemplateDetailsPage.tsx`.

### 5.3 Formulario de crear y editar

Siempre en panel lateral, con el mismo título que el botón que lo abre. Estructura: `FormIntro`, campos con `FormField` o la clase `form-label` (asterisco pegado, opcionales con "(opcional)") y `FormFooter` fijo con `Cancelar` y `Guardar`. Las ventanas centradas quedan para confirmaciones (`ConfirmDialog`) y decisiones cortas. Inactivar, anular o quitar siempre pide confirmación; las acciones que generan o copian usan `ConfirmDialog` con `tone="primary"`.

Referencia: `src/modules/student/StudentForm.tsx`.

- Validación con `react-hook-form` + `yup` (hoy solo 7 de 19 formularios usan `yupResolver`; los nuevos deben usarlo).
- Foco inicial en el primer campo; al enviar con errores, foco en el primer campo inválido y resumen accesible (`role="alert"`) si hay más de 3 errores.
- Éxito: cerrar, `notify.success`, y `invalidateQueries` de las claves afectadas (`queryKeys`).
- Error del servidor: mensaje en el propio formulario (`InlineAlert`) además de, si procede, marcar los campos devueltos por la API.
- Si hay cambios sin guardar, cerrar pide confirmación.
- Referencia a refactorizar: `src/modules/organization/OrganizationRoleForm.tsx` (JSX en líneas de más de 1.000 caracteres, etiquetas sin `htmlFor`).

### 5.4 Asistente en pasos

Para flujos largos (registrar pago, carga masiva, nueva matrícula): `Stepper` (lista ordenada `ol` con `aria-current="step"`) + un panel por paso + pie con `Atrás` / `Continuar`.

- Un paso = una decisión. Máximo 5 pasos. Mostrar el resumen de lo ya decidido en un panel lateral o encabezado.
- Cada paso valida antes de avanzar; los datos se conservan al retroceder; no se repiten datos ya ingresados (WCAG 3.3.7).
- El último paso es una pantalla de **confirmación** con el resumen y el botón de acción final; después, estado de éxito con siguientes acciones (imprimir, registrar otro).
- Cargar el asistente bajo demanda (`React.lazy`): `RegisterPaymentModal.tsx` tiene 804 líneas y 12,8 KB gz y hoy se carga en el shell.
- Referencia: `src/modules/billing/payment/RegisterPaymentModal.tsx`, `src/modules/student/bulk-upload/BulkUploadStudentPage.tsx`.

### 5.5 Tablero

`PageHeader` → fila de `StatTile` (4 máx. en escritorio, 2 en móvil) → tarjetas de gráfica y lista de actividad reciente.

- Cada tarjeta carga su propia consulta y muestra su propio esqueleto; el tablero no espera al dato más lento.
- Las gráficas se cargan con `React.lazy` y reservan altura fija (CLS 0); Chart.js ya registra solo barras, dona y tooltip (`Dashboard.tsx`); añadir alternativa textual (tabla o resumen `sr-only`) y colores desde tokens con contraste suficiente entre series; no comunicar solo con color.
- Cifras con `Intl.NumberFormat("es-DO")` (ya hay `money` en `domain/billing/Invoice.ts`).
- Estados: sin permiso financiero (hoy muestra solo el encabezado), sin datos del periodo, error parcial por tarjeta.

### 5.6 Pantalla de IA (sugerencias que la persona confirma)

La IA propone; nunca ejecuta ni guarda sola. Referencias actuales: `AssistantChat.tsx` (borradores de pago `pending → saving → done/discarded/error`) y las sugerencias de descripción en `OrganizationRoleForm.tsx`, `RoleForm.tsx`, `SubjectForm.tsx`.

Reglas:

1. **Identificar lo generado.** Toda salida de IA lleva la etiqueta "Sugerencia" (icono de destellos y texto) y se distingue visualmente del contenido confirmado.
2. **Confirmar o descartar explícitamente.** Botones `Usar sugerencia` / `Descartar` (y `Editar` cuando aplica). Nada se escribe en el servidor ni en el formulario hasta que se pulsa; tras aplicar, permitir deshacer.
3. **Mostrar qué va a pasar.** Una sugerencia que implica una acción (registrar un pago) muestra el detalle exacto (estudiante, facturas, monto, método) antes del botón de confirmar.
4. **Estados obligatorios:**

| Estado | Qué ve la persona |
|---|---|
| Apagado (`status.enabled === false`) | No se muestra el botón "Sugerir con IA"; donde la función es la esperada, un texto discreto "El asistente no está activo en esta organización" con enlace al responsable. Hoy `AssistantChat` devuelve `null` sin explicación. |
| Cargando | Botón con `loading` y esqueleto del texto; cancelable (el servicio ya soporta `signal`). |
| Sin cuota / límite alcanzado (si el backend lo expone, p. ej. 429) | `InlineAlert` de tono warning: "Se alcanzó el límite de uso del asistente. Puedes escribirlo manualmente." con fecha de reinicio si se conoce; el campo manual siempre disponible. |
| Error o proveedor caído | Mensaje claro y reintento; el formulario sigue siendo utilizable. Hoy `OrganizationRoleForm.tsx` traga el error en silencio (`catch { /* ... */ }`). |
| Resultado vacío o de baja calidad | "No se pudo generar una sugerencia útil" y el campo manual enfocado. |

5. **Siempre hay camino manual.** Ningún flujo depende de la IA para completarse.
6. **Privacidad y registro.** No enviar a la IA más datos de los necesarios; indicar el proveedor que respondió (`reply.provider`) en un texto secundario cuando sea relevante.
7. **Accesibilidad.** Las respuestas que llegan asíncronas se anuncian con `aria-live="polite"`; el foco no se mueve solo.

---

## 6. Rendimiento: presupuestos y mejoras priorizadas

### 6.1 Presupuestos medibles

Se verifican en CI con un script que lee `dist/` (gzip) y en cada release con Lighthouse. Los valores "actual" son los medidos el 2026-11-29.

| Presupuesto | Actual | Objetivo fase 2 | Objetivo final |
|---|---|---|---|
| JS inicial (entry + estáticos, antes de autenticar) | 83,1 KB gz | menor o igual a 85 KB | menor o igual a 85 KB (no crecer) |
| JS de `/auth` (login completo) | 144,7 KB gz | menor o igual a 110 KB | menor o igual a 100 KB |
| JS de la primera pantalla autenticada (`/home`) | 248,3 KB gz | menor o igual a 195 KB | menor o igual a 170 KB |
| Mayor chunk de pantalla (sin vendors compartidos) | 21,7 KB gz (`BulkUploadStudentPage`) | menor o igual a 25 KB | menor o igual a 25 KB |
| CSS bloqueante total | 57 KB | menor o igual a 50 KB | menor o igual a 33 KB (sin Font Awesome) |
| Fuentes en la ruta crítica | CSS de Google + hasta 5 pesos | 1 archivo variable latino (27 KB) propio | idem |
| Chunk con un solo uso (`vendor-*` > 40 KB gz en rutas que no lo necesitan) | `vendor-date` 45,2 y `vendor-motion` 37,2 | 0 en shell y login | 0 |
| Lighthouse (móvil simulado, `/auth`) | Rend. 83 / A11y 86 | Rend. 90 / A11y 95 | Rend. 95 / A11y 100 |
| LCP (laboratorio, `/auth`) | 3,6 s | menor o igual a 2,5 s | menor o igual a 2,0 s |
| INP | no medido en campo | menor o igual a 200 ms | menor o igual a 150 ms |
| CLS | 0 | menor o igual a 0,1 | menor o igual a 0,05 |
| TBT (laboratorio) | 0 ms | menor o igual a 200 ms | menor o igual a 150 ms |

Los umbrales de Core Web Vitals (LCP 2,5 s, INP 200 ms, CLS 0,1 en el percentil 75, móvil y escritorio por separado) son los "buenos" publicados por web.dev. FID ya no se usa; lo reemplaza INP.

Script de verificación (a añadir en el PR de la fase 0; se ejecuta tras `npm run build-prod`):

```js
// scripts/check-budget.mjs  (sketch)
import {readdirSync, readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
const gz = (f) => gzipSync(readFileSync(f)).length / 1024;
const html = readFileSync("dist/index.html", "utf8");
const initial = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => `dist/${m[1]}`);
const total = initial.reduce((s, f) => s + gz(f), 0);
if (total > 85) { console.error(`JS inicial ${total.toFixed(1)} KB gz > 85`); process.exit(1); }
const big = readdirSync("dist/assets").filter((f) => f.endsWith(".js") && gz(`dist/assets/${f}`) > 60);
console.log("Chunks > 60 KB gz:", big);
```

### 6.2 Cómo medir en local

```bash
npm ci
npm run build-prod              # build como el de Netlify
npm run preview -- --port 4173  # sirve dist/ con compresión
npx lighthouse http://localhost:4173/auth \
  --only-categories=performance,accessibility \
  --output=html --output-path=./lighthouse-auth.html \
  --chrome-flags="--headless=new"
```

- El login (`/auth`) se mide sin backend. Las pantallas autenticadas necesitan el backend o un usuario de prueba; en ese caso usar el panel Rendimiento de Chrome (CPU 4x, red Fast 4G) y la métrica INP del panel, o `lighthouse --user-flow`.
- Para ver qué contiene cada chunk: `npx vite-bundle-visualizer` (o `rollup-plugin-visualizer`) sobre un build; no se añade como dependencia fija.
- Medir siempre antes y después de cada PR de rendimiento y pegar las cifras en la descripción.

### 6.3 Reglas de rendimiento

1. **Code splitting por ruta**: toda pantalla nueva se declara con `lazyPage` en `AppRouting.tsx` o en el `*Routing.tsx` de su módulo. Ya se cumple (rutas lazy con `Suspense`).
2. **Nada pesado en el shell.** El shell (`MainLayout`, `MainSidebar`, `MainNavbar`) solo importa lo necesario para pintar el menú. Los modales y paneles (registrar pago, ajustes, año escolar, asistente) se cargan al abrirlos con `lazy` o importación dinámica.
3. **Librerías de un solo uso van en chunk propio y solo en su ruta** (`vendor-charts`, `vendor-motion`, `vendor-date`, `react-dropzone`). Un `vendor-*` nuevo requiere justificar el peso en el PR.
4. **Iconos por importación nombrada** (tree-shaking). Prohibido `import * as Icons` o importaciones dinámicas por nombre.
5. **Listas largas**: paginar en servidor (ya se hace). Solo listas en cliente con más de 200 filas usan `@tanstack/react-virtual`.
6. **Memoización sensata**: no envolver todo en `memo`/`useMemo`. Usarlo para cálculos costosos reales, listas con filas pesadas y valores que van a contextos o a dependencias de efectos. Hoy hay 99 usos de `memo`/`useMemo`; no añadir más sin medir.
7. **TanStack Query**: `staleTime` por tipo de dato (catálogos y estado del asistente `Infinity` o 5 min; listados 30 s, el valor por defecto actual); `placeholderData: keepPreviousData` en todo listado paginado (hoy 23 archivos ya lo importan); `prefetchQuery` al pasar el cursor por enlaces y "Siguiente"; claves únicas en `queryKeys`; `signal` para cancelar. Evitar cascadas (consultas dependientes en cadena) cargando en paralelo lo que no depende.
8. **Imágenes**: `width`/`height` siempre (evita CLS), `loading="lazy"` fuera del primer pliegue, `decoding="async"`, logos en WebP/SVG (el logo actual `src/assets/images/logo.webp` pesa 18 KB y aparece 3 veces en `AuthShell.tsx`; usar una versión de menor resolución para el favicon), fotos subidas por usuarios comprimidas con `browser-image-compression` (ya instalado).
9. **Fuentes**: autoalojadas, una variable, precargada, `font-display: swap`. Sin `<link>` a Google Fonts.
10. **CSS**: sin Font Awesome completo; cada regla nueva de pantalla va con utilidades Tailwind, no a `index.css`.
11. **Motion**: CSS (`transition`, `@keyframes`) para microinteracciones; si hace falta `framer-motion`, con `LazyMotion` + `m` (5 KB iniciales + 24 KB de `domAnimation` cargados bajo demanda, según la documentación de Motion). Siempre respeta `prefers-reduced-motion` (hoy no hay ninguna regla). `animate-pulse` y `animate-spin` se desactivan o se reducen en ese modo.
12. **Web Vitals**: reservar altura de contenido asíncrono (esqueleto con `min-h`) para CLS; no ejecutar trabajo largo en manejadores de entrada (INP): debounce en búsquedas, `startTransition` para filtros que re-renderizan tablas grandes.

### 6.4 Mejoras concretas del repo, priorizadas

Orden por efecto/coste. Los efectos "medido" salen de la línea base; "estimado" se calcula con tamaños de chunk y debe confirmarse tras el cambio.

| # | Mejora | Evidencia (medido) | Efecto esperado | Tamaño |
|---|---|---|---|---|
| 1 | Autoalojar Plus Jakarta Sans variable y quitar el `<link>` de Google Fonts de `index.html` | Lighthouse: CSS de Google Fonts bloquea el render (948 ms de ahorro estimado), 5 pesos pedidos (400-800) | Quita una petición bloqueante a otro origen; hasta aprox. 0,9 s menos de FCP/LCP en móvil simulado (estimado) | S |
| 2 | Cargar bajo demanda `RegisterPaymentModal`, `SettingsModal`, `SchoolYearModal` y `AssistantChat` desde el shell (`MainSidebar.tsx` importa `RegisterPaymentModal`; `SettingsModal` y `SchoolYearModal` importan `DatePicker`) | El cierre estático de `MainLayout` arrastra 106,6 KB gz extra sobre `index`: `vendor-date` 45,2 KB, `RegisterPaymentModal` 12,8 KB, `CalendarHeader`/`DatePicker`/`SearchSelect` y servicios de facturación, cursos, estudiantes y apoderados. Cortar solo el modal de pagos ahorra 12,5 KB en `/home` (calculado quitando esa arista del grafo) | `/home`: de 248 a aprox. 190 KB gz (estimado: `vendor-date` + modal de pagos = 58 KB gz); aplica a todas las pantallas autenticadas que no usan fechas | S |
| 3 | Quitar `framer-motion` del login (`AuthShell.tsx`, único uso en todo el repo) y reemplazar por transiciones CSS | `vendor-motion` 37,2 KB gz, solo lo carga `/auth` | `/auth`: de 144,7 a aprox. 107 KB gz (menos 26 %) | S |
| 4 | Corregir los 2 fallos de accesibilidad de Lighthouse en login: contraste de `--text-tertiary` (3,16:1) y `<label>` sin `htmlFor` en `Input.tsx` (`htmlFor="email"` fijo) | Lighthouse a11y 86; fallos `color-contrast` y `label` | A11y de 86 a aprox. 100 en `/auth`; beneficia a todos los formularios que usan `Input` | S |
| 5 | Reemplazar Font Awesome completo por `Icon` con Lucide | CSS de FA aprox. 24,7 KB gz sobre un CSS bloqueante de 57 KB; `fa-solid-900.woff2` 157 KB (más `fa-brands` 118 KB y `fa-regular` por separado si se usan); 121 iconos distintos en 340 usos | CSS bloqueante de 57 a aprox. 32 KB (menos 44 %); menos 157 KB de fuente; más aprox. 15-18 KB gz de JS repartidos por ruta | L (mecánico) |
| 6 | Carga diferida del bloque de gráficas del `Dashboard` y del `DatePicker` (`React.lazy`) | `vendor-charts` 56,5 KB gz; `/home` hoy lo descarga antes de pintar las métricas | Las tarjetas de métricas pintan sin esperar 56 KB gz; las gráficas entran con esqueleto de altura fija | S |
| 7 | Precargar el chunk de la pantalla de inicio (`import()` de `MainLayout`/`HomeRouting`) al enviar el login, mientras responde la API | Tras autenticar, `/home` descarga más de 100 KB gz en serie | Menos espera percibida tras el login (estimado; medir con el panel Rendimiento) | S |
| 8 | Presupuestos en CI (`scripts/check-budget.mjs`) y Lighthouse manual por release | Hoy el CI solo ejecuta `npm run build-prod` | Evita regresiones de peso | S |
| 9 | `staleTime` diferenciado, prefetch al pasar el cursor, `placeholderData` en los listados que aún no lo tienen | `staleTime` global 30 s; `keepPreviousData` ya en 23 archivos, 56 archivos usan `useQuery` | Menos esperas percibidas y menos peticiones repetidas (INP/navegación) | M |
| 10 | Imágenes: dimensiones y `loading="lazy"` en avatares y logos; versión pequeña del logo | `UserAvatar.tsx`, `DetailHeader.tsx`, `OrganizationUsersPanel.tsx` sin dimensiones; `logo.webp` 18 KB usado 3 veces en `AuthShell.tsx` | Evita CLS en detalle y listados con avatares | S |
| 11 | Depurar `index.css`: borrar clases sin referencias y mover estilos de pantalla a utilidades | 214 clases; 34 sin referencia estática en `.tsx` (algunas dinámicas, como `info-list-N` y `metric-card-*`); `auth-*` ocupa 307 de 1.341 líneas | Menos CSS bloqueante (index.css 52,6 KB gz); mantenimiento más simple | M |
| 12 | Sustituir `react-datepicker` por `react-day-picker` o un selector propio | `vendor-date` 45,2 KB gz frente a aprox. 20,5 KB de `react-day-picker` (medido en esbuild) | Aprox. menos 20-25 KB gz en las pantallas con fechas | M |
| 13 | Virtualizar `ValidationConsole` de la carga masiva si supera 200 filas | Lista en cliente sin paginar (`rows.map` en `ValidationConsole.tsx`) | INP estable con archivos grandes | S |

Lo que se verificó y **no** conviene hacer: Chart.js ya registra solo lo necesario (61 KB gz frente a 135 KB gz de Recharts en el mismo caso); Sonner no ahorra peso (9,7 frente a 9,8 KB gz); TanStack Table v9 (11,9 KB gz) no se necesita mientras el orden y la paginación sean del servidor.

---

## 7. Accesibilidad y checklist de PR

### 7.1 Mínimo WCAG 2.2 AA

Referencia de criterios nuevos de 2.2 aplicables: 2.4.11 foco no oculto, 2.5.7 alternativa a arrastrar, 2.5.8 tamaño de objetivo (24 × 24 px), 3.3.7 entrada redundante, 3.3.8 autenticación accesible.

1. **Foco.** Anillo visible en todo elemento interactivo (regla global de la sección 3.3, `--focus-ring`); no `outline-none` sin sustituto (hoy 7 usos de `outline-none` y 3 de `focus:outline-none`); el foco nunca queda tapado por la barra superior fija (`scroll-padding-top` igual a la altura de cabecera). Modales con trampa de foco, foco inicial lógico y retorno al disparador (lo da Radix).
2. **Contraste.** Texto: 4,5:1 (3:1 si es de 18 px normal o 14 px negrita, o más). Componentes de interfaz y bordes de campo: 3:1. Verificar los tonos de módulo y los estados con los valores de la sección 3.2.
3. **Teclado.** Todo se opera con teclado: `Tab` en orden visual, `Enter`/`Espacio` activan, `Escape` cierra, flechas en menús, tabs, listas y combobox. Sin trampas. Enlace "Saltar al contenido" al inicio del shell.
4. **Etiquetas.** Todo campo tiene `<label>` asociado (por `FormField`), ayuda y errores enlazados con `aria-describedby`/`aria-errormessage`; los iconos-botón tienen `aria-label` (60 usos de `aria-label` hoy; falta en el resto) y los iconos decorativos `aria-hidden`. Placeholders no sustituyen etiquetas.
5. **Modales.** `role="dialog"` (o `alertdialog` para destructivas), `aria-modal`, `aria-labelledby` con id único, `aria-describedby` si hay texto, cierre con `Escape` y botón visible "Cerrar".
6. **Tablas.** `caption` (visible o `sr-only`), `th scope="col"` (y `scope="row"` si la primera celda es el encabezado de fila), `aria-sort` en columnas ordenables, acciones de fila con nombre ("Ver detalle de Ana Pérez"), tablas con scroll horizontal accesibles con teclado (`tabindex="0"` en el contenedor con `role="region"` y `aria-label`).
7. **Estados y mensajes.** `role="status"`/`aria-live="polite"` para cargas y confirmaciones, `role="alert"` para errores; los estados nunca se comunican solo con color.
8. **Objetivos táctiles** de al menos 24 × 24 px, 40 px en móvil para acciones frecuentes; sin acciones que dependan solo de arrastrar.
9. **Movimiento.** Se respeta `prefers-reduced-motion`; nada parpadea más de 3 veces por segundo.
10. **Idioma y estructura.** `lang="es"` (ya está), un `h1` por pantalla, encabezados en orden, regiones (`header`, `nav`, `main`) con etiquetas.
11. **Autenticación.** El login permite gestor de contraseñas y pegar (no bloquear `paste`); sin pruebas cognitivas (3.3.8).

### 7.2 Checklist de PR de front

Copiar a la descripción del PR; marcar o escribir "no aplica".

**Diseño y consistencia**
- [ ] Usa componentes de `src/components` (Button, FormField, Dialog/Drawer, DataTable, Badge...) en lugar de HTML o clases sueltas.
- [ ] Solo tokens: sin colores crudos (`#hex`, `bg-white`, `text-red-500`, `bg-slate-*`), sin `style={{...}}` para color/borde/sombra, sin `rounded-[...]`, `z-[...]`, `text-[Npx]`.
- [ ] Respeta la escala tipográfica (mínimo `text-2xs`, base `text-sm`) y los radios/sombras nombrados.
- [ ] Sin clases nuevas en `index.css` ni en los plugins del kit.
- [ ] Textos en español neutro, verbos claros en botones, mensajes de error que dicen cómo resolver.

**Estados**
- [ ] Carga (esqueleto o `loading` del botón), vacío, vacío con filtros, error con reintento y sin permiso están resueltos.
- [ ] Botones de envío bloqueados durante la petición; sin doble envío.
- [ ] Errores de formulario junto al campo; errores generales en `InlineAlert`; toast solo para confirmar acciones.
- [ ] Si usa IA: etiqueta "Sugerencia", confirmar/descartar, estados apagado/cuota/error y camino manual.

**Responsive**
- [ ] Probado a 360, 768 y 1280 px; sin scroll horizontal de página (las tablas desplazan dentro de su tarjeta).
- [ ] Acciones principales alcanzables en móvil; objetivos táctiles suficientes.

**Accesibilidad**
- [ ] Todo se opera con teclado; foco visible y orden lógico; modales atrapan y devuelven el foco.
- [ ] Labels asociados, iconos con `aria-hidden` o `label`, tablas con `caption` y `scope`.
- [ ] Contraste verificado (texto 4,5:1, controles 3:1).
- [ ] Respeta `prefers-reduced-motion`.
- [ ] Si toca login, formularios o tablas: Lighthouse de accesibilidad sin regresión.

**Rendimiento**
- [ ] Pantalla nueva con `lazyPage`; nada pesado importado en el shell.
- [ ] Sin dependencia nueva sin justificar peso (gz) en la descripción; iconos por importación nombrada.
- [ ] Imágenes con dimensiones y `loading="lazy"` si no están en el primer pliegue.
- [ ] Listados: `keepPreviousData`, `staleTime` apropiado, sin cascadas de consultas.
- [ ] `scripts/check-budget.mjs` pasa (o se justifica el aumento) y se pegan cifras antes/después si el PR toca bundle, fuentes o CSS.

**Calidad**
- [ ] `npm run lint` y `npm run build-prod` pasan sin avisos nuevos; sin `console.log`; sin `any` nuevos.
- [ ] Capturas (claro, y oscuro solo si se reactivó) en la descripción.

---

## 8. Plan de migración por fases

Tamaños: S = hasta 1 día, M = 2 a 4 días, L = 1 a 2 semanas. Cada paso es un PR independiente, reversible y sin cambio funcional. El orden prioriza lo que más mejora consistencia y rendimiento con menos riesgo. Los pasos de una misma fase pueden ir en paralelo si tocan archivos distintos.

### Fase 0. Ganancias rápidas (sin riesgo visual)

| Paso | Qué | Tam. | Efecto |
|---|---|---|---|
| 0.1 | Autoalojar la fuente variable; quitar Google Fonts | S | Menos bloqueo de render (mejora 1) |
| 0.2 | Ajustar valores de tokens de contraste (`--text-tertiary`, tonos sky/emerald/amber/teal/pink, `--danger`, `--success`, `--warning`) sin renombrar | S | AA en toda la app |
| 0.3 | Corregir `Input.tsx` (id y `htmlFor` por `useId`, error sin `absolute`) y añadir `htmlFor` en formularios con `<label>` suelto | S | Lighthouse a11y y lectores de pantalla |
| 0.4 | Cargar bajo demanda los modales y el asistente del shell (mejora 2) | S | `/home` aprox. menos 58 KB gz |
| 0.5 | Quitar `framer-motion` del login (mejora 3) | S | `/auth` aprox. menos 37 KB gz |
| 0.6 | `scripts/check-budget.mjs` en CI y plantilla de PR con el checklist de 7.2 | S | Evita regresiones |
| 0.7 | Regla global de foco y `prefers-reduced-motion` (bloque de 3.3) | S | A11y de foco y movimiento |

### Fase 1. Tokens y utilidades (cimiento)

| Paso | Qué | Tam. |
|---|---|---|
| 1.1 | Crear `src/styles/tokens.css` y el mapeo en `tailwind.config.js` (3.3 y 3.7); añadir `src/lib/cn.ts` y `class-variance-authority` | M |
| 1.2 | Escala de z-index con nombre; reemplazar `z-[9999]` y similares (aprox. 35 usos) y el `20000` del contenedor de toasts | S |
| 1.3 | Reemplazo mecánico de radios arbitrarios por la escala (`rounded-[22px]` a `rounded-xl`, etc.) y de `text-[11px]` por `text-2xs` | S |
| 1.4 | `Button`/`IconButton`, `Badge`, `Card`, `Skeleton`, `FormField`, `EmptyState` (variantes) como envoltorios con tokens sobre las clases actuales; sin cambio visual | M |

### Fase 2. Overlays accesibles (mayor ganancia de a11y)

| Paso | Qué | Tam. |
|---|---|---|
| 2.1 | Instalar `radix-ui`; crear `Dialog` y `Drawer`; convertir `CenterModal`, `LeftModal`, `RightModal` en adaptadores con las mismas props (los 100+ usos no cambian) | M |
| 2.2 | Migrar `RegisterPaymentModal` y el panel de `AssistantChat` a `Dialog`/`Drawer` y hacer lazy su carga | M |
| 2.3 | `Tooltip`, `DropdownMenu` (reemplaza `ExportMenu`/`OptionsMenu`), `Tabs` (`SectionTabs`) | M |
| 2.4 | Retirar los adaptadores cuando no queden usos del patrón antiguo | S |

### Fase 3. Iconos

| Paso | Qué | Tam. |
|---|---|---|
| 3.1 | Crear `Icon` y el mapa de equivalencias para los 121 iconos actuales (con `fa-*` como clave); codemod que convierte `<i className="fa fa-x ..."/>` en `<Icon name="x"/>` | M |
| 3.2 | Migrar por módulo (un PR por módulo: billing, student, course, user, organization, resto), con `aria-hidden` donde corresponde | L |
| 3.3 | Eliminar `@fortawesome/fontawesome-free` y sus imports de `main.tsx`; mover el puente `--tw-*` de tokens a su retiro | S |

### Fase 4. Formularios y selectores

| Paso | Qué | Tam. |
|---|---|---|
| 4.1 | `Select` y `Combobox` (Popover + `cmdk`); `DropdownSelect` y `SearchSelect` delegan en ellos con la misma API | M |
| 4.2 | Migrar `Input`, `TextareaInput`, `PasswordInput`, `Checkbox` a `FormField` y estandarizar errores; exigir `yupResolver` en formularios nuevos | M |
| 4.3 | `DatePicker` con entrada de texto y `FormField`; evaluar y, si procede, reemplazar `react-datepicker` (mejora 12) | M |
| 4.4 | Refactor de los formularios con JSX en una sola línea (`OrganizationRoleForm.tsx` y similares) al abrirlos por otros motivos | S por archivo |

### Fase 5. Datos y estados

| Paso | Qué | Tam. |
|---|---|---|
| 5.1 | `DataTable` presentacional con carga/vacío/error, `caption`, `scope`, `aria-sort`; adoptar en `DataTableCard` | M |
| 5.2 | Migrar los 23 listados a `DataTable` (un PR por módulo) | L |
| 5.3 | `Skeleton` en listados y detalle; sustituir `LoadingContent` donde se conozca la forma | M |
| 5.4 | Fachada `notify` y migración de los 137 usos de `toast.*`; decisión sobre Sonner | M |
| 5.5 | `staleTime`/prefetch/`placeholderData` diferenciados (mejora 9) | M |

### Fase 6. Pantallas y patrones

| Paso | Qué | Tam. |
|---|---|---|
| 6.1 | `PageHeader` con breadcrumb opcional, sin degradados innecesarios; un `h1` por pantalla | S |
| 6.2 | Patrón de asistente en pasos (`Stepper`) y refactor de `RegisterPaymentModal` (804 líneas) por pasos | L |
| 6.3 | Estados de IA unificados (`AiSuggestion`, `InlineAlert`) en formularios con sugerencias y en `AssistantChat` | M |
| 6.4 | Tablero con tarjetas independientes, gráficas lazy y colores desde tokens (mejora 6) | M |

### Fase 7. Limpieza y extras

| Paso | Qué | Tam. |
|---|---|---|
| 7.1 | Depurar `index.css` (mejora 11) y dividirlo en `styles/*.css`; retirar los plugins del kit que ya no se usen | M |
| 7.2 | Paleta de comandos (`cmdk` + `Dialog`) para navegar y buscar estudiantes | M |
| 7.3 | Virtualización donde haga falta (mejora 13) | S |
| 7.4 | Reactivar y revisar el modo oscuro (retirar `FORCE_LIGHT_MODE`) con QA visual | M |

### Fase 8. Decisión opcional: Tailwind 4

Solo cuando las fases 1 a 5 estén hechas y los plugins del kit retirados. Pasos: `npx @tailwindcss/upgrade` en una rama, mover tokens a `@theme`, sustituir `safelist` por `@source inline`, validar navegadores objetivo (Safari 16.4+, Chrome 111+, Firefox 128+). Tamaño L; no urgente.

### Criterios de salida de cada fase

- Fase 0: Lighthouse `/auth` con A11y mayor o igual a 95 y Rendimiento mayor o igual a 90; `/home` en menos de 200 KB gz de JS.
- Fase 2: cero modales sin trampa de foco; cero `z-[...]` crudos de overlays.
- Fase 3: CSS bloqueante menor o igual a 35 KB.
- Fase 5: todos los listados con los cuatro estados y `caption`/`scope`.
- Al cierre: los presupuestos finales de 6.1 verdes en CI.

---

## Anexo A. Línea base medida del repo

Entorno: Node 22, `npm ci` y `npm run build-dev` sobre `develop` (`c75c554`); build en 2,6 s; `dist/` 3,0 MB. Lighthouse 12.8.2, categoría rendimiento y accesibilidad, móvil simulado (red lenta 4G, CPU 4x), contra `vite preview` en `/auth`.

### A.1 JavaScript

- 127 chunks JS: 1.396 KB sin comprimir, 469,8 KB gz en total (no se cargan todos a la vez).
- Code splitting por ruta: sí. `AppRouting.tsx` declara las pantallas con `lazyPage` (`React.lazy` + `Suspense` + `RouteErrorBoundary`), y los módulos tienen su propio `*Routing.tsx` lazy.
- `manualChunks` en `vite.config.ts`: `vendor-react`, `vendor-query`, `vendor-charts`, `vendor-forms`, `vendor-date`, `vendor-motion`, `vendor-ui`.
- Entrada (`index.html`): `index` + `vendor-react` + `vendor-query` + `vendor-ui`, 83,1 KB gz en total.

Chunks mayores (gz):

| Chunk | KB gz | Quién lo carga |
|---|---|---|
| `vendor-charts` (Chart.js + react-chartjs-2) | 56,5 | `/home` (Dashboard) |
| `vendor-react` | 54,5 | siempre |
| `vendor-date` (react-datepicker + date-fns + floating-ui) | 45,2 | shell autenticado (vía `SettingsModal`, `SchoolYearModal`, `RegisterPaymentModal`) y pantallas con fechas |
| `vendor-motion` (framer-motion) | 37,2 | solo `/auth` (`AuthShell.tsx`) |
| `vendor-forms` (react-hook-form + yup) | 21,3 | login y formularios |
| `BulkUploadStudentPage` | 21,7 | `/students/bulk-upload` (incluye `react-dropzone`) |
| `ExportExcelButton` | 17,9 | listados con exportación |
| `MainLayout` | 13,9 | todas las pantallas autenticadas |
| `RegisterPaymentModal` | 12,8 | shell (estático) |
| `vendor-query` | 12,1 | siempre |
| `index` | 12,0 | siempre |
| `CourseTemplateDetailsPage` | 12,0 | detalle de plantilla |

Carga total por escenario (entrada + cierre de importaciones estáticas, gzip):

| Escenario | JS gz |
|---|---|
| Entrada sola | 83,1 KB |
| `/auth` (login) | 144,7 KB (`vendor-forms` 21,3 y `vendor-motion` 37,2 incluidos) |
| `/home` autenticado | 248,3 KB (`vendor-charts`, `vendor-date`, `vendor-forms`) |
| `/students` | 198,3 KB |
| `/invoices` | 216,5 KB |
| Detalle de plantilla de curso | 210,5 KB |

Por qué cargan de más las pantallas autenticadas: `MainLayout` importa `MainSidebar`, que importa `RegisterPaymentModal` (modal de 804 líneas con servicios de facturación, cursos, estudiantes y apoderados), y `SettingsModal`/`SchoolYearModal`, que importan `DatePicker`; también `AssistantChat`. El cierre estático de `MainLayout` añade 106,6 KB gz sobre la entrada, incluyendo `vendor-date` y `vendor-forms`, para todas las rutas autenticadas aunque nadie abra esos modales.

Dependencias pesadas: Font Awesome completo (CSS + 3 familias de fuentes), `chart.js` (ya con registro selectivo), `framer-motion` (un solo archivo lo usa: `AuthShell.tsx`), `react-datepicker` (4 archivos de `io/` + su CSS en `index.css`).

### A.2 CSS, fuentes y recursos

- `index-*.css`: 284,5 KB (52,6 KB gz); `vendor-ui-*.css` (react-toastify): 14,0 KB (2,6 KB gz); `vendor-date-*.css`: 21,9 KB (3,1 KB gz).
- Del CSS principal, Tailwind + kit de plugins + `index.css` suman 156,0 KB (24,8 KB gz) y Font Awesome (`all.min.css` + `v4-shims.min.css`) 124,1 KB sin comprimir (aprox. 24,7 KB gz).
- Fuentes de FA incluidas en el build: `fa-solid-900` (woff2 157 KB / ttf 424 KB), `fa-brands-400` (woff2 118 KB / ttf 209 KB), `fa-regular-400` (woff2 / ttf 68 KB) y `fa-v4compatibility`. 10 reglas `@font-face`.
- Plus Jakarta Sans se pide a Google Fonts con 5 pesos (400-800), CSS bloqueante.
- Logo: `logo.webp` 18 KB (3 usos en `AuthShell.tsx` y favicon).

### A.3 Lighthouse en `/auth` (móvil simulado)

| Métrica | Valor |
|---|---|
| Rendimiento | 83 |
| Accesibilidad | 86 |
| FCP | 3,4 s |
| LCP | 3,6 s |
| TBT | 0 ms |
| CLS | 0 |
| Speed Index | 3,4 s |
| Peso total transferido | 404 KiB |
| Recursos que bloquean el render | ahorro estimado 1.810 ms: CSS de Google Fonts (948 ms), `index.css` (1.355 ms), `vendor-ui.css` (155 ms) |
| JS sin usar | ahorro estimado 21 KiB |
| CSS sin usar | ahorro estimado 48 KiB |
| Fallos de accesibilidad | `color-contrast` (`--text-tertiary` `#8a90a8` sobre blanco, 3,16:1) y `label` (inputs de usuario y contraseña sin etiqueta asociada) |

### A.4 Inventario de UI y duplicación

Código: 198 `.tsx` y 100 `.ts`; 19.238 líneas de `.tsx`. Componentes compartidos en `src/components` (2.859 líneas).

- **Botones**: tres sistemas a la vez. Clases del kit (`btn`, `btn-sm`, `btn-primary`: 141, 129 y 68 usos), `<button>` con utilidades sueltas (33 de 223), y `icon-button`/`row-action`/`section-tab` en `index.css`. Ejemplo de variante propia fuera del kit: `src/components/shared/CenterModal.tsx` usa `icon-button` para cerrar; `AssistantChat.tsx` usa `btn btn-primary btn-sm h-10 w-10 p-0`.
- **Inputs**: `src/components/io/Input.tsx` (label con `htmlFor="email"` fijo, error `absolute right-0`), `TextareaInput.tsx`, `SelectInput.tsx`, `output/Select.tsx`, `PasswordInput.tsx`; pero 46 archivos usan `<input>` directo (82 usos) y 11 `<textarea>`. Formularios con `<label>` suelto: `src/modules/organization/OrganizationRoleForm.tsx`.
- **Selects**: cuatro implementaciones (`<select>` nativo en 9 archivos, `DropdownSelect.tsx` 193 líneas en 20 archivos, `SearchSelect.tsx` 199 líneas en 11, `business/*Select.tsx`). Ninguna con `role="combobox"`/`listbox` ni gestión de foco completa.
- **Modales**: `CenterModal.tsx` (con `role="dialog"` pero `id` fijo), `LeftModal.tsx` (83 usos), `RightModal.tsx` (usa `bg-white`, `z-[9999]`, sin rol), `RegisterPaymentModal.tsx` (overlay propio), panel de `AssistantChat.tsx`. Solo 3 archivos tienen `role="dialog"`. Un único `focus()` en todo el código. Ninguno atrapa el foco.
- **Tablas**: 23 archivos con `<table>`; 24 usan `table-shell`; una usa clases propias (`w-full text-left border-collapse table-fixed`). 115 `<th>`, 39 con `scope="col"`; 0 `<caption>`.
- **Tarjetas**: `SurfaceCard`, `DataTableCard`, `DetailSection`, `MetricCard`, más clases `surface-card` y `page-header` usadas directamente.
- **Badges**: `StatusBadge` (`detail-badge`), `billing-pill-*` en `index.css`, `EnrollmentStatusPill` (punto + texto), `GradeTypePill` (colores crudos `bg-blue-50 border-blue-200 text-blue-900`), `StudentGenderPill`, `CourseActivePill`: cinco formas de pintar un estado.
- **Formularios**: 19 archivos con `useForm`, 7 con `yupResolver`; varios formularios construidos con estado manual.
- **Toasts**: `react-toastify` importado directamente en 46 archivos (137 usos); contenedor con `zIndex: 20000` en `App.tsx`.
- **Iconos**: 340 `<i className="fa fa-...">`, 121 clases de icono distintas, 128 archivos; solo 6 con `aria-hidden`.
- **Accesibilidad**: 60 `aria-label`, 14 `aria-hidden`, 5 `aria-labelledby`, 2 `aria-modal`; 0 reglas `prefers-reduced-motion`; 3 `:focus-visible` en `index.css`.

### A.5 Tokens actuales e inconsistencias

- `tailwind.config.js`: paleta del kit (`gray`, `primary`, `success`, `warning`, `danger`, `info`, `dark`, `secondary`, `light`, `brand`, `coal`) por `var(--tw-*)`; sombras `card/default/light/primary/...`; tamaños `4xs` a `2.5xl`; z-index `1, 5, 15, 25`; `darkMode: 'class'`; 25 plugins en `src/assets/plugins/components/*` (2.429 líneas).
- `src/index.css`: `:root` con `--surface`, `--text-*`, `--border-*`, `--accent*`, `--shadow-*`, `--radius-card: 26px`; 7 `data-tone`; `.dark` completo; 1.618 líneas.
- Inconsistencias medidas: 446 valores arbitrarios de Tailwind; 10 radios (`10, 12, 14, 16, 18, 20, 22, 24, 28, 32 px`; 31 usos de `rounded-[22px]`, 20 de `rounded-[18px]`, 14 de `rounded-[16px]`); tamaños de texto de 9, 10, 11 y 13 px; 581 `style={{}}` (519 con `var(--...)`); colores `#hex` en `.tsx` (por ejemplo `#64748b` 6 veces, `#059669` 5 veces); modo oscuro desactivado por `FORCE_LIGHT_MODE`.

### A.6 `index.css`: reutilizable frente a específico

Clasificación aproximada por líneas no vacías (1.341) y por clases (214 selectores de clase):

| Grupo | Líneas | % | Comentario |
|---|---|---|---|
| Componentes y tokens reutilizables (`page-*`, `section-tab*`, `surface-*`, `data-table-*`, `table-*`, `pager-*`, `select/input/textarea`, `search-select*`, `empty-*`, `floating-panel*`, `icon-button`, `row-action*`, `detail-*`, `info-list*`, `metric-card*`, calendario `spms-date-calendar`, `:root`, `data-tone`, base) | aprox. 680 | 51 % | Se migran a componentes con `cva` o a tokens |
| Shell de la aplicación (`app-*`, `sidebar-*`, `theme-*`, `.dark` ajustes) | aprox. 270 | 20 % | Una sola pantalla de uso (layout); se mantiene |
| Específico de pantalla (`auth-*` 307 líneas, `billing-pill*`, `notification*`, `profile-*`, `toggle-pill*`) | aprox. 375 | 28 % | Se mueve a utilidades en su componente o se elimina |

De las 214 clases: 36 se usan en más de un módulo, 144 en un solo módulo, 34 sin referencia estática en `.tsx` (algunas son dinámicas y están en `safelist`: `metric-card-*`, `info-list-*`, `billing-pill-*`; otras son del calendario de la librería o del bloque `auth-shell-*`, y son candidatas a borrar).

## Anexo B. Comparativa de librerías

Pesos: tamaño gzip de un bundle de prueba con esbuild (minificado, React externo, `import` nombrados) sobre las versiones del 2026-11-29; son un techo, porque Vite elimina más código muerto en la app real.

| Opción | Versión | Adopción sobre base existente | Accesibilidad | Peso (gz) | Tokens/CSS variables | Tablas | Formularios | Modales | Selects | Fechas | Toasts | Comandos |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `radix-ui` | 1.8.1 | Baja: sin estilos, convive con las clases actuales | Alta (foco, teclado, ARIA) | Dialog 14,2; Select 32,3; DropdownMenu 32,1; Tabs+Tooltip 25,3; 8 primitivos 46,6 | Total: solo `data-*`, estilos propios | No | Checkbox, Switch, Radio, Label | Dialog, AlertDialog | Select (sin búsqueda) | No | No (usar Sonner/toastify) | No (usar `cmdk`) |
| Base UI | 1.9.0 | Baja-media: API similar pero `render` en vez de `asChild`; es el valor por defecto de shadcn desde jul. 2026 | Alta | Dialog 23,9; Tooltip 34,0; Combobox 51,9; Toast 26,3; conjunto de 5 componentes 76,4 (93,2 con Combobox) | Total | No | Field, Form, Input, Number Field, Checkbox | Dialog, Drawer | Select, Combobox, Autocomplete | No (peer `date-fns` para un calendario propio) | Toast | No |
| React Aria Components | 1.22.1 | Alta: reescribir estilos al modelo de estados de RAC | La más completa (i18n, 13 calendarios, RTL) | DatePicker 60,1; ComboBox/Select 52,5 | Total | Table | Completo | Modal, Dialog | Select, ComboBox | DatePicker, Calendar | No lista Toast | No |
| Headless UI | 2.2.10 | Media: API de Tailwind Labs | Media-alta | subconjunto 66,6 | Total | No | Input, Checkbox, Radio, Switch, Fieldset | Dialog | Listbox, Combobox, Select | No | No | No |
| Ark UI | 5.40.1 | Media-alta: otro modelo mental | Alta | no medido | Total | No lista | Sí | Sí | Sí | Sí (según su catálogo) | Sí | No lista |
| Mantine | 9.8.3 | No viable: exige React 19.2 y su propio sistema de estilos | Alta | no medido | Variables CSS propias | Sí (con otro paquete) | `use-form` | Sí | Sí | `@mantine/dates` | `@mantine/notifications` | Spotlight |
| shadcn/ui | CLI 4 (jul. 2026: Base UI por defecto) | Patrón de copiar componentes: media; la CLI asume su convención de tokens | Heredada de Radix/Base UI/React Aria | Depende de la base | Variables CSS | Ejemplos con TanStack Table | Ejemplos con RHF | Dialog, Drawer (Vaul) | Select, Combobox | Calendar (react-day-picker) | Sonner | Command (cmdk) |
| Tailwind Plus / Catalyst | de pago | Alta: Tailwind 4 y Headless UI | Media-alta | n/a | Tokens propios | Sí | Sí | Sí | Sí | No | No | No |
| Untitled UI React | MIT + PRO de pago | Alta: Tailwind 4.3 y React Aria | Alta | n/a | Tokens propios | Sí | Sí | Sí | Sí | Sí | Sí | Sí |

Mejoras puntuales comparadas:

| Tema | Hoy | Opción | Peso (gz) | Veredicto |
|---|---|---|---|---|
| Tablas | HTML + `table-shell` | TanStack Table v9 (9.3.1), con modelos de filas registrados uno a uno (tree-shakeable) | 11,9 | Solo si hay orden/selección en cliente; hoy todo es del servidor |
| Virtualización | ninguna | `@tanstack/react-virtual` 3.14.29 | 11,3 | Solo listas en cliente de más de 200 filas |
| Toasts | `react-toastify` 10 (v11.2.0 disponible) | Sonner 2.0.8 | 9,7 frente a 9,8 | Sin ganancia de peso; fachada `notify` y decidir después |
| Iconos | Font Awesome completo | Lucide (`lucide-react` 1.84.0) | 30 iconos = 4,4 | Migrar; se incluye solo lo importado |
| Gráficas | Chart.js 4.4 | Recharts 3.11.3 | Chart.js 61,0 frente a Recharts 135,3 | Mantener Chart.js |
| Selector de fechas | `react-datepicker` 7.5 | `react-day-picker` 10.0.2 | 45,2 (medido en app) frente a 20,5 | Evaluar en la fase 4 |
| Fuente | Google Fonts, 5 pesos | Fontsource variable | 27,3 `woff2` latino | Migrar |
| Motion | `framer-motion` 12 | CSS; `LazyMotion` + `m` si hace falta | 37,2 frente a 0 (CSS) | Quitar del login |
| Utilidad de clases | `clsx` | `class-variance-authority` (+0,56); `tailwind-merge` (8,8) | 0,56 / 8,8 | Añadir cva; no añadir `tailwind-merge` |

## Anexo C. Fuentes

- shadcn/ui, Base UI como componente por defecto (2 de julio de 2026): https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default
- shadcn/ui, índice de cambios 2026: https://ui.shadcn.com/docs/changelog
- Base UI, versiones: https://base-ui.com/react/overview/releases
- Radix Primitives, introducción y paquete unificado `radix-ui`: https://www.radix-ui.com/primitives/docs/overview/introduction
- React Aria Components: https://react-aria.adobe.com/
- Headless UI: https://headlessui.com/
- Ark UI: https://ark-ui.com/
- Mantine 9.0.0 (requisito de React 19.2): https://mantine.dev/changelog/9-0-0/
- Tailwind CSS v4, guía de actualización (navegadores, `@theme`, `@config`, `safelist`): https://tailwindcss.com/docs/upgrade-guide
- Tailwind Plus / Catalyst: https://tailwindcss.com/plus
- Untitled UI React (MIT + PRO): https://www.untitledui.com/react
- TanStack Table v9: https://tanstack.com/table/latest
- TanStack Virtual: https://tanstack.com/virtual/latest/docs/introduction
- TanStack Query, prefetching: https://tanstack.com/query/latest/docs/framework/react/guides/prefetching
- Sonner: https://sonner.emilkowal.ski/
- Comparativas de toasts (tamaños no concluyentes entre fuentes; por eso se midió): https://blog.logrocket.com/react-toast-libraries-compared-2026/
- Lucide React: https://lucide.dev/guide/packages/lucide-react
- Fontsource, fuentes variables: https://fontsource.org/docs/getting-started/variable
- Chart.js, integración y tree-shaking: https://www.chartjs.org/docs/latest/getting-started/integration.html
- Motion para React, reducir el tamaño del bundle: https://motion.dev/docs/react-reduce-bundle-size
- Motion para React, accesibilidad y movimiento reducido: https://motion.dev/docs/react-accessibility
- Core Web Vitals (LCP, INP, CLS y umbrales): https://web.dev/articles/vitals
- WCAG 2.2, novedades: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
