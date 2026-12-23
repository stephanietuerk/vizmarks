import { Element, Root } from 'hast';
import { Root as MarkdownRoot } from 'mdast';
import { unified } from 'unified';
import { AdkShikiHighlighterOptions } from './markdown-parser';
import { AdkShikiHighlighter, ShikiTheme } from './shiki-highlighter';

describe('AdkShikiHighlighter', () => {
  let service: AdkShikiHighlighter;
  let options: AdkShikiHighlighterOptions;

  beforeAll(async () => {
    service = new AdkShikiHighlighter();
    await service.initialize([ShikiTheme.GitHubLight], ['ts']);
    options = { highlighter: await service.getHighlighter() };
  });

  describe('remarkHighlight', () => {
    function getTree(lang: string | null): MarkdownRoot {
      return {
        type: 'root',
        children: [{ type: 'code', lang, value: 'const a = 1;' }],
      };
    }

    it('should replace a code block with highlighted html if no theme is given', () => {
      const tree = getTree('ts');
      service.remarkHighlight(options)(tree);
      expect(tree.children[0]).toEqual(
        jasmine.objectContaining({
          type: 'html',
          value: jasmine.stringContaining('class="shiki github-light"'),
        })
      );
    });

    it('should render a code block with an unknown language or none as plain text', () => {
      for (const lang of ['unknown', null]) {
        const tree = getTree(lang);
        service.remarkHighlight(options)(tree);
        expect(tree.children[0]).toEqual(
          jasmine.objectContaining({
            type: 'html',
            value: jasmine.stringContaining('<span>const a = 1;</span>'),
          })
        );
      }
    });

    it('should leave a code block with an unknown language if ignoreUnknownLanguage is false', () => {
      const tree = getTree('unknown');
      service.remarkHighlight({ ...options, ignoreUnknownLanguage: false })(
        tree
      );
      expect(tree).toEqual(getTree('unknown'));
    });

    it('should throw if no highlighter is given', () => {
      expect(() => service.remarkHighlight({})).toThrowError(/highlighter/);
    });
  });

  describe('rehypeHighlight', () => {
    function getTree(properties: Element['properties']): Root {
      const code: Element = {
        type: 'element',
        tagName: 'code',
        properties,
        children: [{ type: 'text', value: 'const a = 1;' }],
      };
      return {
        type: 'root',
        children: [
          { type: 'element', tagName: 'pre', properties: {}, children: [code] },
        ],
      };
    }

    it('should highlight a code element that names its language', () => {
      const tree = getTree({ className: ['language-ts'] });
      service.rehypeHighlight(options)(tree);
      expect(JSON.stringify(tree)).toContain(
        '"class":["shiki","shiki-ts","language-ts"]'
      );
    });

    it('should highlight when passed to unified as a plugin', async () => {
      const tree = getTree({ className: ['language-ts'] });
      await unified().use(service.rehypeHighlight, options).run(tree);
      expect(JSON.stringify(tree)).toContain('"shiki-ts"');
    });

    it('should leave a code element that does not name its language', () => {
      const tree = getTree({});
      service.rehypeHighlight(options)(tree);
      expect(tree).toEqual(getTree({}));
    });
  });
});
