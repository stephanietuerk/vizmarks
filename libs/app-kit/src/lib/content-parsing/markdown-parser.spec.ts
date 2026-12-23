import { TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import {
  AdkMarkdownParser,
  AdkMarkdownParsingOptions,
} from './markdown-parser';
import { AdkShikiHighlighter, ShikiTheme } from './shiki-highlighter';

describe('AdkMarkdownParser', () => {
  let parser: AdkMarkdownParser;
  let highlighter: AdkShikiHighlighter;

  beforeAll(async () => {
    highlighter = new AdkShikiHighlighter();
    await highlighter.initialize([ShikiTheme.GitHubLight], ['ts']);
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AdkMarkdownParser,
        { provide: AdkShikiHighlighter, useValue: highlighter },
        {
          provide: DomSanitizer,
          useValue: { bypassSecurityTrustHtml: (html: string) => html },
        },
      ],
    });
    parser = TestBed.inject(AdkMarkdownParser);
  });

  async function getHtml(
    markdown: string,
    options?: AdkMarkdownParsingOptions
  ): Promise<string> {
    const [section] = await firstValueFrom(parser.parse(markdown, options));
    return String(section.html);
  }

  it('should highlight code if the theme option is undefined', async () => {
    const html = await getHtml('```ts\nconst a = 1;\n```', {
      highlighter: { theme: undefined },
    });
    expect(html).toContain('class="shiki github-light"');
  });

  it('should use a highlighter that the user provides', async () => {
    const html = await getHtml('```ts\nconst a = 1;\n```', {
      highlighter: { highlighter: await highlighter.getHighlighter() },
    });
    expect(html).toContain('class="shiki github-light"');
  });

  it('should apply GitHub flavored markdown and heading ids by default', async () => {
    const html = await getHtml('# A title\n\n~~gone~~');
    expect(html).toContain('id="a-title"');
    expect(html).toContain('<del>gone</del>');
  });

  it('should leave out plugins whose options are false', async () => {
    const html = await getHtml('# A title\n\n~~gone~~', {
      gfm: false,
      headingIds: false,
    });
    expect(html).not.toContain('id="a-title"');
    expect(html).not.toContain('<del>');
  });
});
