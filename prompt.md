# Prompt: Framework de Cookie Consent para Webflow y Framer

## Contexto

Soy freelancer y desarrollo sitios web en **Webflow** y **Framer** para múltiples clientes. Necesito construir mi propia herramienta de gestión de consentimiento de cookies (CMP), reutilizable en todos mis proyectos, inspirada en el producto comercial de Finsweet Cookie Consent (referencia visual/funcional: https://cookie-consent-fs.webflow.io/), pero:

- Gratuita de operar (sin licencias, sin costos por sitio, sin límites de dominios).
- Alojada en mi propio repositorio de **GitHub**, servida vía CDN (jsDelivr apuntando al repo, o GitHub Pages).
- Reutilizable como "producto propio": un solo script/config que pueda instalar en cualquier sitio Webflow o Framer en minutos.

## Objetivo

Construir un framework de cookie consent basado en **vanilla-cookieconsent (orestbida)** — https://github.com/orestbida/cookieconsent — como motor CMP subyacente, porque es:
- Gratuito y open source (MIT license).
- Sin dependencias, ligero (~10kb gzip).
- Mantenido activamente.
- Con soporte nativo para Google Consent Mode v2.
- Con sistema de traducciones/idiomas configurable de forma nativa.

Sobre esa base, quiero una capa propia de configuración y distribución que lo convierta en un "producto interno" fácil de instalar, versionado y consistente entre clientes.

## Requisitos funcionales

1. **Banner de consentimiento** con al menos estos estados/categorías:
   - Necesarias (siempre activas, no desactivables).
   - Preferencias/Funcionalidad.
   - Analíticas (Google Analytics, Hotjar, etc.).
   - Marketing/Publicidad (Google Ads, Meta Pixel, LinkedIn Insight, etc.).
2. **Modal de preferencias detallado** donde el usuario pueda activar/desactivar categorías individualmente (no solo aceptar/rechazar todo).
3. **Botón flotante persistente** para reabrir las preferencias de cookies en cualquier momento (icono flotante, estilo Finsweet).
4. **Bloqueo real de scripts** hasta obtener consentimiento (no solo ocultar el banner): los scripts de terceros (GA4, Meta Pixel, GTM, etc.) no deben ejecutarse hasta que el usuario consienta la categoría correspondiente. Usar el patrón `type="text/plain" data-category="analytics"` de vanilla-cookieconsent para autobloqueo.
5. **Integración con Google Consent Mode v2**:
   - Configurar el modo "consent default denied" antes de que cargue cualquier tag.
   - Actualizar el consent state (`ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`) según las categorías aceptadas.
   - Compatible con Google Tag Manager (dataLayer) y con gtag.js directo.
6. **Multi-idioma configurable**: el sistema debe permitir declarar N idiomas por sitio mediante un objeto de configuración (JSON), con detección automática por `navigator.language` o atributo `html lang`, y fallback a un idioma por defecto. No hardcodear textos; deben venir de un diccionario editable por proyecto.
7. **Registro/log de consentimiento** (opcional pero recomendado): guardar timestamp, versión de política y categorías aceptadas — ya sea en localStorage (mínimo exigido) o con opción de enviarlo a un endpoint propio para auditoría (importante para accountability bajo GDPR).
8. **Revocación y expiración**: consentimiento con caducidad configurable (ej. 6 o 12 meses) y opción de revocar en cualquier momento desde el botón flotante.

## Requisitos de cumplimiento normativo

El framework debe estar diseñado para cumplir, de forma configurable, con:
- **GDPR / ePrivacy Directive (UE)**: opt-in explícito, no pre-marcado, granularidad por categoría, igual de fácil rechazar que aceptar, acceso permanente a cambiar preferencias, registro de consentimiento.
- **UK GDPR / PECR (Reino Unido)**.
- **CCPA/CPRA (California, EE.UU.)**: incluir soporte para señal "Do Not Sell or Share My Personal Information" / Global Privacy Control (GPC).
- **LGPD (Brasil)** y otras leyes latinoamericanas de protección de datos, dado que también trabajo con clientes hispanohablantes — el diseño de categorías y textos debe ser neutral y adaptable.
- Documentar en el propio README qué configuración corresponde a cada estándar, para que yo (o un cliente) pueda activar el modo correcto por región.

## Arquitectura de integración: control de UI 100% en la plataforma (Webflow/Framer)

**Principio no negociable:** el script NO debe inyectar HTML ni CSS propio en ningún momento. Todo el diseño (banner, modal de preferencias, botón flotante, textos, colores, animaciones) se construye visualmente en Webflow o Framer. El script actúa en modo "headless": solo gestiona estado (consentimiento, categorías, expiración, Consent Mode v2, bloqueo de scripts) y comportamiento (mostrar/ocultar, abrir/cerrar, guardar), enganchándose a elementos ya existentes vía un contrato de atributos, replicando el modelo de Finsweet Cookie Consent (`fs-cc="..."`).

### Contrato de atributos (idéntico en Webflow y Framer)

| Atributo | Se aplica en | Comportamiento del script |
|---|---|---|
| `data-cc="banner"` | Contenedor del banner | Lo registra como banner principal |
| `data-cc="modal"` | Contenedor del modal de preferencias | Lo registra como modal |
| `data-cc="allow-all"` | Botón "Aceptar todo" | Guarda consentimiento total, cierra banner/modal, ejecuta scripts bloqueados |
| `data-cc="deny-all"` | Botón "Rechazar todo" | Guarda consentimiento mínimo (solo necesarias), cierra banner/modal |
| `data-cc="allow-selected"` | Botón "Guardar preferencias" (dentro del modal) | Lee los `data-cc-category` marcados y guarda solo esos |
| `data-cc="open-preferences"` | Cualquier trigger (banner, botón flotante, link en footer, etc.) | Abre el modal |
| `data-cc="close-modal"` | Botón cerrar del modal | Cierra el modal sin modificar el consentimiento guardado |
| `data-cc-category="analytics"` (o `marketing`, `preferences`, `necessary`) | Checkbox/switch dentro del modal | Vincula el input a esa categoría: refleja el estado guardado al abrir, y su valor se lee al guardar |

### Mecánica de mostrar/ocultar (sin CSS propio del script)

El script nunca aplica `display:none/flex` por sí mismo. Solo agrega o quita una clase de estado (ej. `is-cc-visible`) sobre el elemento `data-cc="banner"` o `data-cc="modal"`. El comportamiento visual (display, transición, animación) lo define el freelancer 100% desde Webflow (combo-class con la regla de display) o Framer (Variants / estado condicional del Code Component). El script también dispara eventos custom en `document` (`cc:show`, `cc:hide`, `cc:consent-updated`) para permitir enganchar interacciones nativas adicionales (Webflow Interactions, Framer overrides) sin tocar el core.

### Integración en Webflow

Se usa el panel nativo de "Custom Attributes" del Designer: el freelancer agrega `data-cc="allow-all"`, `data-cc-category="analytics"`, etc. directamente sobre los elementos ya diseñados, sin escribir código. Flujo idéntico al de Finsweet.

### Integración en Framer

Framer no ofrece (verificar en la documentación actual, puede haber cambiado) un panel de atributos custom tan directo como Webflow para capas nativas. Construir un pequeño set de **Code Components** propios, versionados en el mismo repo de GitHub, que resuelvan esto con mejor UX que escribir atributos a mano:

- `CCTrigger`: wrapper delgado con un Property Control tipo dropdown ("Role: allow-all / deny-all / open-preferences / close-modal") que el freelancer envuelve alrededor de cualquier botón ya diseñado. Internamente solo renderiza `<div data-cc={role}>{children}</div>`, por lo que en el DOM final queda exactamente el mismo contrato de atributos que en Webflow — el mismo script core funciona sin cambios en ambas plataformas.
- `CCCategoryToggle`: wrapper equivalente para los checkboxes/switches del modal, con Property Control para seleccionar la categoría (`analytics`, `marketing`, `preferences`, `necessary`).
- `CCBanner` / `CCModal`: wrappers de marcado (`data-cc="banner"` / `data-cc="modal"`) para los contenedores raíz.
- Fallback alternativo si se prefiere no agregar wrappers al árbol de capas: un Code Override aplicado por capa que setea el atributo directamente en `onMount`.

### Interacciones que el script debe resolver automáticamente (sin configuración adicional del diseñador)

- Click en `open-preferences` → abre el modal con foco automático, `aria-hidden` correcto y trap de foco (accesibilidad).
- Click en `allow-all` / `deny-all` → guarda el estado, cierra banner y modal si estaba abierto, ejecuta los scripts bloqueados que correspondan según categoría.
- Click en `allow-selected` → lee los `data-cc-category` marcados dentro del modal, guarda, cierra el modal.
- Click en `close-modal`, click fuera del modal, o tecla `Esc` → cierra sin guardar cambios.
- Al cargar la página: si ya existe consentimiento guardado y vigente, el banner no se muestra (la clase de visibilidad nunca se aplica) y los scripts correspondientes se ejecutan de inmediato.

## Requisitos de arquitectura y distribución

1. **Repositorio en GitHub** con esta estructura sugerida:
   ```
   /src            → código fuente (JS/CSS de la capa propia sobre vanilla-cookieconsent)
   /dist           → build minificado listo para producción (servido vía CDN)
   /themes         → variantes de estilo (claro/oscuro, o brandeable por cliente)
   /locales        → diccionarios de idiomas (es, en, pt, etc.)
   /examples       → ejemplos de integración para Webflow y Framer
   README.md       → documentación de instalación y configuración
   CHANGELOG.md    → versionado semántico
   ```
2. **Distribución vía CDN**: usar jsDelivr apuntando a tags/releases del repo (`https://cdn.jsdelivr.net/gh/usuario/repo@version/dist/cookie-consent.min.js`) para que cada sitio cargue una versión fija y estable, evitando romper producción con cambios futuros.
3. **Un único snippet de instalación** (HTML/JS) que se pueda pegar en:
   - Webflow: dentro de "Site Settings → Custom Code → Head/Footer Code" o embed en el proyecto.
   - Framer: dentro de "Site Settings → Custom Code" o como Code Component/Override.
4. **Configuración por sitio mediante un objeto JS externo** (no tocar el core), por ejemplo `window.CookieConsentConfig = {...}`, para que instalar en un nuevo cliente sea solo copiar el snippet + editar el objeto de config (idiomas, colores de marca, IDs de GA/GTM/Meta Pixel, categorías activas).
5. **Sin theming propio**: dado que el diseño vive 100% en Webflow/Framer (ver sección "Arquitectura de integración" más arriba), el script no debe traer CSS ni variables de estilo propias. El único "theming" que necesita el script es semántico (clase de estado `is-cc-visible` u otra convención acordada), nunca visual.
6. **Compatibilidad cross-framework**: debe funcionar igual de bien insertado como script global en Webflow que como código embebido en Framer, sin depender de frameworks (React, jQuery, etc.) que no estén ya presentes en esos entornos.

## Requisitos de facilidad de integración (developer experience)

- Instalación en **menos de 5 minutos** por sitio nuevo: 1 snippet + 1 bloque de configuración.
- Documentación clara en el README con:
  - Guía paso a paso para Webflow.
  - Guía paso a paso para Framer.
  - Tabla de opciones de configuración (categorías, idiomas, Consent Mode, expiración, colores).
  - Ejemplo de bloqueo de script de terceros (GA4, Meta Pixel, GTM) con `type="text/plain"`.
- Un archivo de ejemplo listo para copiar/pegar por cada plataforma (`/examples/webflow.html`, `/examples/framer.tsx` o `.html`).
- Versionado semántico (semver) y changelog, para poder actualizar sitios antiguos de forma controlada.

## Entregables esperados

1. Código fuente completo del framework (basado en vanilla-cookieconsent) en el repo de GitHub.
2. Build minificado en `/dist`, listo para servir vía CDN.
3. Sistema de configuración por objeto JS, con soporte multi-idioma vía diccionarios en `/locales`.
4. Integración funcional con Google Consent Mode v2 (incluye ejemplo con GTM y con gtag.js directo).
5. Botón flotante para reabrir preferencias, estilo similar al de referencia (https://cookie-consent-fs.webflow.io/).
6. Documentación (README) con guías de instalación para Webflow y Framer, tabla de configuración y notas de cumplimiento normativo (GDPR, PECR, CCPA/CPRA, LGPD).
7. Al menos un tema visual base (claro), con variables CSS para personalizar por cliente.
8. Ejemplos de integración reales para ambas plataformas.

## Restricciones

- No usar librerías de pago ni servicios de terceros con límites de uso (evitar CMPs "freemium" que cobren por dominio o por pageviews).
- No depender de frameworks pesados; debe ser JS vanilla o con build que compile a JS vanilla.
- Debe ser mantenible por una sola persona (yo), priorizando simplicidad de configuración sobre flexibilidad extrema.

---

**Instrucción final para el modelo/asistente que reciba este prompt:** antes de generar código, propone primero la arquitectura de configuración (el shape del objeto `CookieConsentConfig`) y la estructura de carpetas del repo, y espera confirmación antes de implementar el framework completo.
