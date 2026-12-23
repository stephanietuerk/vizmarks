import { NgModule } from '@angular/core';
import { XDateAxisComponent } from './x-date/x-date-axis.component';
import { XCategoricalAxisComponent } from './x-categorical/x-categorical-axis.component';
import { XQuantitativeAxisComponent } from './x-quantitative/x-quantitative-axis.component';
import { YDateAxisComponent } from './y-date/y-date-axis.component';
import { YCategoricalAxisComponent } from './y-categorical/y-categorical-axis.component';
import { YQuantitativeAxisComponent } from './y-quantitative-axis/y-quantitative-axis.component';
@NgModule({
  imports: [
    YQuantitativeAxisComponent,
    YCategoricalAxisComponent,
    YDateAxisComponent,
    XQuantitativeAxisComponent,
    XCategoricalAxisComponent,
    XDateAxisComponent,
  ],
  exports: [
    YQuantitativeAxisComponent,
    YCategoricalAxisComponent,
    YDateAxisComponent,
    XQuantitativeAxisComponent,
    XCategoricalAxisComponent,
    XDateAxisComponent,
  ],
})
export class VicXyAxisModule {}
