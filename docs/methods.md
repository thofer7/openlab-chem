# Scientific methods and assumptions

## Solution preparation

Dilution uses C1 V1 = C2 V2 with compatible concentration units, where V1 = C2 V2 / C1. Volume is normalized to mL. A mass concentration is normalized to mg/L; in molar units, 1 mM × molecular weight (g/mol) yields mg/L. For cross-family conversion the user must supply the relevant molecular weight. The nominal solvent volume V2 − V1 assumes additive volumes; volumetric preparation should be made to final volume, not by relying on additive volumes.

For solid preparation, mass (mg) = concentration (mg/L) × volume (L) / (purity percent/100). Concentration and molar mass must refer to the weighed species. Hydration, elemental mass fractions, stoichiometry, chemical reactions and safety procedures are outside the calculator.

## Calibration

Ordinary unweighted least squares: A = m C + b; m = Σ[(Ci − mean(C))(Ai − mean(A))] / Σ[(Ci − mean(C))²]; b = mean(A) − m mean(C). The inverse estimate is C = (A − b)/m, multiplied by the user-supplied dilution factor to estimate original concentration. The range is checked on the measured (diluted) sample concentration. No uncertainty, detection/quantification limits, lack-of-fit test, or weighting is implemented.

## Adsorption

qe = (C0 − Ce) V / m, using concentrations in mg/L, solution volume in L, and dry adsorbent mass in g. Removal (%) = 100 (C0 − Ce) / C0. Valid when volume is constant and disappearance is attributable solely to adsorption.

Langmuir: qe = qmax KL Ce / (1 + KL Ce).
Freundlich: qe = KF Ce^(1/n).

## Kinetics

PFO: qt = qe [1 − exp(−k1 t)].
PSO: qt = k2 qe² t / (1 + k2 qe t).

Time is in minutes; qt and qe in mg/g. k1 is min⁻¹; k2 is g/(mg·min). Kinetic models assume q(0) = 0.

## Numerical fitting

Equilibrium and kinetic fits minimize unweighted SSE in the original response units (mg/g). The functional form is amplitude × basis(x, shape). At each candidate shape, the least-squares nonnegative amplitude has a closed form. A bounded 181-point grid, then 60 iterations of local ternary refinement, are used. Positive Langmuir and kinetic shape parameters are searched log-uniformly from 10⁻⁶/max(positive X) to 10⁶/min(positive X). The Freundlich exponent 1/n is searched uniformly from 0.01 to 3. For PSO, shape = k2 qe. At least three distinct positive X values, with nonnegative X and y and at least one positive y, are required. Boundary solutions are flagged. A global optimum is not guaranteed; strongly correlated parameters, narrow X ranges or insufficient saturation can yield poorly identifiable solutions.

SSE = Σ(yi − fitted_i)²; RMSE = √(SSE/N); R² = 1 − SSE / Σ(yi − mean(y))² (undefined for constant responses). R² is descriptive; for nonlinear regression it is not proof of model validity. The comparison badge highlights lower RMSE only; it does not establish physical mechanism.

## Data and limitations

Examples are synthetic. Unit choices are explicit in the user interface. Results use rounded display values but exports include computed numeric precision. Extreme magnitudes, uncertainty analysis, outliers and independent validation are not covered by this initial prototype. Verify physical plausibility and all assumptions before scientific or engineering use.
