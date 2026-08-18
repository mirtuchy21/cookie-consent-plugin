# Changelog

All notable changes to this project are documented here. Format loosely follows [Keep a Changelog](https://keepachangelog.com/), versioning follows [SemVer](https://semver.org/).

## [0.1.0] - Unreleased

### Added
- Initial headless adapter layer over `vanilla-cookieconsent` v3.
- `data-cc` / `data-cc-category` attribute contract for Webflow and Framer.
- Google Consent Mode v2 integration (GTM `dataLayer` and/or `gtag.js`).
- Global Privacy Control (GPC) / Do Not Sell support.
- Consent log (localStorage always on, optional remote endpoint).
- Console-only debug mode (`CookieConsentConfig.debug`).
- Framer Code Components: `CCTrigger`, `CCCategoryToggle`, `CCBanner`, `CCModal`.
- Accessibility-only locale dictionary (`/locales`), auto-detected from `html[lang]` or `navigator.language`.
