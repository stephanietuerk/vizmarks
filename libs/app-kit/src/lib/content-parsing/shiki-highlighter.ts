import { Injectable } from '@angular/core';
import { Element, Root } from 'hast';
import { fromParse5 } from 'hast-util-from-parse5';
import { Html, Root as MarkdownRoot } from 'mdast';
import { parse } from 'parse5';
import { createHighlighter } from 'shiki/index.mjs';
import { BundledLanguage } from 'shiki/langs';
import { BundledTheme } from 'shiki/themes';
import { HighlighterGeneric } from 'shiki/types.mjs';
import { visit } from 'unist-util-visit';
import { AdkShikiHighlighterOptions } from './markdown-parser';

export const defaultHighlighterLangs = [
  'json',
  'ts',
  'js',
  'html',
  'css',
  'scss',
  'yaml',
  'angular-html',
  'angular-ts',
  'mermaid',
  'bash',
];

export enum ShikiTheme {
  Andromeeda = 'andromeeda',
  AuroraX = 'aurora-x',
  AyuDark = 'ayu-dark',
  CatppuccinFrappe = 'catppuccin-frappe',
  CatppuccinLatte = 'catppuccin-latte',
  CatppuccinMacchiato = 'catppuccin-macchiato',
  CatppuccinMocha = 'catppuccin-mocha',
  DarkPlus = 'dark-plus',
  DraculaTheme = 'dracula',
  DraculaThemeSoft = 'dracula-soft',
  EverforestDark = 'everforest-dark',
  EverforestLight = 'everforest-light',
  GitHubDark = 'github-dark',
  GitHubDarkDefault = 'github-dark-default',
  GitHubDarkDimmed = 'github-dark-dimmed',
  GitHubDarkHighContrast = 'github-dark-high-contrast',
  GitHubLight = 'github-light',
  GitHubLightDefault = 'github-light-default',
  GitHubLightHighContrast = 'github-light-high-contrast',
  Houston = 'houston',
  LaserWave = 'laserwave',
  LightPlus = 'light-plus',
  MaterialTheme = 'material-theme',
  MaterialThemeDarker = 'material-theme-darker',
  MaterialThemeLighter = 'material-theme-lighter',
  MaterialThemeOcean = 'material-theme-ocean',
  MaterialThemePalenight = 'material-theme-palenight',
  MinDark = 'min-dark',
  MinLight = 'min-light',
  Monokai = 'monokai',
  NightOwl = 'night-owl',
  Nord = 'nord',
  OneDarkPro = 'one-dark-pro',
  OneLight = 'one-light',
  Plastic = 'plastic',
  Poimandres = 'poimandres',
  Red = 'red',
  RosePine = 'rose-pine',
  RosePineDawn = 'rose-pine-dawn',
  RosePineMoon = 'rose-pine-moon',
  SlackDark = 'slack-dark',
  SlackOchin = 'slack-ochin',
  SnazzyLight = 'snazzy-light',
  SolarizedDark = 'solarized-dark',
  SolarizedLight = 'solarized-light',
  Synthwave84 = 'synthwave-84',
  TokyoNight = 'tokyo-night',
  Vesper = 'vesper',
  VitesseBlack = 'vitesse-black',
  VitesseDark = 'vitesse-dark',
  VitesseLight = 'vitesse-light',
}

/** The theme used if the options do not name one. */
export const DEFAULT_SHIKI_THEME = ShikiTheme.GitHubLight;

/** Shiki's name for code that it does not highlight. */
const PLAIN_TEXT = 'text';

const MISSING_HIGHLIGHTER = `Please provide a \`shiki\` highlighter instance via \`options\`.`;

@Injectable({
  providedIn: 'root',
})
export class AdkShikiHighlighter {
  private highlighterPromise: Promise<
    HighlighterGeneric<BundledLanguage, BundledTheme>
  > | null = null;

  /**
   * Initialize the highlighter. This should only be called one in an application.
   *
   * @param themes an array of any Shiki themes you may want to use anywhere in the app. You can control which theme for your particular parsing by passing the theme name to the actual parsing function.
   *
   * @returns void
   */
  async initialize(
    themes: ShikiTheme[],
    langs: string[] = defaultHighlighterLangs
  ): Promise<void> {
    if (!this.highlighterPromise) {
      this.highlighterPromise = createHighlighter({
        langs,
        themes: themes.length ? themes : [DEFAULT_SHIKI_THEME],
      });
    }
    await this.highlighterPromise;
  }

  async getHighlighter(): Promise<
    HighlighterGeneric<BundledLanguage, BundledTheme>
  > {
    if (!this.highlighterPromise) {
      throw new Error(
        'Highlighter is not initialized. Please call initialize() once in your application first.'
      );
    }
    return this.highlighterPromise;
  }

  remarkHighlight(
    options: AdkShikiHighlighterOptions
  ): (tree: MarkdownRoot) => void {
    const { highlighter, theme = DEFAULT_SHIKI_THEME } = options;
    if (!highlighter) {
      throw new Error(MISSING_HIGHLIGHTER);
    }
    const loadedLanguages = highlighter.getLoadedLanguages();
    const ignoreUnknownLanguage = options.ignoreUnknownLanguage ?? true;

    return (tree) => {
      visit(tree, 'code', (node, index, parent) => {
        if (index === undefined || !parent) {
          return;
        }

        const lang =
          node.lang && loadedLanguages.includes(node.lang)
            ? node.lang
            : undefined;
        if (!lang && !ignoreUnknownLanguage) {
          return;
        }

        const html: Html = {
          type: 'html',
          value: highlighter.codeToHtml(node.value, {
            lang: lang ?? PLAIN_TEXT,
            theme,
          }),
          position: node.position,
        };
        parent.children[index] = html;
      });
    };
  }

  rehypeHighlight(options: AdkShikiHighlighterOptions): (tree: Root) => void {
    const { highlighter, theme = DEFAULT_SHIKI_THEME } = options;
    if (!highlighter) {
      throw new Error(MISSING_HIGHLIGHTER);
    }

    return (tree) => {
      visit(tree, 'element', (node, _index, parent) => {
        if (
          parent?.type !== 'element' ||
          parent.tagName !== 'pre' ||
          node.tagName !== 'code'
        ) {
          return;
        }

        const langClass = getClassNames(node)[0];
        const code = node.children[0];
        if (!langClass || code?.type !== 'text' || !code.value) {
          return;
        }

        const lang = langClass.replace('language-', '');
        if (highlighter.getLoadedLanguages().includes(lang)) {
          const highlighted = highlighter.codeToHtml(code.value, {
            lang,
            theme,
          });
          const parsed = parse(highlighted);
          const hastTree = fromParse5(parsed);

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const content = (hastTree as any).children[0].children[1].children[0]
            .children[0];

          content.properties.class = ['shiki', 'shiki-' + lang, langClass];

          node.properties = content.properties;
          node.children = content.children;
        }
      });
    };
  }

  /** Returns the language of a code element, or null if the element does not name one. */
  getLanguage(node: Element): string | null {
    const dataLanguage = node.properties['dataLanguage'];
    if (typeof dataLanguage === 'string') {
      return dataLanguage;
    }

    const languageClass = getClassNames(node).find((className) =>
      className.startsWith('language-')
    );
    return languageClass
      ? languageClass.slice('language-'.length).toLowerCase()
      : null;
  }
}

function getClassNames(node: Element): string[] {
  const className = node.properties['className'];
  return Array.isArray(className) ? className.map(String) : [];
}
