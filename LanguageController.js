/**
 * LanguageController — a lightweight, dependency-free i18n controller for the DOM.
 *
 * @version 1.0.0
 * @license MIT
 * @see https://github.com/kaikdandrade/language-controller
 *
 * REQUIREMENTS:
 * 1. The dictionary must have a root `languages` property.
 * 2. Every language must define a `lang` property with its HTML language code (e.g. 'en-US').
 *
 * FEATURES:
 *
 * ✓ Translates every element with data-lang
 * ✓ Translates attributes (placeholder, title, aria-label, alt...) with data-lang-attr
 * ✓ Nested keys with a configurable path separator ('/')
 * ✓ Named ({name}) or positional (array) interpolation, with HTML escaping
 * ✓ Pluralization with Intl.PluralRules
 * ✓ Fallback language (config.fallbackLanguage)
 * ✓ Browser language detection and localStorage persistence
 * ✓ Lazy loading of JSON dictionaries
 * ✓ Change events (onChange / 'languagechange')
 * ✓ Number, currency and date formatting with Intl
 * ✓ Optional MutationObserver for content added later
 * ✓ Keeps the <html lang> attribute in sync
 *
 * @class
 * @example
 *
 * const DICTIONARY = {
 *  config: {
 *      dataset: 'lang',               // Optional. DEFAULT 'lang' = data-lang
 *      separator: '/',                // Optional. DEFAULT '/'
 *      fallbackLanguage: 'en',        // Optional. Used when a key is missing
 *      defaultLanguage: 'en',         // Optional. Initial language for init()
 *      detectLanguage: true,          // Optional. init() tries the browser language
 *      persist: true,                 // Optional. Remembers the choice in localStorage
 *      observe: false,                // Optional. Translates elements added to the DOM later
 *      errorPlaceholder: '[missing]', // Optional. Text shown when a translation is missing
 *  },
 *  languages: {
 *      en: {
 *         lang: 'en-US',
 *         title: 'My App',
 *         cart: { one: '{count} item', other: '{count} items' },
 *      },
 *      pt: './i18n/pt.json', // Loaded on demand
 *  },
 * };
 *
 * const language = new LanguageController(DICTIONARY);
 * language.init(); // or language.setLanguage('en');
 */
class LanguageController {
    /** @type {string} Library version */
    static VERSION = '1.0.0';

    /** @type {object} Translations by language code (objects, or URLs not loaded yet) */
    #dict;

    /** @type {string} Active language code (e.g. 'en', 'pt') */
    #selectedLanguage = '';

    /** @type {Set<Function>} Callbacks registered with onChange() */
    #listeners = new Set();

    /** @type {Map<string, Promise<boolean>>} JSON downloads in progress */
    #loading = new Map();

    /** @type {MutationObserver|null} DOM observer (config.observe) */
    #observer = null;

    /**
     * @type {object} config - Internal settings
     * @type {string} config.separator - Path separator used in data-lang.
     * @type {string} config.dataset - Name of the data-* attribute. DEFAULT 'lang' = data-lang.
     * @type {string} config.errorPlaceholder - Text shown when a translation is missing.
     * @type {string|null} config.fallbackLanguage - Language checked when a key is missing in the active one.
     * @type {string|null} config.defaultLanguage - Initial language used by init().
     * @type {boolean} config.detectLanguage - init() tries the browser language.
     * @type {string|null} config.storageKey - localStorage key (null = no persistence).
     * @type {boolean} config.observe - Automatically translates elements added to the DOM.
     */
    #config = {
        separator: '/',
        dataset: 'lang',
        errorPlaceholder: '<span style="color: red;">&#9888; [Translation missing]</span>',
        fallbackLanguage: null,
        defaultLanguage: null,
        detectLanguage: false,
        storageKey: null,
        observe: false,
    };

    /**
     * Creates a language controller.
     * @param {object} dictionary Root object
     * @param {object} [dictionary.config] Settings
     * @param {object} dictionary.languages Languages: translation objects or URLs of JSON files
     */
    constructor(dictionary = {}) {
        if (!dictionary || !Object.hasOwn(dictionary, 'languages'))
            throw new Error("LanguageController Error: 'languages' not found in the dictionary.");

        this.#dict = { ...dictionary.languages };
        const config = dictionary.config ?? {};

        this.#config.separator = config.separator || '/';
        this.#config.dataset = config.dataset || 'lang';
        if (typeof config.errorPlaceholder === 'string')
            this.#config.errorPlaceholder = config.errorPlaceholder;

        this.#config.fallbackLanguage = this.#checkLanguageOption('fallback', config.fallbackLanguage);
        this.#config.defaultLanguage = this.#checkLanguageOption('default', config.defaultLanguage);
        this.#config.detectLanguage = Boolean(config.detectLanguage);
        this.#config.observe = Boolean(config.observe);

        if (config.persist === true) this.#config.storageKey = 'languageController';
        else if (typeof config.persist === 'string' && config.persist) this.#config.storageKey = config.persist;
    }

    /* ------------------------------------------------------------------ */
    /* Initialization and language switching                               */
    /* ------------------------------------------------------------------ */

    /**
     * Picks and activates the initial language, in this order:
     * 1. Language saved in localStorage (config.persist)
     * 2. Browser language (config.detectLanguage)
     * 3. config.defaultLanguage
     * 4. First language in the dictionary
     *
     * @returns {Promise<boolean>} true if a language was activated.
     */
    init() {
        const candidates = [
            this.#readStorage(),
            this.#config.detectLanguage ? this.detectLanguage() : null,
            this.#config.defaultLanguage,
            this.getLanguages()[0],
        ];

        const lang = candidates.find(code => this.isValidLanguage(code));
        if (!lang) {
            console.warn('LanguageController Warning: no language available to initialize.');
            return Promise.resolve(false);
        }
        return this.setLanguage(lang);
    }

    /**
     * Changes the active language, updates <html lang> and translates the page.
     * If the language (or the fallback language) is a URL, its JSON is downloaded first.
     * Languages that are already loaded are applied synchronously.
     *
     * @param {string} langCode Language code to activate (e.g. 'en', 'pt', 'es')
     * @returns {Promise<boolean>} true if the language was activated.
     */
    async setLanguage(langCode) {
        if (!this.isValidLanguage(langCode)) {
            console.warn(`LanguageController Warning: '${langCode}' not found.`);
            return false;
        }

        // Only await when there is something to download, keeping the common case synchronous.
        if (!this.#isLoaded(langCode) && !(await this.#ensureLoaded(langCode)))
            return false;

        const fallback = this.#config.fallbackLanguage;
        if (fallback && !this.#isLoaded(fallback))
            await this.#ensureLoaded(fallback);

        const previous = this.#selectedLanguage;
        this.#selectedLanguage = langCode;

        const locale = this.getCurrentLanguageHTML() || 'en-US';
        if (typeof document !== 'undefined') {
            document.documentElement.setAttribute('lang', locale);
            this.translate();
            this.#startObserver();
        }

        this.#writeStorage(langCode);
        this.#emitChange(langCode, previous, locale);
        return true;
    }

    /**
     * Adds (or replaces) a language after the controller was created.
     * @param {string} langCode Language code (e.g. 'es')
     * @param {object|string} source Translation object or URL of a JSON file.
     */
    addLanguage(langCode, source) {
        if (typeof langCode !== 'string' || !langCode)
            throw new Error('LanguageController Error: invalid language code.');
        if (typeof source !== 'string' && !this.#isPlainObject(source))
            throw new Error(`LanguageController Error: invalid source for '${langCode}'.`);

        this.#dict[langCode] = source;
        this.#loading.delete(langCode);
        if (langCode === this.#selectedLanguage && typeof source === 'object') this.translate();
    }

    /**
     * Returns the dictionary language that best matches the browser language.
     * Compares against the keys (e.g. 'pt') and the 'lang' values (e.g. 'pt-BR').
     * @param {string[]} [preferred] Preferred languages. DEFAULT navigator.languages
     * @returns {string|null} Matching language code or null.
     */
    detectLanguage(preferred) {
        const list = preferred ?? (typeof navigator !== 'undefined'
            ? (navigator.languages?.length ? navigator.languages : [navigator.language])
            : []);

        const codes = this.getLanguages();
        const norm = value => String(value ?? '').toLowerCase();
        const localeOf = code => norm(this.#isLoaded(code) ? this.#dict[code].lang : '');

        for (const wanted of list.filter(Boolean).map(norm)) {
            const base = wanted.split('-')[0];
            const match =
                codes.find(code => norm(code) === wanted || localeOf(code) === wanted) ??
                codes.find(code => norm(code) === base || localeOf(code).split('-')[0] === base);
            if (match) return match;
        }
        return null;
    }

    /* ------------------------------------------------------------------ */
    /* Translation                                                         */
    /* ------------------------------------------------------------------ */

    /**
     * Translates elements with data-lang and data-lang-attr inside a container.
     * Useful for content added later when config.observe is off.
     * @param {ParentNode} [container] Root element. DEFAULT document
     */
    translate(container = document) {
        if (!this.#selectedLanguage || !container) return;

        const ds = this.#config.dataset;
        const selector = `[data-${ds}], [data-${ds}-attr]`;
        const elements = [];

        if (container.matches?.(selector)) elements.push(container);
        if (container.querySelectorAll) elements.push(...container.querySelectorAll(selector));

        elements.forEach(el => this.#translateElement(el));
    }

    /**
     * Returns the translated text for a path in the active language.
     *
     * @param {string} pathLang Path to the text (e.g. 'messages/welcome').
     * @param {object|Array} [params] Values to interpolate. Use 'count' for plurals.
     * @returns {string} The interpolated text, or the error placeholder.
     *
     * @example
     * getTextLanguage('title') // "My App"
     * getTextLanguage('messages/welcome', { name: 'Ana' }) // "Welcome Ana"
     * getTextLanguage('cart', { count: 3 }) // "3 items"
     */
    getTextLanguage(pathLang, params = {}) {
        return this.#getText(pathLang, params, true);
    }

    /**
     * Shorthand for getTextLanguage().
     * @param {string} pathLang Path to the text.
     * @param {object|Array} [params] Values to interpolate.
     * @returns {string}
     */
    t(pathLang, params = {}) {
        return this.getTextLanguage(pathLang, params);
    }

    /* ------------------------------------------------------------------ */
    /* Events                                                              */
    /* ------------------------------------------------------------------ */

    /**
     * Registers a callback that runs whenever the language changes.
     * A 'languagechange' event is also dispatched on document.
     * @param {(detail: {language: string, previous: string, locale: string}) => void} callback
     * @returns {() => void} Function that removes the callback.
     */
    onChange(callback) {
        if (typeof callback !== 'function')
            throw new Error('LanguageController Error: onChange expects a function.');
        this.#listeners.add(callback);
        return () => this.#listeners.delete(callback);
    }

    /**
     * Stops observing the DOM and removes all registered callbacks.
     */
    destroy() {
        this.#observer?.disconnect();
        this.#observer = null;
        this.#listeners.clear();
    }

    /* ------------------------------------------------------------------ */
    /* Formatting (Intl)                                                   */
    /* ------------------------------------------------------------------ */

    /**
     * Formats a number in the active locale.
     * @param {number} value
     * @param {Intl.NumberFormatOptions} [options]
     * @returns {string}
     */
    formatNumber(value, options = {}) {
        return new Intl.NumberFormat(this.#locale(), options).format(value);
    }

    /**
     * Formats a currency value in the active locale.
     * @param {number} value
     * @param {string} currency ISO currency code (e.g. 'USD', 'EUR', 'BRL')
     * @param {Intl.NumberFormatOptions} [options]
     * @returns {string}
     */
    formatCurrency(value, currency, options = {}) {
        return this.formatNumber(value, { ...options, style: 'currency', currency });
    }

    /**
     * Formats a date in the active locale.
     * @param {Date|number|string} date
     * @param {Intl.DateTimeFormatOptions} [options]
     * @returns {string}
     */
    formatDate(date, options = {}) {
        const value = date instanceof Date ? date : new Date(date);
        return new Intl.DateTimeFormat(this.#locale(), options).format(value);
    }

    /* ------------------------------------------------------------------ */
    /* Queries                                                             */
    /* ------------------------------------------------------------------ */

    /**
     * Checks whether a language exists in the dictionary (loaded or not).
     * @param {string} lang
     * @returns {boolean}
     */
    isValidLanguage(lang) {
        return typeof lang === 'string' && Object.hasOwn(this.#dict, lang);
    }

    /**
     * Returns the active language code.
     * @returns {string} e.g. 'pt', 'en', 'es'
     */
    getCurrentLanguage() {
        return this.#selectedLanguage;
    }

    /**
     * Alias of getCurrentLanguage().
     * @returns {string}
     */
    getSelectedLanguage() {
        return this.#selectedLanguage;
    }

    /**
     * Returns the HTML language code of the active language.
     * @returns {string} e.g. 'pt-BR', 'en-US', or '' when no language is active
     */
    getCurrentLanguageHTML() {
        return this.#isLoaded(this.#selectedLanguage) ? this.#dict[this.#selectedLanguage].lang ?? '' : '';
    }

    /**
     * Returns every language code in the dictionary.
     * @returns {string[]} e.g. ['pt', 'en', 'es']
     */
    getLanguages() {
        return Object.keys(this.#dict);
    }

    /**
     * Returns the HTML 'lang' of every language. Languages not loaded yet (URLs) return null.
     * @returns {(string|null)[]} e.g. ['en-US', 'pt-BR']
     */
    getLanguagesHTML() {
        return this.getLanguages().map(code => (this.#isLoaded(code) ? this.#dict[code].lang ?? null : null));
    }

    /* ------------------------------------------------------------------ */
    /* Internals                                                           */
    /* ------------------------------------------------------------------ */

    /** Translates the content and attributes of one element. */
    #translateElement(el) {
        const ds = this.#config.dataset;
        const path = el.getAttribute(`data-${ds}`);
        const attrs = el.getAttribute(`data-${ds}-attr`);
        const vars = this.#parseVars(el, path || attrs);

        if (path) el.innerHTML = this.#getText(path, vars, true);

        if (attrs) {
            // Format: "placeholder:form/name; title:form/tip"
            for (const pair of attrs.split(';')) {
                const index = pair.indexOf(':');
                if (index === -1) continue;
                const attr = pair.slice(0, index).trim();
                const attrPath = pair.slice(index + 1).trim();
                if (attr && attrPath) el.setAttribute(attr, this.#getText(attrPath, vars, false));
            }
        }
    }

    /** Reads and validates the data-lang-vars JSON. */
    #parseVars(el, label) {
        const attr = `data-${this.#config.dataset}-vars`;
        const raw = el.getAttribute(attr);
        if (!raw) return {};
        try {
            return JSON.parse(raw);
        } catch {
            console.warn(`LanguageController Warning: invalid JSON in ${attr} of '${label}'.`, el);
            return {};
        }
    }

    /**
     * Looks up, pluralizes and interpolates a text.
     * @param {boolean} html true escapes values as HTML (content); false for attributes.
     */
    #getText(pathLang, params, html) {
        if (!this.#selectedLanguage) return this.#config.errorPlaceholder;

        let lang = this.#selectedLanguage;
        let result = this.#resolve(lang, pathLang);

        const fallback = this.#config.fallbackLanguage;
        if (result === undefined && fallback && fallback !== lang) {
            lang = fallback;
            result = this.#resolve(lang, pathLang);
        }

        if (this.#isPluralForms(result))
            result = this.#selectPlural(result, params, this.#dict[lang].lang);

        if (typeof result !== 'string' && typeof result !== 'number')
            return this.#config.errorPlaceholder;

        return this.#interpolate(String(result), params, html);
    }

    /** Resolves a path inside a specific language. */
    #resolve(langCode, pathLang) {
        if (typeof pathLang !== 'string' || !this.#isLoaded(langCode)) return undefined;

        let result = this.#dict[langCode];
        for (const key of pathLang.split(this.#config.separator)) {
            if (result && typeof result === 'object' && Object.hasOwn(result, key))
                result = result[key];
            else
                return undefined;
        }

        if (typeof result === 'string' || typeof result === 'number' || this.#isPluralForms(result))
            return result;
        return undefined;
    }

    /** A plural object has an 'other' form and only Intl.PluralRules categories. */
    #isPluralForms(value) {
        const categories = ['zero', 'one', 'two', 'few', 'many', 'other'];
        return this.#isPlainObject(value) &&
            typeof value.other === 'string' &&
            Object.keys(value).every(key => categories.includes(key));
    }

    /** Picks the plural form based on params.count. */
    #selectPlural(forms, params, locale) {
        const count = Number(params?.count);
        if (!Number.isFinite(count)) return forms.other;
        if (count === 0 && typeof forms.zero === 'string') return forms.zero;

        let category = 'other';
        try {
            category = new Intl.PluralRules(locale || 'en-US').select(count);
        } catch { /* invalid locale: use 'other' */ }
        return forms[category] ?? forms.other;
    }

    /**
     * Interpolates values into the text.
     * - Object: {key} receives the value with the same name.
     * - Array: {keys} receive the values in order.
     * Keys without a value stay as {key}.
     */
    #interpolate(text, params, html = true) {
        if (!params || typeof params !== 'object') return text;

        const isArray = Array.isArray(params);
        let index = 0;

        return text.replace(/{(\w+)}/g, (match, key) => {
            const value = isArray ? params[index++] : (Object.hasOwn(params, key) ? params[key] : undefined);
            if (value === undefined || value === null) return match;
            return html ? this.#escapeHTML(value) : String(value);
        });
    }

    /** Escapes HTML special characters (XSS protection). */
    #escapeHTML(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /** Active locale for formatting. */
    #locale() {
        return this.getCurrentLanguageHTML() || undefined;
    }

    /** Whether the language is loaded (an object, not a URL). */
    #isLoaded(langCode) {
        return this.isValidLanguage(langCode) && this.#isPlainObject(this.#dict[langCode]);
    }

    /** Downloads the JSON of a language defined as a URL. */
    #ensureLoaded(langCode) {
        if (this.#isLoaded(langCode)) return Promise.resolve(true);
        if (this.#loading.has(langCode)) return this.#loading.get(langCode);

        const url = this.#dict[langCode];
        const promise = (async () => {
            try {
                if (typeof fetch !== 'function') throw new Error('fetch is not available');
                const response = await fetch(url);
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                if (!this.#isPlainObject(data)) throw new Error('invalid JSON content');
                if (typeof data.lang !== 'string')
                    console.warn(`LanguageController Warning: '${langCode}' has no 'lang' property.`);
                this.#dict[langCode] = data;
                return true;
            } catch (error) {
                console.error(`LanguageController Error: could not load '${langCode}' from '${url}'.`, error);
                this.#loading.delete(langCode); // allow retrying
                return false;
            }
        })();

        this.#loading.set(langCode, promise);
        return promise;
    }

    /** Validates a language option from config. */
    #checkLanguageOption(name, value) {
        if (!value) return null;
        if (this.isValidLanguage(value)) return value;
        console.warn(`LanguageController Warning: ${name} language '${value}' not found.`);
        return null;
    }

    /** Notifies callbacks and dispatches the 'languagechange' event. */
    #emitChange(language, previous, locale) {
        const detail = { language, previous, locale };
        this.#listeners.forEach(callback => {
            try {
                callback(detail);
            } catch (error) {
                console.error('LanguageController Error: onChange callback failed.', error);
            }
        });

        if (typeof document !== 'undefined' && typeof CustomEvent === 'function')
            document.dispatchEvent(new CustomEvent('languagechange', { detail }));
    }

    /** Starts the MutationObserver when config.observe is on. */
    #startObserver() {
        if (!this.#config.observe || this.#observer || typeof MutationObserver !== 'function') return;

        this.#observer = new MutationObserver(mutations => {
            for (const mutation of mutations)
                for (const node of mutation.addedNodes)
                    if (node.nodeType === 1) this.translate(node);
        });
        this.#observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    /** Reads the language saved in localStorage. */
    #readStorage() {
        if (!this.#config.storageKey) return null;
        try {
            return globalThis.localStorage?.getItem(this.#config.storageKey) ?? null;
        } catch {
            return null;
        }
    }

    /** Saves the language in localStorage. */
    #writeStorage(langCode) {
        if (!this.#config.storageKey) return;
        try {
            globalThis.localStorage?.setItem(this.#config.storageKey, langCode);
        } catch { /* storage unavailable (private mode, sandboxed iframe...) */ }
    }

    /** Whether the value is a plain object. */
    #isPlainObject(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }
}

// Works as a classic <script>, with CommonJS and with bundlers
if (typeof module !== 'undefined' && module.exports)
    module.exports = LanguageController;
else if (typeof globalThis !== 'undefined')
    globalThis.LanguageController = LanguageController;
