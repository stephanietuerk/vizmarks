import {
  AdkDocumentationConfigParser,
  AdkNestedObject,
} from './documentation-config-parser';

describe('AdkDocumentationConfigParser', () => {
  const config: AdkNestedObject = {
    viz: { items: { bars: 'bars.md' } },
  };
  const parser = new AdkDocumentationConfigParser();

  it('should return the path to the file that the config names', () => {
    expect(parser.getPathToFile('viz/items/bars', config, 'content')).toBe(
      'content/bars.md'
    );
  });

  it('should throw if the path does not lead to a file name', () => {
    for (const path of ['viz/items/dots', 'viz/other/bars', 'viz/items']) {
      expect(() => parser.getPathToFile(path, config, 'content')).toThrowError(
        `Documentation config: no file found for the path "${path}".`
      );
    }
  });
});
