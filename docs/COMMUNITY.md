# OpenLab Chem — Community / Comunidad

OpenLab Chem is an early-stage educational open-source laboratory toolkit. We welcome real feedback from students, teachers and researchers. No programming experience is necessary. / Recibimos aportes reales de estudiantes, docentes e investigadores, incluso sin experiencia de programación.

## Get started / Cómo participar

1. Test a module with a synthetic example from `examples/`.
2. Compare the output with your hand calculation or spreadsheet.
3. Open an [issue](https://github.com/thofer7/openlab-chem/issues) for a reproducible problem or use the feedback form.
4. Ask questions or suggest new methods in [Discussions](https://github.com/thofer7/openlab-chem/discussions).
5. If you want to improve the code or documentation, see [CONTRIBUTING](../CONTRIBUTING.md).

Do not share unpublished research, personal information or proprietary data without authorization. All example results below are synthetic; they are not user reports or evidence of adoption.

## Reproducible laboratory examples / Ejemplos reproducibles

### 1. Dilution / Dilución

Prepare 100 mL at 50 mg/L from a stock of 1000 mg/L. Expected aliquot: 5 mL; bring to 100 mL final volume.

### 2. Colorimetric calibration / Calibración colorimétrica

Use a synthetic calibration with pairs (concentration mg/L, absorbance): (0, 0.010), (10, 0.210), (20, 0.410), (30, 0.610). Expected slope 0.020, intercept 0.010 and R² = 1. An absorbance of 0.310 gives 15 mg/L within the calibrated range. A dilution factor of 2 gives 30 mg/L in the original sample.

### 3. Adsorption mass balance / Balance de adsorción

For a hypothetical copper adsorption experiment: C0 = 50 mg/L, Ce = 20 mg/L, V = 0.1 L, adsorbent mass = 0.2 g. Expected capacity 15 mg/g and removal 60%, assuming constant volume and no other losses. This does not represent an experimentally measured adsorbent.

### 4. Adsorption kinetics / Cinética

Load the synthetic `examples/kinetics.csv` dataset, compare PFO and PSO parameters and inspect residuals. A smaller RMSE alone does not establish the physical mechanism.

## Contribution ideas / Ideas de contribución

- Independently check the reference calculations and report units.
- Suggest public, appropriately licensed adsorption datasets with provenance.
- Review Spanish and English scientific terminology.
- Test the mobile layout and accessibility.
- Propose an uncertainty or replicate-statistics module with equations and a reference example.

## Project status / Estado del proyecto

The software is a prototype, not a validated scientific instrument. Community participation, contributors, and adoption are measured only from actual activity. No fictional accounts, endorsements, or fabricated metrics are part of this project.
