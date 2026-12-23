# Vizmarks

Vizmarks is a library of Angular components, built on top of [D3](https://d3js.org/), for composing
highly custom data visualizations.

Rather than offering a fixed catalog of chart types, Vizmarks provides sub-chart level components —
marks, axes, legends, tooltips — that you compose in an Angular template and configure through
type-safe builders. The library takes care of common data viz plumbing, such as setting scales,
drawing axes, and responsively scaling SVGs, while leaving the system of visual marks used to
represent data fully customizable.

## Packages

This repository is an [Nx](https://nx.dev/) workspace containing:

| Path            | Package            | Description                                                    |
| --------------- | ------------------ | -------------------------------------------------------------- |
| `libs/viz`      | `vizmarks`         | The data visualization library                                 |
| `libs/app-kit`  | `vizmarks-app-kit` | Shared utilities, baseline styles, and documentation rendering |
| `apps/demo-app` | —                  | The documentation site, with user guides and live examples     |

## Getting started

Vizmarks is not yet published to npm under this name. To work with it locally:

```bash
npm ci
npm run start:demo-app
```

The documentation site will be served at `http://localhost:4200/`. Its
[overview page](apps/demo-app/src/assets/viz/content/overview.md) includes a quick start guide for
creating a first chart.

## Development

| Command                           | What it does                                               |
| --------------------------------- | ---------------------------------------------------------- |
| `npm run build:viz`               | Build the library to `dist/viz`                            |
| `npm run test:viz`                | Run unit tests (Karma, Chrome)                             |
| `npm run cypress:component:viz`   | Type-check the Cypress specs, then run the component tests |
| `npx nx run viz:type-check-specs` | Type-check the Cypress specs only                          |
| `npm run lint:viz`                | Lint the library                                           |
| `npm run build:demo-app`          | Build the documentation site                               |

Further developer documentation lives in [`docs/`](docs/):

- [Development environment](docs/dev-environment.md)
- [Coding standards](docs/coding-standards.md)
- [Library architecture](docs/library-architecture/)
- [Documentation site](docs/demo-app.md)
- [Versioning](docs/VERSIONING.md)

## History and attribution

Vizmarks is a fork of
[mathematica-pub/frontend-shared-packages](https://github.com/mathematica-pub/frontend-shared-packages),
where the library was created by Stephanie Tuerk in 2022 and developed at
[Mathematica](https://www.mathematica.org/) with contributions from Claire McShane, Tom Coile, Ellie
Irish, Julia Woelmer, Nissa Mai-Rose, and others. Mathematica open sourced it under the MIT license
and continues to publish it as [`@mathstack/viz`](https://www.npmjs.com/package/@mathstack/viz).

This fork continues development of the visualization library independently. It drops the upstream
`ui` component library and retains the full commit history of the original repository.

## License

[MIT](LICENSE). Copyright (c) 2022 Mathematica; see the license file for details.
