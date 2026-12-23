import { safeAssign } from 'vizmarks-app-kit';
import { VicImage } from './image-download-enums';
import { ImageDownloadOptions } from './image-download-options';

const DEFAULT = {
  backgroundColor: '#fff',
  quality: 1,
};

export class VicJpegImageConfig implements ImageDownloadOptions {
  backgroundColor: string;
  containerNode: HTMLElement;
  fileName: string;
  filter: (domNode: Element) => boolean;
  imageType: string;
  quality: number;

  constructor(options: Partial<ImageDownloadOptions> = {}) {
    safeAssign(this, DEFAULT);
    safeAssign(this, options);
    this.imageType = VicImage.jpeg;
  }
}

export class VicPngImageConfig implements ImageDownloadOptions {
  backgroundColor: string;
  containerNode: HTMLElement;
  fileName: string;
  filter: (domNode: Element) => boolean;
  imageType: string;
  quality: number;

  constructor(options: Partial<ImageDownloadOptions> = {}) {
    safeAssign(this, DEFAULT);
    safeAssign(this, options);
    this.imageType = VicImage.png;
  }
}

export class VicSvgImageConfig implements ImageDownloadOptions {
  backgroundColor: string;
  containerNode: HTMLElement;
  fileName: string;
  filter: (domNode: Element) => boolean;
  imageType: string;
  quality: number;

  constructor(options: Partial<ImageDownloadOptions> = {}) {
    safeAssign(this, DEFAULT);
    safeAssign(this, options);
    this.imageType = VicImage.svg;
  }
}
