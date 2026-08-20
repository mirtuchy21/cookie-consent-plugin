# Cookie Consent Framework

Capa propia, headless, de gestión de consentimiento de cookies para sitios Webflow y Framer, construida sobre [`vanilla-cookieconsent`](https://github.com/orestbida/cookieconsent) (orestbida, MIT). Gratuita de operar, sin límites por dominio, alojada en GitHub y distribuida vía jsDelivr.

**Principio central: el script nunca inyecta HTML ni diseño propio.** Todo el diseño (banner, modal, botón flotante, textos, colores, layout) vive 100% en Webflow/Framer. El script solo gestiona estado (consentimiento, categorías, expiración, Consent Mode v2, bloqueo de scripts) y comportamiento — incluyendo mostrar/ocultar banner y modal, que controla directamente (ver [mecánica de visibilidad](#contrato-de-atributos)) para que funcione sin configurar nada de CSS en la plataforma — enganchándose a un contrato de atributos `data-cc="..."` — el mismo modelo que usa Finsweet Cookie Consent con `fs-cc="..."`.

## Instalación en Webflow (< 5 min)

1. Diseña tu banner y modal de preferencias normalmente en el Designer.
2. En el panel **Custom Attributes** de cada elemento, agrega los atributos del [contrato](#contrato-de-atributos) (`data-cc="banner"`, `data-cc="allow-all"`, `data-cc-category="analytics"`, etc.). No hay objeto de configuración en JS: las categorías se descubren automáticamente a partir de los `data-cc-category` que uses en el HTML.
3. Ve a **Site Settings → Custom Code → Head Code** (no Footer) y pega el bloque de instalación completo de [`examples/webflow.html`](examples/webflow.html): el `<script>` de vanilla-cookieconsent y el `<script>` de este framework (con tus ajustes como atributos, ver [tabla de atributos de configuración](#atributos-de-configuración)) — en ese orden, **sin `defer`/`async`**, y **antes** que el snippet de Google Tag Manager si usás GTM (ver [Integración con Google Tag Manager](#integración-con-google-tag-manager)).
4. Para bloquear scripts de terceros hasta obtener consentimiento, cambia su `type="text/javascript"` por `type="text/plain" data-category="analytics"` (o `marketing`, etc.) — ver ejemplo abajo.
5. Publica. El script controla el `display` de banner y modal directamente — no hace falta definir nada de CSS/combo-class en Webflow para que se muestren u oculten. Opcional: si en algún momento querés animar la apertura/cierre con Webflow Interactions, el script también agrega/quita la clase `is-cc-visible` en paralelo como hook.

## Instalación en Framer (< 5 min)

1. Importa los Code Components de [`examples/framer/`](examples/framer) a tu proyecto (o cópialos como componentes propios).
2. Envuelve tus botones ya diseñados con `CCTrigger` (elige el rol: `allow-all`, `open-preferences`, etc.) y tus checkboxes con `CCCategoryToggle` (elige la categoría). Envuelve los contenedores raíz del banner y del modal con `CCBanner` / `CCModal`.
3. En **Site Settings → Custom Code**, pega el mismo bloque de configuración + los dos `<script>` que en Webflow.
4. No hace falta configurar visibilidad: el script controla el `display` directamente. Opcional: si querés animar la apertura/cierre, ligá un Variant/Code Override a la clase `is-cc-visible` que el script también agrega/quita en paralelo.

Alternativa sin wrappers: un Code Override por capa que setea el atributo en `onMount`, si prefieres no tocar el árbol de capas.

## Snippet de instalación

Dos `<script>` tags, sin objeto de configuración en JS aparte — ver [`examples/webflow.html`](examples/webflow.html) completo. Uno carga el motor (`vanilla-cookieconsent`, pineado a una versión), el otro tu capa propia (pineada a un release de este repo), con todos los ajustes como atributos `data-cc-*` sobre ese mismo tag.

```html
<script src="https://cdn.jsdelivr.net/gh/orestbida/cookieconsent@3.1.0/dist/cookieconsent.umd.js"></script>
<script
  src="https://cdn.jsdelivr.net/gh/mirtuchy21/cookie-consent-plugin@v0.3.0/dist/cookie-consent.min.js"
  data-cc-mode="opt-in"
></script>
```

Con solo `data-cc-mode="opt-in"` (o directamente sin atributos, ya que es el default) alcanza para el caso GDPR estándar — el resto de los atributos son opcionales, ver [tabla de configuración](#atributos-de-configuración).

Siempre apunta a un tag/release (`@v0.3.0`), nunca a `@latest` — evita romper producción con cambios futuros.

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
| `data-cc-category="analytics"` (o el nombre que quieras — `marketing`, `preferences`, `necessary`, o uno propio) | Checkbox/switch dentro del modal | Registra la categoría (el script la descubre así, no hay que declararla en JS), refleja el estado guardado al abrir, y su valor se lee al guardar |
| `data-cc-consent-fields="ad_storage,ad_user_data"` | Mismo elemento que `data-cc-category` | Solo para categorías con nombre propio: qué campos de Consent Mode v2 controla. `analytics` y `marketing` ya traen mapeo por defecto, no lo necesitan. |
| `data-cc-embed-src="https://..."` | `<iframe>` (en vez de `src` directo) | Bloquea el embed hasta que se acepte su categoría (default `marketing`, o la que declares con `data-cc-category` en el mismo elemento) — ver [Bloqueo de embeds de terceros](#bloqueo-de-embeds-de-terceros-youtube-vimeo-google-maps). Solo hace falta para dominios fuera de la lista automática o para HTML estático puro. |

Mecánica de visibilidad: el script controla el `display` de `data-cc="banner"`/`data-cc="modal"` directamente — funciona con cero configuración de CSS en Webflow/Framer. Al ocultar fuerza `display: none`; al mostrar simplemente lo saca (el layout que ya tenga el elemento, block/flex/grid, vuelve a aplicar solo). También agrega/quita la clase `is-cc-visible` en paralelo, como hook opcional por si en algún momento querés animar la apertura/cierre con Webflow Interactions — nunca es lo único que controla si el elemento se ve. También dispara eventos en `document`: `cc:show`, `cc:hide`, `cc:consent-updated`.

`necessary` es una categoría especial: siempre existe (aunque no le pongas un checkbox), siempre está activa y no es desactivable — no hace falta declararla en ningún lado.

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

## Bloqueo de embeds de terceros (YouTube, Vimeo, Google Maps...)

Un `<iframe>` no se puede bloquear con el mismo patrón `type="text/plain"` de los scripts — el navegador dispara la carga del iframe apenas lo parsea, así que necesita su propio mecanismo. Este framework tiene dos capas:

**1. Automática — no requiere ningún atributo.** Si el `src` del iframe apunta a un dominio conocido, se bloquea solo (categoría implícita `marketing`) hasta que se acepte:

```
youtube.com, youtube-nocookie.com, youtu.be, vimeo.com, player.vimeo.com,
google.com/maps, maps.google.com, open.spotify.com, soundcloud.com,
instagram.com, facebook.com/plugins, twitter.com, x.com, tiktok.com
```

Cubre el caso más común en Webflow: el propio widget nativo de video (YouTube/Vimeo) suele armar su `<iframe>` sin que vos toques nada — el detector lo encuentra y lo bloquea sin configuración.

**2. Manual — `data-cc-embed-src`, como red de seguridad.** Para dominios fuera de la lista, o si preferís no depender del detector automático:

```html
<!-- Antes -->
<iframe src="https://www.youtube.com/embed/VIDEO_ID"></iframe>

<!-- Después: bloqueado hasta que se acepte "marketing" -->
<iframe data-cc-embed-src="https://www.youtube.com/embed/VIDEO_ID"></iframe>

<!-- Con categoría propia en vez del default "marketing" -->
<iframe data-cc-category="maps" data-cc-embed-src="https://www.google.com/maps/embed?..."></iframe>
```

**Límite honesto, no exclusivo de este framework:** si el `<iframe>` está escrito como HTML estático puro (por ejemplo, pegado con el elemento "Embed" de código de Webflow) y el navegador ya empezó a cargarlo antes de que el script corra, ni la detección automática ni ninguna herramienta sin servidor propio (Cookiebot necesita un backend que escanea tu sitio; Finsweet Cookie Consent — la referencia de este proyecto — resuelve esto exactamente igual, con su propio atributo manual `fs-cc-src`) puede garantizar ganarle esa carrera al 100%. Para ese caso puntual, usá siempre `data-cc-embed-src` en vez de `src` desde el vamos.

## Atributos de configuración

Todos los ajustes globales van como atributos sobre el mismo `<script>` que carga `cookie-consent.min.js` — no existe un objeto de configuración en JS. Todos son opcionales; si los omitís, se usa el default.

| Atributo | Tipo / valores | Default | Descripción |
|---|---|---|---|
| `data-cc-mode` | `'opt-in' \| 'opt-out'` | `opt-in` | `opt-in` para GDPR/PECR/LGPD (nada corre hasta consentir). `opt-out` solo si tu caso de uso lo permite — pre-activa todas las categorías no necesarias. |
| `data-cc-revision` | `number` | `0` | Subir fuerza re-consentimiento (ej. al cambiar la política de cookies). |
| `data-cc-expiration` | `number` (meses) | `6` | Vigencia del consentimiento antes de volver a preguntar. |
| `data-cc-consent-mode` | `'gtm' \| 'gtag' \| 'both' \| 'off'` | `both` | Vía de envío del consent update a Google Consent Mode v2, o `off` para desactivarlo. Los defaults (`denied`) y el mapeo de campos por categoría (`analytics` → `analytics_storage`; `marketing` → `ad_storage`/`ad_user_data`/`ad_personalization`) vienen incluidos — para categorías con nombre propio, agregá `data-cc-consent-fields` en el checkbox (ver [contrato de atributos](#contrato-de-atributos)). |
| `data-cc-gpc-deny` | nombre de categoría, o `'off'` | `marketing` | Categoría que se deniega automáticamente cuando se detecta la señal Global Privacy Control / Do Not Sell. `off` desactiva el chequeo de GPC. |
| `data-cc-logging-endpoint` | `string` (URL) | *(ninguno)* | URL propia opcional para enviar el log de consentimiento. localStorage siempre está activo, con o sin este atributo. |
| `data-cc-debug` | `'true' \| 'false'` | `false` | Activa logging detallado por consola (ver [Debug Mode](#debug-mode)). |

No hay configuración de idioma: el framework es headless y no traduce texto visible (eso vive en Webflow/Framer), así que no necesita saber en qué idioma está el sitio. Si el proyecto es multi-idioma, usá la localización nativa de Webflow — el script funciona igual en cualquier versión del sitio.

## Google Consent Mode v2

El script aplica los `defaults` (`denied`) antes de cualquier tag, y traduce cada categoría aceptada/rechazada a `gtag('consent', 'update', {...})` según `consentModeFields`. Funciona tanto con GTM (vía `dataLayer.push(['consent', ...])`) como con `gtag.js` directo — configurable con `consentMode.integration`.

## Integración con Google Tag Manager

Con `data-cc-consent-mode="gtm"` (o `"both"`, el default), este framework se encarga de la parte de **señalización** (defaults + updates en `dataLayer`). El contenedor de GTM y las etiquetas dentro de él son responsabilidad tuya, en dos lugares distintos:

1. **Orden del snippet de GTM**: pegalo en Head Code, **después** de nuestro bloque de instalación (ver sección anterior). Así los defaults ya están en `dataLayer` cuando GTM arranca.

   ```html
   <!-- 1) vanilla-cookieconsent + cookie-consent.min.js con sus atributos data-cc-* (ver arriba) -->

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

Actívalo con `data-cc-debug="true"` en el `<script>`. Todo el output va por `console.group`/`console.table`, nunca al DOM (se mantiene el principio headless incluso en desarrollo). Cubre: inicialización, escaneo de atributos `data-cc`/`data-cc-category` (con warnings de atributos mal escritos), consentimiento previo cargado, cada cambio de estado, el payload exacto enviado a Consent Mode, detección de GPC, y confirmación de escritura del log.

## Cumplimiento normativo — qué configurar por región

> Esto es guía de ingeniería (qué atributos configurar y por qué), no asesoría legal. Para casos límite o jurisdicciones no cubiertas acá, confirmá con asesoría legal local.

| Región / país | Normativa aplicable | `data-cc-mode` recomendado | Otros atributos relevantes | Notas |
|---|---|---|---|---|
| **Unión Europea** (todos los estados miembro) | GDPR + ePrivacy | `opt-in` | `data-cc-gpc-deny="marketing"` (default, no obligatorio pero no molesta) | Cobertura completa: opt-in explícito, nada pre-marcado, granularidad por categoría, `deny-all` con el mismo peso visual que `allow-all`, `open-preferences` siempre accesible, log de consentimiento activo. |
| **Reino Unido** | UK GDPR + PECR | `opt-in` | mismo que GDPR | Requisitos equivalentes a GDPR post-Brexit. |
| **Suiza** | revFADP (ley de protección de datos revisada) | `opt-in` (default más simple, no obligatorio) | mismo que GDPR | Suiza no tiene una directiva tipo ePrivacy propia — su ley de telecomunicaciones históricamente permite cookies en modo opt-out mientras se informe y se pueda rechazar. `opt-in` es el default más seguro si el sitio también recibe tráfico de la UE. |
| **Canadá — Quebec** | Law 25 | `opt-in` | mismo que GDPR | Vigente desde sep. 2024, la más parecida a GDPR en Norteamérica: opt-in real, perfilamiento/geolocalización apagados por defecto. Multas de hasta $25M CAD o 4% de facturación global. |
| **Canadá — resto de provincias** | PIPEDA (ley federal) | `opt-in` (default seguro, no siempre obligatorio) | mismo que GDPR | PIPEDA permite consentimiento implícito para usos de bajo riesgo bien explicados; `opt-in` te deja cubierto también si el visitante resulta ser de Quebec, sin necesitar detectarlo. |
| **Brasil** | LGPD | `opt-in` | mismo que GDPR | Modelo equivalente a GDPR/ePrivacy. |
| **Resto de LATAM** (Argentina, México, Colombia, Chile, Perú, etc.) | Leyes de protección de datos locales, varían por país | `opt-in` | mismo que GDPR | La mayoría no exige opt-in explícito con el mismo nivel de rigurosidad que GDPR/LGPD (ej. Argentina no lo exige legalmente hoy), pero aplicar opt-in igual no genera conflicto y deja el sitio preparado si la normativa local se endurece. |
| **Estados Unidos — California** | CCPA / CPRA | `opt-in` (default, más estricto de lo requerido) — `opt-out` es válido si el sitio apunta específicamente al modelo CCPA | `data-cc-gpc-deny="marketing"` (clave: CCPA/CPRA obliga a honrar la señal Global Privacy Control como "Do Not Sell/Share") | CCPA es fundamentalmente un modelo opt-out ("no vendas/compartas mis datos"), no opt-in. El default `opt-in` del framework lo satisface igual (es más estricto de lo exigido), así que sirve como default único aunque el sitio también reciba tráfico de otras regiones. |
| **Estados Unidos — resto de estados** (sin ley estatal de privacidad aplicable) | Ninguna | `opt-in` (default) | — | No es requisito legal, pero mantiene una única configuración simple si el sitio tiene tráfico mixto. |
| **Sudáfrica** | POPIA | `opt-in` | mismo que GDPR | Modelo opt-in similar a GDPR, consentimiento explícito para la recolección de datos. |
| **China** | PIPL | `opt-in` | mismo que GDPR | Equivalente asiático a GDPR — exige consentimiento separado y explícito por finalidad (analytics y marketing no pueden compartir un mismo "aceptar todo" implícito). GPC no tiene reconocimiento legal ahí, pero dejarlo activo no genera conflicto. |
| **Corea del Sur** | PIPA | `opt-in` | mismo que GDPR | Una de las normativas más estrictas del mundo — opt-in obligatorio antes de cualquier cookie o tecnología de tracking, sin excepciones relevantes. |
| **Japón** | APPI | `opt-in` (recomendado, no obligatorio aún) | mismo que GDPR | Hoy alcanza con aviso/opt-out para la mayoría del tracking, pero hay una reforma en trámite (aprobada por el Gabinete en abril 2026) que extendería protecciones a cookies e identificadores de dispositivo — conviene adelantarse. |
| **India** | DPDPA | `opt-in` | mismo que GDPR | El consentimiento es la base por defecto de la ley para procesar datos, cookies no esenciales incluidas. |
| **Australia** | Privacy Act (guías OAIC) | `opt-in` (recomendado por el regulador) | mismo que GDPR | La ley de base exige opt-in solo para datos sensibles; para tracking general las guías del regulador (OAIC) tienden a recomendar opt-in igual — zona gris todavía en discusión. |
| **País no listado / normativa desconocida** | — | `opt-in` | mismo que GDPR | Ante la duda, aplicar el estándar más estricto (GDPR-style) es la opción segura por defecto. |

**Escenarios frecuentes:**

- **Tu sitio recibe tráfico de varias regiones a la vez** (ej. UE + EEUU + LATAM en el mismo dominio Webflow): el framework configura el modo una sola vez por sitio, a nivel del `<script>` — no hay geolocalización de IP en tiempo real. La recomendación práctica es configurar para la normativa más estricta de tu mezcla real de tráfico (generalmente GDPR-style `opt-in`). Si necesitás reglas realmente distintas por visitante, eso requiere un loader externo basado en geolocalización por IP a nivel de edge/CDN que decida qué atributos inyectar — está fuera del alcance de este framework, que es intencionalmente headless y sin esa lógica.
- **Configuraste `data-cc-gpc-deny="marketing"` pero no pasa nada cuando se detecta GPC**: es casi siempre porque ninguna categoría en tu markup usa literalmente `data-cc-category="marketing"` (nombre distinto, typo, o la categoría no existe en ese banner/modal) — sin match, el chequeo de GPC es un no-op silencioso. Verificá el nombre exacto antes de asumir que el mecanismo falla.
- **No sabés de qué países son tus visitantes al momento de instalar** (típico al armar un sitio nuevo para un cliente): usá el default `opt-in` — es la opción segura que cubre el escenario más exigente sin necesitar ese dato.
- **El cliente opera en un país/normativa que no está en la tabla de arriba**: aplicá la misma lógica de fallback (`opt-in`, estilo GDPR) y confirmá con asesoría legal para esa jurisdicción puntual — esta tabla es guía de ingeniería, no reemplaza asesoría legal específica.

Para una calculadora interactiva que arma el snippet exacto según región/normativa, ver [`examples/compliance-wizard.html`](examples/compliance-wizard.html).

Este framework provee los mecanismos (opt-in real, bloqueo de scripts, GPC, log, expiración/revisión); la redacción legal de las políticas y el copy del banner siguen siendo responsabilidad de cada proyecto/cliente.

## Cumplimiento ante escáneres automáticos

Herramientas como [ConsentPro](https://consentpro.com), Cookiebot Scan o similares auditan un sitio publicado y chequean, en esencia, tres cosas. Esto es lo que este framework hace por cada una:

| Chequeo | Cómo lo cumplimos |
|---|---|
| **Ningún script/cookie/`localStorage` de tracking antes del consentimiento** | El bloqueo de Consent Mode v2 se escribe en `dataLayer` de forma síncrona al cargar (antes que GTM). Nuestro propio log de consentimiento (`localStorage`) solo se escribe *después* de una decisión — nunca antes, ver [Debug Mode](#debug-mode) para confirmarlo en consola. |
| **Embeds (YouTube/Vimeo especialmente) sin cargar antes del consentimiento** | Bloqueo automático por dominio conocido + `data-cc-embed-src` manual como red de seguridad — ver [Bloqueo de embeds de terceros](#bloqueo-de-embeds-de-terceros-youtube-vimeo-google-maps). |
| **CMP detectable** (para que el escáner sepa que el sitio *tiene* un gestor de consentimiento, no que simplemente no trackea nada) | Cargamos el `cookieconsent.umd.js` real de vanilla-cookieconsent sin modificar, con su nombre de cookie por defecto (`cc_cookie`) intacto — cualquier escáner que ya reconozca esa librería (ampliamente usada) va a detectarla. |

Ningún escáner reemplaza la revisión manual de tu implementación puntual — confirmá igual que cada script/embed de terceros en tu sitio esté efectivamente marcado con su categoría correspondiente.

## Solución de problemas

**"El consentimiento no persiste al recargar la página" / `document.cookie` aparece vacío después de aceptar.**
Causa casi siempre: una extensión de bloqueo de anuncios/trackers (AdBlock, uBlock Origin, etc.) con una lista de filtros tipo "Fanboy's Cookiemonster" o "EasyList Cookie List" activa. Estas listas están diseñadas específicamente para interferir con banners de cookies — bloquean el script, o dejan que se ejecute pero borran la cookie de consentimiento apenas se escribe, para que el banner "no moleste más". No es un bug del framework: pasa exactamente igual con Finsweet Cookie Consent, OneTrust, Cookiebot, etc.

Para descartarlo al debuggear: probá en una ventana de incógnito sin extensiones, o desactivá el bloqueador para el dominio y volvé a probar. En producción, esto puede afectar a una porción de tus visitantes reales (los que ya bloquean cookies de todos modos) — no hay forma de evitarlo desde el script, es una decisión del navegador/usuario.

**"El consentimiento no persiste al recargar" — pero solo al testear con Playwright/Puppeteer/Selenium, nunca en un navegador real.**
`vanilla-cookieconsent` trae `hideFromBots: true` por defecto: si detecta `navigator.webdriver === true` (el flag que todo navegador controlado por automatización expone), descarta el consentimiento guardado aunque la cookie esté bien escrita. No es un bug del framework ni de la librería — es intencional, para que bots/crawlers no generen consentimientos falsos. Si necesitás testear la persistencia con Playwright, enmascará el flag antes de navegar: `page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }))`.

## Estructura del repo

```
/src        Código fuente de la capa propia (headless)
/dist       Build minificado (dist/cookie-consent.min.js), servido vía jsDelivr
/examples   Snippet de Webflow + Code Components de Framer + estilos de referencia + asistente de cumplimiento (compliance-wizard.html)
```

## Desarrollo

```
npm install
npm run build   # genera dist/cookie-consent.min.js
npm run watch   # rebuild en cada cambio
```
