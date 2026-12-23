import {
  Component,
  DestroyRef,
  ElementRef,
  Input,
  OnInit,
  ViewChild,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MapChartScalesService } from '../charts/map-chart/map-chart-scales.service';
import { Orientation, Side } from '../core/types/layout';
import { BinStrategy } from '../geographies/config/layers/attribute-data-layer/dimensions/attribute-data-bin-enums';
import { ContinuousLegendComponent } from './continuous-legend/continuous-legend.component';
import { DiscontinuousLegendComponent } from './discontinuous-legend/discontinuous-legend.component';

export enum VicLegendType {
  categorical = 'categorical',
  ordinal = 'ordinal',
  quantitative = 'quantitative',
}

@Component({
  selector: 'vic-map-legend',
  templateUrl: './map-legend.component.html',
  styleUrls: ['./map-legend.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ContinuousLegendComponent, DiscontinuousLegendComponent],
})
export class MapLegendComponent implements OnInit {
  @Input() width: number;
  @Input() height: number;
  @Input() valuesSide: keyof typeof Side;
  @Input() outlineColor: string;
  @ViewChild('canvas', { static: true })
  VicValuesBin: typeof BinStrategy;
  canvasRef: ElementRef<HTMLCanvasElement>;
  legendType: keyof typeof VicLegendType;
  orientation: keyof typeof Orientation;
  protected readonly chartScales = inject(MapChartScalesService);
  destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.VicValuesBin = BinStrategy; // for some reason this doesn't get assigned if it's assigned in the class properties above
    this.setOrientation();
    this.setValuesSide();
  }

  setOrientation(): void {
    this.orientation =
      this.width > this.height ? Orientation.horizontal : Orientation.vertical;
  }

  setValuesSide(): void {
    if (this.orientation === Orientation.horizontal) {
      if (this.valuesSide === Side.left || this.valuesSide === Side.right) {
        this.valuesSide = Side.bottom;
        console.warn(
          "valuesSide must be set to 'top' or 'bottom' for a map-legend with a horizontal aspect ratio"
        );
      }
      if (!this.valuesSide) {
        this.valuesSide = Side.bottom;
      }
    } else {
      if (this.valuesSide === Side.top || this.valuesSide === Side.bottom) {
        this.valuesSide = Side.left;
        console.warn(
          "valuesSide must be set to 'left' or 'right' for a map-legend with a vertical aspect ratio"
        );
      }
      if (!this.valuesSide) {
        this.valuesSide = Side.left;
      }
    }
  }
}
