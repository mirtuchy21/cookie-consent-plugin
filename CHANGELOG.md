# Changelog

All notable changes to this project are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/), versioning follows [SemVer](https://semver.org/).

## [0.3.0] - 2026-08-20

### Added
- Third-party iframe embed blocking (YouTube, Vimeo, Google Maps, Spotify, SoundCloud, Instagram/Facebook, Twitter/X, TikTok) — `src/adapter/embeds.js`. Auto-detects known embed domains and blocks them with zero attributes needed (`MutationObserver`-based, best effort for iframes present in raw static HTML — see README for the honest race-condition caveat). `data-cc-embed-src` remains available as a manual fallback (mirrors Finsweet Cookie Consent's `fs-cc-src`) for domains outside the built-in list.
- README: "Cumplimiento ante escáneres automáticos" section documenting how the framework satisfies automated cookie-consent scanners (ConsentPro and similar) — script blocking, embed blocking, CMP detectability.
- Compliance wizard (`examples/compliance-wizard.html`): new "Embeds" row in the attribute table and a third interactive before/after example alongside GA4/GTM.

## [0.2.1] - 2026-08-19

### Fixed
- Banner/modal `show()`/`hide()` now control `display` directly via inline style instead of relying entirely on the platform to define what the `is-cc-visible` class does. Previously, with no CSS configured in Webflow/Framer, the banner/modal never actually appeared or hid — now it works out of the box with zero CSS setup; the class is still toggled in parallel as an optional hook for custom transitions.

## [0.2.0] - 2026-08-19

### Added
- Compliance guidance by region/regulation in the README (EU, UK, Brazil, LATAM, California CCPA/CPRA, rest of US) plus an interactive configurator (`examples/compliance-wizard.html`) that recommends the right `data-cc-*` attributes per project.

### Changed
- **Breaking:** configuration moved entirely to `data-cc-*` attributes on the install `<script>` tag — no more `window.CookieConsentConfig` object, matching the Finsweet Cookie Consent (`fs-cc`) model.
- **Breaking:** categories are auto-discovered from `data-cc-category` usage in the markup instead of being declared in JS. `necessary` always exists implicitly.
- Consent Mode v2 field mapping now has built-in defaults for `analytics`/`marketing` category names, overridable per element with `data-cc-consent-fields`.
- Debug mode is now `data-cc-debug="true"` on the script tag.

### Removed
- **Breaking:** locale/i18n layer entirely (`/locales`, `locale.strings`, auto-detection). The script never renders text, so it has no language concept — multi-language sites are handled by Webflow/Framer's own localization.

## [0.1.0] - 2026-08-18

### Added
- Initial headless adapter layer over `vanilla-cookieconsent` v3, configured via a `window.CookieConsentConfig` object.
- `data-cc` / `data-cc-category` attribute contract for Webflow and Framer.
- Google Consent Mode v2 integration (GTM `dataLayer` and/or `gtag.js`).
- Global Privacy Control (GPC) / Do Not Sell support.
- Consent log (localStorage always on, optional remote endpoint).
- Framer Code Components: `CCTrigger`, `CCCategoryToggle`, `CCBanner`, `CCModal`.
- Accessibility-only locale dictionary (`/locales`), auto-detected from `html[lang]` or `navigator.language`.
