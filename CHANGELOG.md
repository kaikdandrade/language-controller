# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-11-30

First stable release.

### Added
- Attribute translation with `data-lang-attr` (e.g. `placeholder:form/name; title:form/tip`).
- Pluralization with `Intl.PluralRules` (`zero`, `one`, `two`, `few`, `many`, `other`) driven by `params.count`.
- `init()`: picks the initial language from localStorage, the browser, `defaultLanguage` or the first language.
- `config.defaultLanguage`, `config.detectLanguage`, `config.persist` and `config.observe` options.
- `detectLanguage()` to match the browser language against the dictionary.
- Lazy loading of JSON dictionaries (a language can be a URL) and `addLanguage()`.
- `onChange()` and the `languagechange` event on `document`.
- `formatNumber()`, `formatCurrency()` and `formatDate()` using `Intl` and the active locale.
- `translate(container)` for content added later, and an optional `MutationObserver`.
- `t()` as a shorthand for `getTextLanguage()`, and `destroy()`.
- `config.fallbackLanguage` and a configurable `config.errorPlaceholder`.
- `LanguageController.VERSION`, `package.json`, TypeScript definitions (`LanguageController.d.ts`) and tests (`npm test`).
- Multilingual documentation site, translated with LanguageController itself.

### Changed
- `setLanguage()` now returns a `Promise<boolean>`. Languages that are already loaded are still applied immediately.
- Object interpolation uses the **key name** (`{name}` receives `params.name`). Arrays are still filled by position.
- `getLanguagesHTML()` returns `null` for languages that are not loaded yet.
- The whole project (code, docs and messages) is now in English.
- The repository was renamed to `language-controller`.

### Fixed
- Interpolated values are HTML-escaped to prevent XSS.
- Invalid JSON in `data-lang-vars` no longer stops the page from being translated.
- `getCurrentLanguageHTML()` no longer throws when no language is active.
- `isValidLanguage()` always returns a boolean.
- Invalid HTML entity in the error placeholder.

[Unreleased]: https://github.com/kaikdandrade/language-controller/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/kaikdandrade/language-controller/releases/tag/v1.0.0
