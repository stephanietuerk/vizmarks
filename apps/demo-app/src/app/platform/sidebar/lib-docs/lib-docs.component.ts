import { CommonModule, TitleCasePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  OnInit,
  ViewEncapsulation,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { AdkAssetsService } from 'vizmarks-app-kit';
import {
  HsiUiDirectoryComponent,
  HsiUiDirectoryItem,
  HsiUiDirectorySelection,
} from '../../shell-ui/directory';
import { filter, map, Observable } from 'rxjs';
import { ContentConfigService } from '../../../core/services/content-config.service';
import { RouterStateService } from '../../../core/services/router-state/router-state.service';
import { Library, Section } from '../../../core/services/router-state/state';

type NestedStringObject = {
  [key: string]: string | NestedStringObject;
};

type ContentDocs = {
  title: string;
  items: HsiUiDirectoryItem[];
};

@Component({
  selector: 'app-lib-docs',
  imports: [CommonModule, RouterModule, HsiUiDirectoryComponent],
  providers: [TitleCasePipe],
  templateUrl: './lib-docs.component.html',
  styleUrls: ['./lib-docs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class LibDocsComponent implements OnInit {
  @Input() lib: {
    displayName: string;
    id: Library;
  };
  @Input() expanded = true;
  automatedDocsItems$: Observable<HsiUiDirectoryItem[]>;
  customDocs$: Observable<ContentDocs>;
  Section = Section;
  Library = Library;
  private titleCase = inject(TitleCasePipe);
  public routerState = inject(RouterStateService);
  private assets = inject(AdkAssetsService);
  private configService = inject(ContentConfigService);

  ngOnInit(): void {
    this.initCustomDocumentation();
  }

  initCustomDocumentation(): void {
    this.customDocs$ = this.configService.config$.pipe(
      filter((siteConfig) => siteConfig !== null),
      map((siteConfig) => siteConfig[this.lib.id]),
      filter((libConfig) => !!libConfig.items),
      map((libConfig) => {
        return {
          title: libConfig.title,
          items: this.getDocsDirectoryTree(libConfig.items, this.lib.id),
        };
      })
    );
  }

  getDocsDirectoryTree(
    yaml: NestedStringObject,
    valuePrefix: string, //use value prefix to distinguish between overview for lib 1 and for lib 2
    level: number = 0
  ): HsiUiDirectoryItem[] {
    let itemsArray;
    if (Array.isArray(yaml)) {
      itemsArray = yaml.map((item) => this.createFlatItem(item, valuePrefix));
    } else {
      itemsArray = Object.entries(yaml).map(([key, value]) => {
        if (typeof value === 'string') {
          return this.createFlatItem(key, valuePrefix);
        } else {
          return {
            name: this.createDisplayName(key),
            value: valuePrefix ? `${valuePrefix}-${key}` : key,
            children: this.getDocsDirectoryTree(value, valuePrefix, level + 1),
          };
        }
      });
    }

    return itemsArray as HsiUiDirectoryItem[];
  }

  createFlatItem(key: string, valuePrefix: string): HsiUiDirectoryItem {
    return {
      name: this.createDisplayName(key),
      value: valuePrefix ? `${valuePrefix}-${key}` : key,
    };
  }

  createDisplayName(str: string): string {
    return this.titleCase.transform(str.replace(/-/g, ' '));
  }

  selectLibOverview(): void {
    this.routerState.update({
      lib: this.lib.id,
      section: Section.Overview,
      contentPath: '',
    });
  }

  selectCustomDocsItem(item: HsiUiDirectorySelection): void {
    this.routerState.update({
      lib: this.lib.id,
      section: Section.Content,
      contentPath: item.activePath.replace(
        new RegExp(`${this.lib.id}-`, 'g'),
        ''
      ),
    });
  }

  selectAutomatedDocsItem(item: HsiUiDirectorySelection): void {
    this.routerState.update({
      lib: this.lib.id,
      section: Section.Documentation,
      contentPath: item.activePath,
    });
  }

  toggleLibrary(): void {
    this.expanded = !this.expanded;
  }
}
