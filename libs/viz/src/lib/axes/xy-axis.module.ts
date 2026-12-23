import { NgModule } from '@angular/core';
import { XDateAxisComponent } from './x-date/x-date-axis.component';
import { XOrdinalAxisComponent } from './x-ordinal/x-ordinal-axis.component';
import { XQuantitativeAxisComponent } from './x-quantitative/x-quantitative-axis.component';
import { YDateAxisComponent } from './y-date/y-date-axis.component';
import { YOrdinalAxisComponent } from './y-ordinal/y-ordinal-axis.component';
import { YQuantitativeAxisComponent } from './y-quantitative-axis/y-quantitative-axis.component';
@NgModule({
  imports: [
    YQuantitativeAxisComponent,
    YOrdinalAxisComponent,
    YDateAxisComponent,
    XQuantitativeAxisComponent,
    XOrdinalAxisComponent,
    XDateAxisComponent,
  ],
  exports: [
    YQuantitativeAxisComponent,
    YOrdinalAxisComponent,
    YDateAxisComponent,
    XQuantitativeAxisComponent,
    XOrdinalAxisComponent,
    XDateAxisComponent,
  ],
})
export class VicXyAxisModule {}
