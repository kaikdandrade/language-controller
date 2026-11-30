/**
 * Controlador de internacionalização (i18n) para gerenciar e aplicar
 * traduções dinâmicas na interface do usuário.
 * 
 * OBJETIVO: Facilitar a implementação de suporte a múltiplos idiomas em aplicações web.
 * 
 * OBRIGATÓRIO:
 * 1. Mantenha a mesma estrutura do dicionário para cada idioma por consistência
 * 2. Use 'lang' obrigatoriamente em cada idioma do dicionário
 * 
 * FLUXO DE USO RECOMENDADO:
 * 1. Defina seus dicionários em um arquivo separado (ex: dictionary.js) e instancie: const controller = new LanguageController(DICTIONARY)
 * 2. Use nomes descritivos para as chaves (ex: 'controls', 'messages', 'buttons')
 * 
 * RECURSOS PRINCIPAIS:
 *
 * ✓ Fallback automático para um idioma padrão (config.fallbackLanguage)
 * 
 * ✓ Navegação em objetos aninhados com notação '/'
 * 
 * ✓ Atualização dinâmica de todos os elementos com data-lang
 * 
 * ✓ Suporte a objetos de tradução completamente flexíveis
 * 
 * ✓ Gerenciamento automático do atributo lang na tag <html>
 * 
 * @class
 * @example
 * 
 * const DICTIONARY = {
 *  config: {
 *      dataset: 'lang', // Atributo opcional. DEFAULT lang='data-lang'
 *      separator: '/', // Atributo opcional. DEFAULT '/'
 *      fallbackLanguage: 'en', // Atributo opcional. Idioma usado quando faltar uma chave
 *      errorPlaceholder: '[missing]', // Atributo opcional. Texto exibido quando a tradução não existir
 *  },
 * 
 *  // Abaixo será a contrução do dicionário realmente
 *  languages: {
 *      en: {
 *         lang: 'en-US',
 *         title: 'My App',
 *         buttons: { save: 'Save', cancel: 'Cancel' }
 *        },
 *      pt: {
 *          lang: 'pt-BR',
 *          title: 'Meu App',
 *          buttons: { save: 'Salvar', cancel: 'Cancelar' }
 *       },
 *    },
 * };
 *
 * const language = new LanguageController(DICTIONARY);
 * language.setLanguage('en');
 */
class LanguageController {
    /** @type {HTMLElement} Elemento raiz (HTML) do documento */
    #html = document.documentElement;

    /** @type {object} Dicionário contendo as frases das traduções disponíveis */
    #dict;

    /** @type {string} Código da linguagem atualmente selecionada (ex: 'pt-BR', 'en-US') */
    #selectedLanguage = '';

    /** 
     * @type {object} config - Configurações internas
     * @type {string} config.separator - Separação usada no pathLang de data-lang para encontrar o caminho de tradução dentro do dicionário.
     * @type {string} config.dataset - Regra usada para buscar os elementos que precisam de tradução no HTML. DEFAULT 'lang'='data-lang'.
     * @type {string} config.errorPlaceholder - Texto padrão exibido ao não encontrar a tradução no dicionário com o caminho especificado.
     * @type {string|null} config.fallbackLanguage - Idioma consultado quando a chave não existe no idioma ativo.
     */
    #config = {
        separator: '/',
        dataset: 'lang',
        errorPlaceholder: '<span style="color: red;">&#9888; [Translation missing]</span>',
        fallbackLanguage: null,
    };

    /**
     * Cria uma instância do controlador de linguagem.
     * @param {object} dictionary Objeto pai que guarda as informações necessárias
     * @param {object} dicionary.config Dicionário filho contendo as informações de configuração da classe
     * @param {object} dicionary.languages Dicionário filho contendo todas as informações de idioma
     */
    constructor(dictionary = {}) {
        if (!Object.hasOwn(dictionary, 'languages'))
            throw new Error("LanguageController Error: 'languages' not found in the dictionary.");

        this.#dict = dictionary.languages;
        const config = dictionary.config ?? {};
        this.#config.separator = config.separator || '/';
        this.#config.dataset = config.dataset || 'lang';
        if (typeof config.errorPlaceholder === 'string')
            this.#config.errorPlaceholder = config.errorPlaceholder;

        if (config.fallbackLanguage) {
            if (this.isValidLanguage(config.fallbackLanguage))
                this.#config.fallbackLanguage = config.fallbackLanguage;
            else
                console.warn(`LanguageController Warning: fallback language '${config.fallbackLanguage}' not found.`);
        }
    }

    /**
     * Varre o DOM em busca dos elementos com o dataset configurado e atualiza o conteúdo de acordo com o idioma
     * @param {HTMLElement} container Elemento pai usado na busca dos elementos. Default document (DOM)
     */
    #loadLanguage(container = document) {
        const selector = `[data-${this.#config.dataset}]`;
        const elements = container.querySelectorAll(selector);

        elements.forEach((el) => {
            const path = el.getAttribute(`data-${this.#config.dataset}`);
            if (!path) return;

            // Suporte para passar dados via atributo extra (opcional)
            const rawVars = el.getAttribute(`data-${this.#config.dataset}-vars`);
            let vars = {};
            if (rawVars) {
                try {
                    vars = JSON.parse(rawVars);
                } catch {
                    console.warn(`LanguageController Warning: invalid JSON in data-${this.#config.dataset}-vars of '${path}'.`, el);
                }
            }
            el.innerHTML = this.getTextLanguage(path, vars);
        });
    }

    /**
     * Escapa caracteres especiais de HTML para evitar injeção de código (XSS)
     * quando valores dinâmicos são inseridos no texto de tradução.
     * @param {*} value Valor a ser escapado.
     * @returns {string} Valor seguro para inserir em HTML.
     */
    #escapeHTML(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Responsável por interpolar variáveis dentro do texto de tradução.
     *
     * - Objeto: cada {chave} é substituída pelo valor de mesmo nome (ex: { name: 'Ana' } → {name}).
     * - Array: as {chaves} são substituídas pela ordem em que aparecem no texto.
     *
     * Os valores são escapados (HTML) antes da inserção. Chaves sem valor permanecem como {chave}.
     *
     * @param {string} text Texto de tradução a ser interpolado.
     * @param {Object|Array} params Variáveis a serem interpoladas. Ex: { name: "João", year: 2026 } ou [2026]
     * @returns {string} Texto de tradução interpolado.
     */
    #interpolate(text, params) {
        if (!params || typeof params !== 'object') return text;

        const isArray = Array.isArray(params);
        let index = 0;

        return text.replace(/{(\w+)}/g, (match, key) => {
            const replacement = isArray
                ? params[index++]
                : (Object.hasOwn(params, key) ? params[key] : undefined);

            return replacement !== undefined && replacement !== null
                ? this.#escapeHTML(replacement)
                : match;
        });
    }

    /**
     * Altera a linguagem ativa, atualiza o atributo 'lang' na tag <html> e recarrega todos os elementos do HTML
     *  
     * COMPORTAMENTO COM FALLBACK:
     * - Se o idioma existe: Ativa esse idioma
     * - Se não existe emite um aviso e para o método
     * 
     * @param {string} langCode Código do idioma a ativar (ex: 'en', 'pt', 'es')
     */
    setLanguage(langCode) {
        if (this.isValidLanguage(langCode))
            this.#selectedLanguage = langCode;
        else {
            console.warn(`LanguageController Warning: '${langCode}' not found.`);
            return;
        }

        const locale = this.#dict[this.#selectedLanguage].lang ?? 'en-US';
        this.#html.setAttribute('lang', locale);
        this.#loadLanguage();
    }

    /**
     * Verifica se o código do idioma existe no dicionário.
     * @param {string} lang 
     */
    isValidLanguage(lang) {
        return typeof lang === 'string' && Object.hasOwn(this.#dict, lang);
    }

    /**
     * Navega pelos dados de tradução atual para encontrar o texto baseado no caminho especificado.
     * 
     * @param {string} pathLang - Caminho para acessar o texto no objeto de idioma.
     * @returns {string} O texto traduzido iterpolado ou placeholder de erro
     * 
     * @example
     * getTextLanguage('title') // retorna "My App"
     * getTextLanguage('messages/welcome', { name: User.name }) // "Welcome {name}" retorna "Welcome Fulano"
     */
    getTextLanguage(pathLang, params = {}) {
        if (!this.#selectedLanguage) return this.#config.errorPlaceholder;

        let result = this.#resolve(this.#selectedLanguage, pathLang);

        const fallback = this.#config.fallbackLanguage;
        if (result === undefined && fallback && fallback !== this.#selectedLanguage)
            result = this.#resolve(fallback, pathLang);

        if (result === undefined)
            return this.#config.errorPlaceholder;

        return this.#interpolate(String(result), params);
    }

    /**
     * Busca o texto de um caminho dentro de um idioma específico.
     * @param {string} langCode Código do idioma no dicionário.
     * @param {string} pathLang Caminho até o texto (ex: 'messages/welcome').
     * @returns {string|number|undefined} O texto encontrado ou undefined.
     */
    #resolve(langCode, pathLang) {
        if (typeof pathLang !== 'string') return undefined;

        let result = this.#dict[langCode];
        for (const key of pathLang.split(this.#config.separator)) {
            if (result && typeof result === 'object' && Object.hasOwn(result, key))
                result = result[key];
            else
                return undefined;
        }

        return typeof result === 'string' || typeof result === 'number' ? result : undefined;
    }

    /**
     * Obtém o código da linguagem atualmente selecionada
     * @returns {string} Código da linguagem (ex: 'pt', 'en', 'es')
     */
    getCurrentLanguage() {
        return this.#selectedLanguage;
    }

     /**
     * Obtém o código HTML da linguagem atualmente selecionada
     * @returns {string} Código da linguagem (ex: 'pt-BR', 'en-US')
     */
    getCurrentLanguageHTML() {
        return this.#dict[this.#selectedLanguage]?.lang ?? '';
    }

    /**
     * Obtém qual linguagem atualmente em uso e retorna a lang de HTML. 
     * @returns {string[]} Array de códigos HTML de idiomas (ex: ['en-US', 'pt-BR'])
     */
    getLanguagesHTML() {
        return Object.keys(this.#dict).map(mp => this.#dict[mp]['lang']);
    }

    /**
     * Obtém a lista de códigos de idiomas disponíveis no dicionário
     * @returns {string[]} Array de códigos de idiomas (ex: ['pt', 'en', 'es'])
     */
    getLanguages() {
        return Object.keys(this.#dict);
    }

    /**
     * @returns {string} Retorna a indentificação do idioma atualmente selecionado
     */
    getSelectedLanguage() {
        return this.#selectedLanguage;
    }
}

// Exportação compatível com <script> clássico, CommonJS e bundlers
if (typeof module !== 'undefined' && module.exports)
    module.exports = LanguageController;
else if (typeof globalThis !== 'undefined')
    globalThis.LanguageController = LanguageController;
