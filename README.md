# Cookie Consent Framework

Capa propia, headless, de gestión de consentimiento de cookies para sitios Webflow y Framer, construida sobre [`vanilla-cookieconsent`](https://github.com/orestbida/cookieconsent) (orestbida, MIT). Gratuita de operar, sin límites por dominio, alojada en GitHub y distribuida vía jsDelivr.

**Principio central: el script nunca inyecta HTML ni CSS propio.** Todo el diseño (banner, modal, botón flotante, textos, colores) vive 100% en Webflow/Framer. El script solo gestiona estado (consentimiento, categorías, expiración, Consent Mode v2, bloqueo de scripts) y comportamiento (mostrar/ocultar, guardar), enganchándose a un contrato de atributos `data-cc="..."` — el mismo modelo que usa Finsweet Cookie Consent con `fs-cc="..."`.

## Instalación en Webflow (< 5 min)

1. Diseña tu banner y modal de preferencias normalmente en el Designer.
2. En el panel **Custom Attributes** de cada elemento, agrega los atributos del [contrato](#contrato-de-atributos) (`data-cc="banner"`, `data-cc="allow-all"`, `data-cc-category="analytics"`, etc.).
3. Ve a **Site Settings → Custom Code → Head Code** (no Footer) y pega el bloque de instalación completo de [`examples/webflow.html`](examples/webflow.html): tu objeto `window.CookieConsentConfig`, el `<script>` de vanilla-cookieconsent y el `<script>` de este framework — en ese orden, **sin `defer`/`async`**, y **antes** que el snippet de Google Tag Manager si usás GTM (ver [Integración con Google Tag Manager](#integración-con-google-tag-manager)).
4. Edita `CookieConsentConfig` con tus IDs de GA4/GTM/Meta Pixel, categorías activas e idiomas del proyecto.
5. Para bloquear scripts de terceros hasta obtener consentimiento, cambia su `type="text/javascript"` por `type="text/plain" data-category="analytics"` (o `marketing`, etc.) — ver ejemplo abajo.
6. Publica. La visibilidad del banner/modal la controla la clase `is-cc-visible` que el script agrega/quita — defínela en Webflow como una combo-class con la regla de `display`.

## Instalación en Framer (< 5 min)

1. Importa los Code Components de [`examples/framer/`](examples/framer) a tu proyecto (o cópialos como componentes propios).
2. Envuelve tus botones ya diseñados con `CCTrigger` (elige el rol: `allow-all`, `open-preferences`, etc.) y tus checkboxes con `CCCategoryToggle` (elige la categoría). Envuelve los contenedores raíz del banner y del modal con `CCBanner` / `CCModal`.
3. En **Site Settings → Custom Code**, pega el mismo bloque de configuración + los dos `<script>` que en Webflow.
4. Controla la visibilidad con un Variant/estado condicional ligado a la clase `is-cc-visible` (o un Code Override que la observe).

Alternativa sin wrappers: un Code Override por capa que setea el atributo en `onMount`, si prefieres no tocar el árbol de capas.

## Snippet de instalación

Un único bloque para copiar/pegar (config + 2 `<script>` tags) — ver [`examples/webflow.html`](examples/webflow.html) completo. Los dos `<script>` cuentan como "una sola instalación": uno carga el motor (`vanilla-cookieconsent`, pineado a una versión), el otro tu capa propia (pineada a un release de este repo).

```html
<script>window.CookieConsentConfig = { /* ... */ };</script>
<script src="https://cdn.jsdelivr.net/gh/orestbida/cookieconsent@3.1.0/dist/cookieconsent.umd.js"></script>
<script src="https://cdn.jsdelivr.net/gh/TU_USUARIO/cookie-consent-framework@v0.1.0/dist/cookie-consent.min.js"></script>
```

Siempre apunta a un tag/release (`@v0.1.0`), nunca a `@latest` — evita romper producción con cambios futuros.

**Sin `defer`/`async`, y en el `<head>`, en ese orden exacto.** Los defaults de Consent Mode v2 (`ad_storage: denied`, etc.) se escriben en `dataLayer` de forma síncrona apenas corre este bloque — si lo ponés en Footer Code o con `defer`, el navegador puede ejecutar el snippet de GTM (que suele ir en Head Code, sin defer) antes que este, y GTM arrancaría sin los defaults aplicados. La parte que sí depende del HTML de tu banner/modal (buscar los `data-cc`) espera automáticamente a que el DOM esté listo — no hace falta que esperes vos por eso.

## Contrato de atributos

| Atributo | Se aplica en | Comportamiento |
|---|---|---|
| `data-cc="banner"` | Contenedor del banner | Lo registra como banner principal |
| `data-cc="modal"` | Contenedor del modal de preferencias | Lo registra como modal |
| `data-cc="allow-all"` | Botón "Aceptar todo" | Guarda consentimiento total, cierra banner/modal, desbloquea scripts |
| `data-cc="deny-all"` | Botón "Rechazar todo" | Guarda solo necesarias, cierra banner/modal |
| `data-cc="allow-selected"` | Botón "Guardar preferencias" (dentro del modal) | Lee los `data-cc-category` marcados y guarda solo esos |
| `data-cc="open-preferences"` | Cualquier trigger (banner, botón flotante, footer) | Abre el modal |
| `data-cc="close-modal"` | Botón cerrar del modal | Cierra el modal sin modificar el consentimiento guardado |
| `data-cc-category="analytics"` (o `marketing`, `preferences`, `necessary`) | Checkbox/switch dentro del modal | Refleja el estado guardado al abrir; su valor se lee al guardar |

Mecánica de visibilidad: el script solo agrega/quita la clase `is-cc-visible` sobre `data-cc="banner"`/`data-cc="modal"` — nunca aplica `display` por sí mismo. También dispara eventos en `document`: `cc:show`, `cc:hide`, `cc:consent-updated`.

## Bloqueo de scripts de terceros

```html
<!-- Antes -->
<script src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>

<!-- Después: bloqueado hasta que se acepte "analytics" -->
<script type="text/plain" data-category="analytics" src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>

<!-- Meta Pixel bloqueado hasta "marketing" -->
<script type="text/plain" data-category="marketing">
  !function(f,b,e,v,n,t,s){/* ... */}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', 'YOUR_PIXEL_ID');
  fbq('track', 'PageView');
</script>
```

## `window.CookieConsentConfig`

| Opción | Tipo | Descripción |
|---|---|---|
| `mode` | `'opt-in' \| 'opt-out'` | `opt-in` para GDPR/PECR/LGPD (nada corre hasta consentir). `opt-out` solo si tu caso de uso lo permite. |
| `revision` | `number` | Subir fuerza re-consentimiento (ej. al cambiar la política de cookies). |
| `expiration` | `number` (meses) | Vigencia del consentimiento antes de volver a preguntar. |
| `categories.<nombre>.readOnly` | `boolean` | Categoría siempre activa, no desactivable (usar en `necessary`). |
| `categories.<nombre>.enabled` | `boolean` | Estado por defecto antes de cualquier consentimiento. |
| `categories.<nombre>.consentModeFields` | `string[]` | Campos de Consent Mode v2 que esta categoría controla. |
| `categories.<nombre>.services` | `object` | Servicios individuales dentro de la categoría (GA4, Hotjar, etc.). |
| `consentMode.enabled` | `boolean` | Activa la integración con Google Consent Mode v2. |
| `consentMode.integration` | `'gtm' \| 'gtag' \| 'both'` | Vía de envío del consent update. |
| `consentMode.defaults` | `object` | Estado por defecto (`denied`) antes de cualquier interacción. |
| `gpc.respect` | `boolean` | Si `true`, honra la señal Global Privacy Control / Do Not Sell. |
| `gpc.categoryToDeny` | `string` | Categoría que se deniega automáticamente cuando se detecta GPC. |
| `logging.endpoint` | `string \| null` | URL propia opcional para enviar el log de consentimiento. localStorage siempre está activo. |
| `locale.default` | `string` | Idioma por defecto. |
| `locale.autoDetect` | `'html' \| 'browser' \| false` | Cómo detectar el idioma activo. |
| `locale.strings` | `object` | Diccionario **solo de accesibilidad** (aria-labels) por idioma — el texto visible del banner/modal se traduce en Webflow/Framer, no aquí. |
| `debug` | `boolean` | Activa logging detallado por consola (ver [Debug Mode](#debug-mode)). |

## Google Consent Mode v2

El script aplica los `defaults` (`denied`) antes de cualquier tag, y traduce cada categoría aceptada/rechazada a `gtag('consent', 'update', {...})` según `consentModeFields`. Funciona tanto con GTM (vía `dataLayer.push(['consent', ...])`) como con `gtag.js` directo — configurable con `consentMode.integration`.

## Integración con Google Tag Manager

Con `consentMode.integration: 'gtm'` (o `'both'`), este framework se encarga de la parte de **señalización** (defaults + updates en `dataLayer`). El contenedor de GTM y las etiquetas dentro de él son responsabilidad tuya, en dos lugares distintos:

1. **Orden del snippet de GTM**: pegalo en Head Code, **después** de nuestro bloque de instalación (ver sección anterior). Así los defaults ya están en `dataLayer` cuando GTM arranca.

   ```html
   <!-- 1) CookieConsentConfig + vanilla-cookieconsent + cookie-consent.min.js (ver arriba) -->

   <!-- 2) Recién ahora el snippet estándar de GTM -->
   <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
   new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
   j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
   'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
   })(window,document,'script','dataLayer','GTM-XXXXXXX');</script>
   ```
   El `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-XXXXXXX" ...></iframe></noscript>` va donde siempre, justo después de `<body>`.

2. **No envuelvas el snippet de GTM en `type="text/plain" data-category="..."`.** El patrón de bloqueo (sección anterior) es para scripts de terceros sueltos que vos cargás directo (GA4, Meta Pixel sin pasar por GTM). El contenedor de GTM en sí debe cargar siempre — es GTM el que, tag por tag, decide si dispara o no según el estado de consentimiento que le llega por `dataLayer`.

3. **Configurá "Additional Consent Checks" en cada etiqueta dentro de GTM** (Google Ads, GA4, Meta, etc.): en el editor de la etiqueta → Consent Settings → marcá `ad_storage`, `analytics_storage`, etc. según corresponda. Esto es 100% configuración del lado de GTM — nuestro script solo garantiza que esos valores lleguen correctos y a tiempo a `dataLayer`, no reemplaza esa configuración.

Si el sitio **no usa GTM** y carga GA4/Meta Pixel directo en el `<head>`/Custom Code, usá en cambio el patrón de bloqueo con `type="text/plain" data-category="..."` de la sección [Bloqueo de scripts de terceros](#bloqueo-de-scripts-de-terceros) — ahí sí el script controla directamente cuándo se ejecuta cada tag.

## Debug Mode

Actívalo con `CookieConsentConfig.debug = true`. Todo el output va por `console.group`/`console.table`, nunca al DOM (se mantiene el principio headless incluso en desarrollo). Cubre: inicialización, escaneo de atributos `data-cc`/`data-cc-category` (con warnings de atributos mal escritos o categorías inexistentes), consentimiento previo cargado, cada cambio de estado, el payload exacto enviado a Consent Mode, detección de GPC, y confirmación de escritura del log.

## Cumplimiento normativo — qué configurar por región

| Normativa | `mode` | Notas |
|---|---|---|
| **GDPR / ePrivacy (UE)** | `opt-in` | Opt-in explícito, nada pre-marcado, granularidad por categoría, igual de fácil rechazar que aceptar (usa `deny-all` con el mismo peso visual que `allow-all` en tu diseño), acceso permanente vía `open-preferences`, log de consentimiento activo. |
| **UK GDPR / PECR** | `opt-in` | Mismos requisitos que GDPR. |
| **CCPA / CPRA (California)** | `opt-in` u `opt-out` según tu modelo de negocio | Activa `gpc.respect: true` para honrar la señal Global Privacy Control como "Do Not Sell or Share". |
| **LGPD (Brasil) y otras leyes LATAM** | `opt-in` | Mismo modelo que GDPR; usa `locale` para adaptar el idioma sin cambiar la lógica de categorías. |

Este framework provee los mecanismos (opt-in real, bloqueo de scripts, GPC, log, expiración/revisión); la redacción legal de las políticas y el copy del banner siguen siendo responsabilidad de cada proyecto/cliente.

## Solución de problemas

**"El consentimiento no persiste al recargar la página" / `document.cookie` aparece vacío después de aceptar.**
Causa casi siempre: una extensión de bloqueo de anuncios/trackers (AdBlock, uBlock Origin, etc.) con una lista de filtros tipo "Fanboy's Cookiemonster" o "EasyList Cookie List" activa. Estas listas están diseñadas específicamente para interferir con banners de cookies — bloquean el script, o dejan que se ejecute pero borran la cookie de consentimiento apenas se escribe, para que el banner "no moleste más". No es un bug del framework: pasa exactamente igual con Finsweet Cookie Consent, OneTrust, Cookiebot, etc.

Para descartarlo al debuggear: probá en una ventana de incógnito sin extensiones, o desactivá el bloqueador para el dominio y volvé a probar. En producción, esto puede afectar a una porción de tus visitantes reales (los que ya bloquean cookies de todos modos) — no hay forma de evitarlo desde el script, es una decisión del navegador/usuario.

## Estructura del repo

```
/src        Código fuente de la capa propia (headless)
/dist       Build minificado (dist/cookie-consent.min.js), servido vía jsDelivr
/locales    Diccionarios de accesibilidad por idioma
/examples   Snippet de Webflow + Code Components de Framer + estilos de referencia
```

## Desarrollo

```
npm install
npm run build   # genera dist/cookie-consent.min.js
npm run watch   # rebuild en cada cambio
```
