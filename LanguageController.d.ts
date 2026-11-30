declare class LanguageController {
    static readonly VERSION: string;

    constructor(dictionary: LanguageController.LanguageDictionary);

    init(): Promise<boolean>;
    setLanguage(langCode: string): Promise<boolean>;
    addLanguage(langCode: string, source: LanguageController.LanguageEntry | string): void;
    detectLanguage(preferred?: readonly string[]): string | null;

    translate(container?: ParentNode): void;
    getTextLanguage(pathLang: string, params?: LanguageController.InterpolationParams): string;
    t(pathLang: string, params?: LanguageController.InterpolationParams): string;

    onChange(callback: (detail: LanguageController.LanguageChangeDetail) => void): () => void;
    destroy(): void;

    formatNumber(value: number, options?: Intl.NumberFormatOptions): string;
    formatCurrency(value: number, currency: string, options?: Intl.NumberFormatOptions): string;
    formatDate(date: Date | number | string, options?: Intl.DateTimeFormatOptions): string;

    isValidLanguage(lang: unknown): boolean;
    getCurrentLanguage(): string;
    getSelectedLanguage(): string;
    getCurrentLanguageHTML(): string;
    getLanguages(): string[];
    getLanguagesHTML(): (string | null)[];
}

declare namespace LanguageController {
    /** Plural forms supported by Intl.PluralRules. */
    export interface PluralForms {
        zero?: string;
        one?: string;
        two?: string;
        few?: string;
        many?: string;
        other: string;
    }

    /** A dictionary language. 'lang' is required (e.g. 'en-US'). */
    export interface LanguageEntry {
        lang: string;
        [key: string]: string | number | PluralForms | LanguageEntry | object;
    }

    export interface LanguageControllerConfig {
        /** Name of the data-* attribute. Default: 'lang' (data-lang). */
        dataset?: string;
        /** Path separator. Default: '/'. */
        separator?: string;
        /** Text shown when a translation is missing. */
        errorPlaceholder?: string;
        /** Language checked when a key is missing. */
        fallbackLanguage?: string;
        /** Initial language used by init(). */
        defaultLanguage?: string;
        /** init() tries the browser language. */
        detectLanguage?: boolean;
        /** true saves to localStorage under 'languageController'; a string sets the key. */
        persist?: boolean | string;
        /** Automatically translates elements added to the DOM later. */
        observe?: boolean;
    }

    export interface LanguageDictionary {
        config?: LanguageControllerConfig;
        /** Translation object or URL of a JSON file. */
        languages: Record<string, LanguageEntry | string>;
    }

    export interface LanguageChangeDetail {
        language: string;
        previous: string;
        locale: string;
    }

    export type InterpolationParams = Record<string, unknown> | unknown[];
}

export = LanguageController;
