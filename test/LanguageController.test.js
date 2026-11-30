// Tests use Node's built-in runner (node --test), no dependencies.
const test = require('node:test');
const assert = require('node:assert/strict');

/* ---------- Minimal DOM for the tests ---------- */
class FakeElement {
    constructor(attrs = {}) {
        this.attrs = { ...attrs };
        this.innerHTML = '';
        this.nodeType = 1;
    }
    getAttribute(name) { return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null; }
    setAttribute(name, value) { this.attrs[name] = String(value); }
    matches() { return false; }
}

function setupDOM(elements = []) {
    const events = [];
    global.document = {
        documentElement: new FakeElement(),
        querySelectorAll: () => elements,
        dispatchEvent: event => events.push(event),
    };
    global.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
    return { events, html: global.document.documentElement };
}

const LanguageController = require('../LanguageController.js');

const DICT = () => ({
    config: { fallbackLanguage: 'en' },
    languages: {
        en: {
            lang: 'en-US',
            greet: 'Hi {name}, you are {age}',
            onlyEn: 'English only',
            cart: { one: '{count} item', other: '{count} items' },
            form: { name: 'Your name' },
        },
        pt: {
            lang: 'pt-BR',
            greet: 'Oi {name}, você tem {age}',
            year: '© {y}',
            cart: { zero: 'Carrinho vazio', one: '{count} item', other: '{count} itens' },
            form: { name: 'Seu nome', tip: 'Digite {who}' },
        },
    },
});

test('requires the languages property', () => {
    assert.throws(() => new LanguageController({}), /languages/);
});

test('exposes VERSION', () => {
    assert.equal(LanguageController.VERSION, '1.0.0');
});

test('interpolates by name, regardless of order', async () => {
    setupDOM();
    const l = new LanguageController(DICT());
    await l.setLanguage('pt');
    assert.equal(l.t('greet', { age: 25, name: 'Ana' }), 'Oi Ana, você tem 25');
});

test('interpolates arrays by position', async () => {
    setupDOM();
    const l = new LanguageController(DICT());
    await l.setLanguage('pt');
    assert.equal(l.t('year', [2026]), '© 2026');
});

test('escapes HTML in values', async () => {
    setupDOM();
    const l = new LanguageController(DICT());
    await l.setLanguage('pt');
    assert.equal(l.t('greet', { name: '<b>x</b>', age: 1 }), 'Oi &lt;b&gt;x&lt;/b&gt;, você tem 1');
});

test('uses the fallback language and the error placeholder', async () => {
    setupDOM();
    const d = DICT();
    d.config.errorPlaceholder = '[missing]';
    const l = new LanguageController(d);
    await l.setLanguage('pt');
    assert.equal(l.t('onlyEn'), 'English only');
    assert.equal(l.t('nope'), '[missing]');
});

test('pluralizes with Intl.PluralRules and the zero form', async () => {
    setupDOM();
    const l = new LanguageController(DICT());
    await l.setLanguage('pt');
    assert.equal(l.t('cart', { count: 0 }), 'Carrinho vazio');
    assert.equal(l.t('cart', { count: 1 }), '1 item');
    assert.equal(l.t('cart', { count: 5 }), '5 itens');
    assert.equal(l.t('cart'), '{count} itens');
});

test('translates content and attributes and sets <html lang>', async () => {
    const input = new FakeElement({
        'data-lang-attr': 'placeholder:form/name; title:form/tip',
        'data-lang-vars': '{"who":"<você>"}',
    });
    const title = new FakeElement({ 'data-lang': 'form/name' });
    const broken = new FakeElement({ 'data-lang': 'form/name', 'data-lang-vars': '{oops' });
    const { html } = setupDOM([input, title, broken]);

    const warn = console.warn;
    console.warn = () => {};
    const l = new LanguageController(DICT());
    await l.setLanguage('pt');
    console.warn = warn;

    assert.equal(html.getAttribute('lang'), 'pt-BR');
    assert.equal(input.getAttribute('placeholder'), 'Seu nome');
    assert.equal(input.getAttribute('title'), 'Digite <você>'); // attributes are not HTML-escaped
    assert.equal(title.innerHTML, 'Seu nome');
    assert.equal(broken.innerHTML, 'Seu nome'); // invalid JSON does not break the page
});

test('onChange and the languagechange event', async () => {
    const { events } = setupDOM();
    const l = new LanguageController(DICT());
    const calls = [];
    const off = l.onChange(detail => calls.push(detail));
    await l.setLanguage('en');
    await l.setLanguage('pt');
    off();
    await l.setLanguage('en');
    assert.deepEqual(calls.map(c => c.language), ['en', 'pt']);
    assert.equal(calls[1].previous, 'en');
    assert.equal(events.at(-1).type, 'languagechange');
    assert.equal(events.at(-1).detail.locale, 'en-US');
});

test('detects the browser language by code, lang and prefix', () => {
    setupDOM();
    const l = new LanguageController(DICT());
    assert.equal(l.detectLanguage(['pt-BR']), 'pt');
    assert.equal(l.detectLanguage(['pt-PT']), 'pt');
    assert.equal(l.detectLanguage(['fr-FR', 'en']), 'en');
    assert.equal(l.detectLanguage(['de']), null);
});

test('init uses localStorage, then defaultLanguage', async () => {
    setupDOM();
    const store = {};
    global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };

    const d = DICT();
    d.config.persist = 'my-lang';
    d.config.defaultLanguage = 'pt';
    const l = new LanguageController(d);
    await l.init();
    assert.equal(l.getCurrentLanguage(), 'pt');

    await l.setLanguage('en');
    assert.equal(store['my-lang'], 'en');

    const l2 = new LanguageController(d);
    await l2.init();
    assert.equal(l2.getCurrentLanguage(), 'en');
    delete global.localStorage;
});

test('lazy loads JSON dictionaries', async () => {
    setupDOM();
    let fetches = 0;
    global.fetch = async () => {
        fetches++;
        return { ok: true, json: async () => ({ lang: 'es-ES', greet: 'Hola {name}' }) };
    };
    const l = new LanguageController({ languages: { en: { lang: 'en-US' }, es: './es.json' } });
    assert.deepEqual(l.getLanguagesHTML(), ['en-US', null]);
    assert.equal(await l.setLanguage('es'), true);
    assert.equal(l.t('greet', { name: 'Ana' }), 'Hola Ana');
    await l.setLanguage('es');
    assert.equal(fetches, 1);
    delete global.fetch;
});

test('formats numbers, currency and dates in the active locale', async () => {
    setupDOM();
    const l = new LanguageController(DICT());
    await l.setLanguage('pt');
    assert.equal(l.formatNumber(1234.5), '1.234,5');
    assert.match(l.formatCurrency(10, 'BRL'), /R\$\s?10,00/);
    assert.equal(l.formatDate(new Date(2026, 0, 31), { day: '2-digit', month: '2-digit', year: 'numeric' }), '31/01/2026');
});

test('getCurrentLanguageHTML returns an empty string with no active language', () => {
    setupDOM();
    const l = new LanguageController(DICT());
    assert.equal(l.getCurrentLanguageHTML(), '');
});
