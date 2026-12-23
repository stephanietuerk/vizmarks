import { Injectable } from '@angular/core';

export interface AdkNestedObject {
  [key: string]: string | AdkNestedObject;
}

export interface AdkDocumentationNavigationSiblings {
  previous: string | undefined;
  next: string | undefined;
}

@Injectable()
export class AdkDocumentationConfigParser {
  basePath: string;

  /**
   * This method takes a path from the application and a configuration object, and returns a path to a file that will be fetched.
   *
   * This assumes that the pathFromApp matches a path through the keys of the Nested Object.
   *
   * If the path is 'viz/content/items/bars', the config object might look like this:
   * viz: {
   *   content: {
   *     items: {
   *       bars: 'bars.md'
   *     }
   *   }
   * }
   *
   * @param pathFromApp a string representing the path from the application, for example 'viz/content/items/bars'
   * @param config a nested object representing the configuration
   * @returns a string representing the file path
   * @throws if the path does not lead to a file name in the configuration
   */
  getPathToFile(
    pathFromApp: string,
    config: AdkNestedObject,
    basePath: string
  ): string {
    const pathParts = pathFromApp.split('/');
    const fileName = this.getFileNameFromPath(pathParts, config);
    const pathToFile = basePath ? `${basePath}/${fileName}` : fileName;
    return pathToFile;
  }

  /**
   *
   * @param pathParts a string array of path parts, for example ['viz', 'content', 'items', 'bars]
   * @param config a nested object representing the configuration
   * @returns a string representing the file name
   */
  private getFileNameFromPath(
    pathParts: string[],
    config: AdkNestedObject
  ): string {
    const fileName = pathParts.reduce<string | AdkNestedObject | undefined>(
      (level, part) => (typeof level === 'object' ? level[part] : undefined),
      config
    );
    if (typeof fileName !== 'string') {
      throw new Error(
        `Documentation config: no file found for the path "${pathParts.join('/')}".`
      );
    }
    return fileName;
  }

  findPreviousAndNextByPath(
    obj: AdkNestedObject,
    targetPath: string
  ): AdkDocumentationNavigationSiblings {
    const flatPaths = this.flattenObjectWithPath(obj);
    const index = flatPaths.indexOf(targetPath);

    if (index === -1) {
      return { previous: undefined, next: undefined };
    }

    return {
      previous: index > 0 ? flatPaths[index - 1] : undefined,
      next: index < flatPaths.length - 1 ? flatPaths[index + 1] : undefined,
    };
  }

  flattenObjectWithPath(obj: AdkNestedObject, prefix: string = ''): string[] {
    let result: string[] = [];
    for (const [key, value] of Object.entries(obj)) {
      const newPath = prefix ? `${prefix}/${key}` : key;
      if (typeof value === 'object' && value !== null) {
        result = result.concat(this.flattenObjectWithPath(value, newPath));
      } else {
        result.push(newPath);
      }
    }
    return result;
  }
}
