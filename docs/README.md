# Vizmarks

This library was generated with [Angular CLI](https://github.com/angular/angular-cli) version
14.0.0.

## Code scaffolding

Run `ng generate component component-name --project viz` to generate a new component. You can also
use `ng generate directive|pipe|service|class|guard|interface|enum|module --project viz`.

> Note: Don't forget to add `--project viz` or else it will be added to the default project in your
> `angular.json` file.

## Build

Run `npm run build:viz` to build the library. The build artifacts will be stored in the `dist/viz`
directory.

## Publishing

## Using the library

1.  run `npm install vizmarks`.

## Extending a component

To add to a component of the library, extend its class and declare a selector of your own. Inputs,
outputs and host bindings are inherited, but providers are not, so the new component must provide
the `VIC_PRIMARY_MARKS` token again.

```ts
import { Component } from '@angular/core';
import { LinesComponent, VIC_PRIMARY_MARKS } from 'vizmarks';

@Component({
  selector: '[app-my-project-lines]',
  template: '',
  providers: [{ provide: VIC_PRIMARY_MARKS, useExisting: MyProjectLinesComponent }],
})
export class MyProjectLinesComponent<Datum> extends LinesComponent<Datum> {
  hoveredWidth = 4;
}
```

An extended component reports interactions in the same way as the component it extends, so tooltips
and actions work with it without further configuration. An action that uses a property of the
extended component should name that component in its type.

```ts
import { InteractionAction, LinesInteraction } from 'vizmarks';

export class WidenLine<Datum> implements InteractionAction<
  LinesInteraction<Datum>,
  MyProjectLinesComponent<Datum>
> {
  apply(point: LinesInteraction<Datum>, lines: MyProjectLinesComponent<Datum>): void {
    lines.lineGroups
      .filter(([category]) => category === point.values.color)
      .style('stroke-width', lines.hoveredWidth);
  }

  remove(lines: MyProjectLinesComponent<Datum>): void {
    lines.lineGroups.style('stroke-width', null);
  }
}
```

Pass the action to the component's `actions` input.

```html
<svg:g app-my-project-lines [config]="linesConfig" [actions]="actions" />
```

## Running unit tests

Run `ng test viz` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the
[Angular CLI Overview and Command Reference](https://angular.io/cli) page.
