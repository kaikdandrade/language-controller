<h1 align="center">🌐 LanguageController</h1>

<p align="center">
  <strong>A lightweight, dependency-free i18n controller for translating the DOM in Vanilla JS.</strong><br>
  Drop in one script, add <code>data-lang</code> to your HTML and switch languages instantly.
</p>

<p align="center">
  <a href="https://kaikdandrade.github.io/language-controller/"><strong>📖 Documentation & live demo</strong></a>
  ·
  <a href="https://github.com/kaikdandrade/language-controller/issues">Report a bug</a>
  ·
  <a href="https://github.com/kaikdandrade/language-controller/issues">Request a feature</a>
</p>

<p align="center">
  <a href="https://github.com/kaikdandrade/language-controller/releases"><img src="https://img.shields.io/github/v/release/kaikdandrade/language-controller" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-f7df1e" alt="Vanilla JS">
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="Zero dependencies">
  <a href="https://www.jsdelivr.com/package/gh/kaikdandrade/language-controller"><img src="https://data.jsdelivr.com/v1/package/gh/kaikdandrade/language-controller/badge" alt="jsDelivr hits"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/kaikdandrade/language-controller" alt="MIT License"></a>
  <a href="https://github.com/kaikdandrade/language-controller/stargazers"><img src="https://img.shields.io/github/stars/kaikdandrade/language-controller" alt="Stars"></a>
</p>

---

## Table of contents

- [Why LanguageController?](#why-languagecontroller)
- [Features](#features)
- [Installation](#installation)
- [Quick start](#quick-start)
- [The dictionary](#the-dictionary)
- [Configuration](#configuration)
- [Guides](#guides)
  - [Choosing the initial language](#choosing-the-initial-language)
  - [Translating attributes](#translating-attributes)
  - [Interpolation](#interpolation)
  - [Pluralization](#pluralization)
  - [Fallback language](#fallback-language)
  - [Loading languages on demand (JSON)](#loading-languages-on-demand-json)
  - [Listening for language changes](#listening-for-language-changes)
  - [Formatting numbers, currencies and dates](#formatting-numbers-currencies-and-dates)
  - [Dynamic content](#dynamic-content)
  - [Building a language selector](#building-a-language-selector)
- [API reference](#api-reference)
- [TypeScript](#typescript)
- [Security](#security)
- [Browser support](#browser-support)
- [Versioning](#versioning)
- [Contributing](#contributing)
- [License](#license)

## Why LanguageController?

Most i18n libraries are built for frameworks and bundlers. LanguageController is for everything else: static sites, landing pages, prototypes, server-rendered pages and small apps that just need to speak more than one language.

- **One file, zero dependencies.** Add a `<script>` tag and you are done. No build step required.
- **HTML first.** Mark elements with `data-lang` and the controller translates them for you.
- **Built on web standards.** Pluralization and formatting use the browser's native `Intl` APIs.
- **Safe by default.** Interpolated values are escaped, and missing keys never break your page.

## Features

| | |
| :--- | :--- |
| 🔄 **Live translation** | Translates every `data-lang` element and keeps `<html lang>` in sync. |
| 🏷️ **Attributes** | Translates `placeholder`, `title`, `aria-label`, `alt` and any other attribute with `data-lang-attr`. |
| 🧩 **Nested keys** | Organize texts in nested objects and reach them with paths like `buttons/save`. |
| 💬 **Interpolation** | Insert values by name (`{name}`) or by position, from JavaScript or straight from HTML. |
| 🔢 **Pluralization** | Picks the right form (`one`, `few`, `other`...) for each language with `Intl.PluralRules`. |
| 🛟 **Fallback** | Missing keys are looked up in a fallback language, then shown as a visible warning. |
| 🌍 **Detection & persistence** | Uses the visitor's browser language and remembers their choice in `localStorage`. |
| 📦 **Lazy loading** | Keep each language in its own JSON file and download it only when needed. |
| 📣 **Events** | React to language changes with `onChange()` or the `languagechange` DOM event. |
| 💱 **Formatting** | Format numbers, currencies and dates in the active locale. |
| 👀 **Dynamic content** | Translate content added later with `translate()` or the optional `MutationObserver`. |
| 🔒 **XSS-safe** | Interpolated values are HTML-escaped automatically. |
| 🟦 **TypeScript** | Ships with type definitions for autocomplete in your editor. |

## Installation

### CDN (recommended)

```html
<!-- Latest 1.x: receives fixes and new features, never breaking changes -->
<script src="https://cdn.jsdelivr.net/gh/kaikdandrade/language-controller@1/LanguageController.js"></script>

<!-- Or pin an exact version -->
<script src="https://cdn.jsdelivr.net/gh/kaikdandrade/language-controller@1.0.0/LanguageController.js"></script>
```

The script exposes a global `LanguageController` class.

### Download

Download [`LanguageController.js`](LanguageController.js) from the [latest release](https://github.com/kaikdandrade/language-controller/releases) and include it in your project:

```html
<script src="./LanguageController.js"></script>
```

### npm

```bash
npm install language-controller
```

```javascript
// CommonJS
const LanguageController = require('language-controller');

// ES modules and bundlers
import LanguageController from 'language-controller';
```

TypeScript types are included, so no `@types` package is needed.

### CommonJS / bundlers

```javascript
const LanguageController = require('./LanguageController.js');
```

## Quick start

**1. Mark up your HTML** with the path of each text in the dictionary:

```html
<h1 data-lang="title"></h1>
<p data-lang="messages/welcome" data-lang-vars='{"name": "Ada"}'></p>
<button data-lang="buttons/save"></button>
```

**2. Create the controller** with your translations and activate a language:

```html
<script src="https://cdn.jsdelivr.net/gh/kaikdandrade/language-controller@1/LanguageController.js"></script>
<script>
  const i18n = new LanguageController({
    languages: {
      en: {
        lang: 'en-US',
        title: 'My App',
        messages: { welcome: 'Welcome, {name}!' },
        buttons: { save: 'Save' }
      },
      es: {
        lang: 'es-ES',
        title: 'Mi aplicación',
        messages: { welcome: '¡Bienvenido, {name}!' },
        buttons: { save: 'Guardar' }
      }
    }
  });

  i18n.setLanguage('en');
</script>
```

**3. Switch languages** whenever you want — the whole page updates instantly:

```javascript
i18n.setLanguage('es');
```

## The dictionary

The object passed to the constructor has two properties:

- `languages` (**required**): one entry per language. Each entry is either a translation object or the URL of a JSON file.
- `config` (optional): settings, described in [Configuration](#configuration).

Every translation object **must** have a `lang` property with the language's HTML code (for example `en-US` or `pt-BR`). It is used for `<html lang>`, pluralization and formatting. Everything else is up to you — nest objects as deep as you like.

```javascript
const DICTIONARY = {
  config: {
    fallbackLanguage: 'en',
    defaultLanguage: 'en',
    detectLanguage: true,
    persist: true
  },
  languages: {
    en: {
      lang: 'en-US',
      title: 'My Application',
      messages: {
        welcome: 'Welcome, {name}!',
        inbox: { zero: 'No messages', one: '{count} message', other: '{count} messages' }
      },
      buttons: { save: 'Save', cancel: 'Cancel' },
      form: { email: 'Email address' }
    },
    pt: './i18n/pt.json',
    es: './i18n/es.json'
  }
};
```

> **Tip:** keep the same structure in every language. Keys missing in one language are looked up in `fallbackLanguage`.

## Configuration

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `dataset` | `string` | `'lang'` | Name of the `data-*` attribute. `'i18n'` makes it `data-i18n`, `data-i18n-vars` and `data-i18n-attr`. |
| `separator` | `string` | `'/'` | Separator used in key paths. |
| `fallbackLanguage` | `string` | — | Language checked when a key is missing in the active one. |
| `errorPlaceholder` | `string` | red warning | Text shown when a translation is missing everywhere. |
| `defaultLanguage` | `string` | — | Initial language used by `init()`. |
| `detectLanguage` | `boolean` | `false` | Makes `init()` try the browser language. |
| `persist` | `boolean \| string` | `false` | `true` remembers the choice in `localStorage` under `languageController`. A string sets a custom key. |
| `observe` | `boolean` | `false` | Automatically translates elements added to the page later. |

## Guides

### Choosing the initial language

Call `init()` instead of `setLanguage()` to let the controller choose. It tries, in order:

1. The language saved in `localStorage` (when `persist` is on)
2. The browser language (when `detectLanguage` is on)
3. `defaultLanguage`
4. The first language in the dictionary

```javascript
const i18n = new LanguageController({
  config: { defaultLanguage: 'en', detectLanguage: true, persist: true },
  languages: { /* ... */ }
});

i18n.init();
```

Browser detection matches both keys (`pt`) and `lang` values (`pt-BR`), and falls back to the base language — a visitor using `pt-PT` gets your `pt` translation.

### Translating attributes

Use `data-lang-attr` with `attribute:path` pairs separated by `;`. Values from `data-lang-vars` are available here too.

```html
<input type="email" data-lang-attr="placeholder:form/email; aria-label:form/email">
<img src="logo.png" data-lang-attr="alt:images/logo">
<button data-lang="buttons/save" data-lang-attr="title:buttons/saveHint"></button>
```

### Interpolation

Put `{placeholders}` in your texts and pass the values when translating.

```javascript
// Dictionary: welcome: 'Welcome, {name}! You have {count} new messages.'

i18n.t('messages/welcome', { name: 'Ada', count: 3 }); // by name, any order
i18n.t('copyright', [2026]);                           // by position
```

From HTML, use `data-lang-vars` with JSON:

```html
<p data-lang="messages/welcome" data-lang-vars='{"name": "Ada", "count": 3}'></p>
```

Placeholders without a value are left as they are (`{name}`), so missing data is easy to spot.

### Pluralization

Use an object with [plural categories](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules) and pass `count`. The right form is chosen with `Intl.PluralRules` for the active language, so languages with complex rules (like Russian or Arabic) just work. `zero` is optional and used when `count` is `0`.

```javascript
// Dictionary
cart: { zero: 'Your cart is empty', one: '{count} item', other: '{count} items' }

i18n.t('cart', { count: 0 }); // "Your cart is empty"
i18n.t('cart', { count: 1 }); // "1 item"
i18n.t('cart', { count: 5 }); // "5 items"
```

```html
<span data-lang="cart" data-lang-vars='{"count": 2}'></span>
```

### Fallback language

When a key is missing in the active language, it is looked up in `fallbackLanguage`. If it is missing there too, `errorPlaceholder` is shown so the problem is visible instead of silent.

```javascript
new LanguageController({
  config: { fallbackLanguage: 'en', errorPlaceholder: '⚠ missing translation' },
  languages: { /* ... */ }
});
```

### Loading languages on demand (JSON)

Use a URL instead of an object and the language is downloaded the first time it is used. Already-loaded languages are switched instantly.

```javascript
const i18n = new LanguageController({
  languages: {
    en: { lang: 'en-US', title: 'My App' }, // bundled
    pt: './i18n/pt.json',                   // downloaded on demand
    es: './i18n/es.json'
  }
});

await i18n.setLanguage('pt'); // resolves to true when loaded and applied
```

Each JSON file has the same shape as a language object, including `lang`:

```json
{
  "lang": "pt-BR",
  "title": "Meu App"
}
```

You can also add languages later with `addLanguage('fr', './i18n/fr.json')`.

> JSON files are loaded with `fetch`, so open your page through a web server (not `file://`).

### Listening for language changes

```javascript
const stop = i18n.onChange(({ language, previous, locale }) => {
  console.log(`Switched from ${previous} to ${language} (${locale})`);
});

// Or with a DOM event
document.addEventListener('languagechange', (event) => {
  console.log(event.detail.language);
});

stop(); // removes the callback
```

### Formatting numbers, currencies and dates

All formatting uses the active language's `lang` value and accepts the standard `Intl` options.

```javascript
i18n.formatNumber(1234567.89);                 // "1,234,567.89" (en-US) · "1.234.567,89" (pt-BR)
i18n.formatNumber(0.42, { style: 'percent' }); // "42%"
i18n.formatCurrency(19.9, 'EUR');              // "€19.90" · "19,90 €" (es-ES)
i18n.formatDate(new Date(), { dateStyle: 'long' });
```

### Dynamic content

Elements added after a language is set can be translated in two ways:

```javascript
// 1. Manually, for a specific container
container.innerHTML = '<p data-lang="messages/welcome"></p>';
i18n.translate(container);

// 2. Automatically, for the whole page
new LanguageController({ config: { observe: true }, languages: { /* ... */ } });
```

Call `destroy()` to stop observing and remove all callbacks.

### Building a language selector

```html
<select id="language"></select>

<script>
  const select = document.getElementById('language');
  const names = { en: 'English', pt: 'Português', es: 'Español' };

  i18n.getLanguages().forEach((code) => select.add(new Option(names[code] ?? code, code)));

  i18n.init().then(() => (select.value = i18n.getCurrentLanguage()));
  select.addEventListener('change', () => i18n.setLanguage(select.value));
</script>
```

## API reference

| Method | Returns | Description |
| :--- | :--- | :--- |
| `new LanguageController(dictionary)` | — | Creates a controller. Throws if `languages` is missing. |
| `init()` | `Promise<boolean>` | Picks and activates the initial language (saved → browser → default → first). |
| `setLanguage(code)` | `Promise<boolean>` | Activates a language, updates `<html lang>` and translates the page. Loaded languages apply immediately. |
| `t(path, params?)` | `string` | Translated text. `params` is an object (by name) or array (by position); `count` selects plurals. |
| `getTextLanguage(path, params?)` | `string` | Same as `t()`. |
| `translate(container?)` | `void` | Translates `data-lang` and `data-lang-attr` elements inside a container (default: `document`). |
| `addLanguage(code, source)` | `void` | Adds or replaces a language (object or JSON URL). |
| `detectLanguage(preferred?)` | `string \| null` | Dictionary language that matches the browser (or the given list). |
| `onChange(callback)` | `() => void` | Runs `callback({ language, previous, locale })` on every change. Returns an unsubscribe function. |
| `formatNumber(value, options?)` | `string` | Formats a number in the active locale. |
| `formatCurrency(value, currency, options?)` | `string` | Formats a currency value. |
| `formatDate(date, options?)` | `string` | Formats a date. |
| `isValidLanguage(code)` | `boolean` | Whether the language exists in the dictionary. |
| `getCurrentLanguage()` | `string` | Active language code (e.g. `'en'`). |
| `getSelectedLanguage()` | `string` | Alias of `getCurrentLanguage()`. |
| `getCurrentLanguageHTML()` | `string` | Active HTML language code (e.g. `'en-US'`), or `''`. |
| `getLanguages()` | `string[]` | All language codes. |
| `getLanguagesHTML()` | `(string \| null)[]` | HTML code of each language (`null` if not loaded yet). |
| `destroy()` | `void` | Stops the observer and removes callbacks. |
| `LanguageController.VERSION` | `string` | Library version. |

## TypeScript

Type definitions are included in [`LanguageController.d.ts`](LanguageController.d.ts):

```typescript
import LanguageController = require('./LanguageController');

const dictionary: LanguageController.LanguageDictionary = {
  languages: { en: { lang: 'en-US', title: 'My App' } }
};

const i18n = new LanguageController(dictionary);
```

## Security

- Values passed for interpolation (from `t()` or `data-lang-vars`) are **HTML-escaped**, so user input such as names cannot inject markup or scripts.
- Texts written **in the dictionary** are inserted as HTML, which lets you use tags like `<br>` or `<strong>`. Only put trusted content in your dictionaries.
- Attribute values are set with `setAttribute`, which never interprets HTML.

## Browser support

All modern browsers (Chrome, Edge, Firefox, Safari). The library uses private class fields, `Object.hasOwn` and `Intl`, so Internet Explorer is not supported. Tests run on Node.js 18+.

## Versioning

This project follows [Semantic Versioning](https://semver.org/). Use `@1` in the CDN URL to receive fixes and new features without breaking changes. See the [CHANGELOG](CHANGELOG.md) for what changed in each version.

## Contributing

Contributions are welcome! Bug reports, ideas, translations for the documentation and pull requests all help.

1. Fork the repository.
2. Create a branch: `git checkout -b feature/my-feature`.
3. Make your changes and run the tests: `npm test` (Node.js 18+, no install needed).
4. Update the [CHANGELOG](CHANGELOG.md) under **Unreleased**.
5. Commit using [Conventional Commits](https://www.conventionalcommits.org/) (e.g. `feat: add ...`, `fix: ...`).
6. Open a pull request.

## License

Released under the [MIT License](LICENSE).

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/kaikdandrade">Kaik D' Andrade</a> · If this project helps you, consider giving it a ⭐
</p>
