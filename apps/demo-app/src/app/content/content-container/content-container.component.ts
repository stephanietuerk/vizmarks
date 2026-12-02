import { CommonModule, DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  DestroyRef,
  ElementRef,
  inject,
  NgZone,
  TemplateRef,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  AdkActiveHeadingTracker,
  AdkDocumentIndexComponent,
  AdkHtmlHeader,
} from 'vizmarks-app-kit';
import { ContentFilesService } from '../../core/services/content-files.service';
import { ContentSection } from '../../core/services/content-parser.service';

@Component({
  selector: 'app-content-container',
  imports: [CommonModule, AdkDocumentIndexComponent],
  templateUrl: './content-container.component.html',
  styleUrl: './content-container.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class ContentContainerComponent implements AfterViewInit {
  @ViewChild('file') file: ElementRef<HTMLDivElement>;
  @ContentChild('customAngular', { static: false })
  customAngularTemplateRef: TemplateRef<unknown>;
  ContentSection = ContentSection;
  public contentService = inject(ContentFilesService);
  private activeHeading = inject(AdkActiveHeadingTracker);
  private zone = inject(NgZone);
  private destroyRef = inject(DestroyRef);
  private document = inject(DOCUMENT);

  ngAfterViewInit(): void {
    this.activeHeading.initScrollListener(
      this.file.nativeElement,
      this.destroyRef
    );
  }

  scrollToHeading(update: {
    heading: AdkHtmlHeader;
    event: KeyboardEvent | PointerEvent | MouseEvent | Event;
  }): void {
    const targetHeading = this.file.nativeElement.querySelector(
      `#${update.heading.id}`
    ) as HTMLHeadingElement;
    targetHeading.focus();
    this.scrollToItemById(
      targetHeading,
      (update.event as KeyboardEvent).key === 'Enter'
    );
  }

  scrollToItemById(
    item: HTMLHeadingElement,
    needsChangeDetection = false
  ): void {
    this.activeHeading.setActiveHeading(item as HTMLHeadingElement);
    const currentOffset = item.offsetTop;
    if (needsChangeDetection) {
      this.zone.run(() => {
        this.scrollToItem(currentOffset);
      });
    } else {
      this.scrollToItem(currentOffset);
    }
  }

  scrollToItem(top: number): void {
    this.document.getElementsByTagName('HTML')[0].scrollTo({
      top,
      behavior: 'smooth',
    });
  }
}
