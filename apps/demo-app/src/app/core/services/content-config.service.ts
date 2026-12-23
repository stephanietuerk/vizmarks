import { Injectable, inject } from '@angular/core';
import { AdkAssetResponse, AdkAssetsService } from 'vizmarks-app-kit';
import { BehaviorSubject, map } from 'rxjs';
import { Library } from './router-state/state';

export type SidebarConfig = Record<Library, DocsConfig>;

export interface LibConfig {
  title: string;
  overview: string;
  content: ContentConfig;
}

export interface ContentConfig {
  title: string;
  items: Record<string, string>;
}

export interface DocsConfig {
  title: string;
  items: FilesConfig;
}

export interface FilesConfig {
  [key: string]: FilesItem;
}

export type FilesItem = string | FilesConfig;

@Injectable({
  providedIn: 'root',
})
export class ContentConfigService {
  config = new BehaviorSubject<SidebarConfig | null>(null);
  config$ = this.config.asObservable();
  private assets = inject(AdkAssetsService);

  initConfig(): void {
    this.assets
      .getAsset('content.yaml', AdkAssetResponse.Text)
      .pipe(map((raw) => this.assets.parseYaml(raw as string) as SidebarConfig))
      .subscribe((config) => {
        this.config.next(config);
      });
  }
}
