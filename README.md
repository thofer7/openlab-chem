# OpenLab Chem

**[Launch live demo / Abrir aplicación](https://thofer7.github.io/openlab-chem/)** · [Community guide / Guía](docs/COMMUNITY.md) · [Discussions](https://github.com/thofer7/openlab-chem/discussions) · [Feedback / Sugerencias](https://github.com/thofer7/openlab-chem/issues/new/choose)

**An offline, bilingual, open-source laboratory toolkit for chemical engineering.**

OpenLab Chem is an early-stage educational and research-support project for students and experimental researchers who need transparent calculations without programming or commercial analysis software.

> Prototype v0.1.0. This project is independent, not endorsed by any university, and has not yet undergone independent scientific validation. All bundled data are synthetic.

## Try it

Open [index.html](index.html) in a modern web browser. No installation, account, API key or internet connection is required. It works locally and processes data in the browser; no experimental values are transmitted to a server. Select ES / EN to change language.

## Features

- **Solutions:** stock dilution and preparation from solids, mass/molar concentration units, final volume and purity correction.
- **Calibration:** ordinary least-squares linear regression, slope, intercept, R², RMSE, sample concentration, dilution correction and calibration range warnings.
- **Equilibrium adsorption:** capacity and removal mass balance; nonlinear Langmuir and Freundlich model fitting.
- **Kinetics:** nonlinear pseudo-first-order and pseudo-second-order adsorption fits.
- **Data:** paste two columns from a spreadsheet, import two-column CSV/TSV, inspect graphs and download calculated values, fits and residuals as CSV.

See [scientific methods and assumptions](docs/methods.md) and [Spanish documentation](docs/README.es.md). Example datasets in [examples/](examples/) are synthetic.

## Development

The project uses plain JavaScript, CSS and HTML and has no third-party runtime dependencies. The generated, self-contained `index.html` is derived from the readable files in `src/`.

```sh
npm test        # Node.js 20+; no npm install required
npm run build   # rebuild the standalone HTML after editing sources
```

Tests exercise unit conversions, regression, extrapolation, adsorption balance, nonlinear model parameter recovery and invalid input. Automated tests are not a replacement for validation with real independent experimental datasets.

## Roadmap

- Independent validation using public, licensed datasets and analytical reference cases.
- Confidence intervals, replicate statistics and uncertainty propagation.
- Additional adsorption and kinetic models; residual plots.
- Accessibility review and improved mobile visualization.
- Community contributions and Spanish-language educational examples.

## Contributing

Students and researchers can contribute domain expertise, reference calculations, translations, usability reports and reproducible examples without being expert programmers. See [CONTRIBUTING](CONTRIBUTING.md). Do not upload unpublished, sensitive, proprietary or personally identifiable lab data without permission.

## License

MIT. See [LICENSE](LICENSE).
