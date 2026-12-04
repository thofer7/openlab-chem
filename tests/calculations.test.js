const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../src/calculations');
const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),`${a} not near ${b}`);
test('dilute 1 g/L to 50 mg/L, 100 mL',()=>{
 const r=C.dilute({stock:1,stockUnit:'g/L',target:50,targetUnit:'mg/L',volume:100});near(r.aliquotML,5);near(r.diluentML,95);near(r.factor,20);
});
test('dilution with microliters and molar concentration',()=>{
 const r=C.dilute({stock:0.1,stockUnit:'M',target:10,targetUnit:'mM',volume:1000,volumeUnit:'uL'});near(r.aliquotML,0.1);near(r.finalML,1);
});
test('convert molar to mass concentration using molecular weight',()=>{
 const r=C.dilute({stock:10,stockUnit:'mM',target:180,targetUnit:'mg/L',volume:100,molarMass:180});near(r.aliquotML,10);
});
test('zero target valid and target above stock rejected',()=>{
 near(C.dilute({stock:1,stockUnit:'g/L',target:0,targetUnit:'mg/L',volume:100}).aliquotML,0);
 assert.throws(()=>C.dilute({stock:50,stockUnit:'mg/L',target:100,targetUnit:'mg/L',volume:100}),/target-above-stock/);
});
test('mass with purity and molarity',()=>{
 near(C.solid({concentration:50,unit:'mg/L',volume:100,purity:95}).massMg,5/0.95);
 near(C.solid({concentration:10,unit:'mM',volume:100,molarMass:180}).massMg,180);
 assert.throws(()=>C.solid({concentration:10,unit:'M',volume:100,molarMass:''}),/missing:molar mass/);
});
test('linear regression and inverse with dilution',()=>{
 const model=C.linearRegression([[0,0.1],[5,0.2],[10,0.3],[15,0.4]]);
 near(model.slope,.02);near(model.intercept,.1);near(model.r2,1);near(model.rmse,0);
 const r=C.inverseCalibration(model,.3,5);near(r.measured,10);near(r.original,50);assert.equal(r.extrapolation,false);
 assert.equal(C.inverseCalibration(model,.5).extrapolation,true);
});
test('invalid linear calibration',()=>{
 assert.throws(()=>C.linearRegression([[1,1],[1,2]]),/constant-x/);
 assert.throws(()=>C.inverseCalibration(C.linearRegression([[0,1],[1,1]]),2),/zero-slope/);
 assert.throws(()=>C.linearRegression([[1,1]]),/too-few-points/);
});
test('adsorption mass balance',()=>{
 const r=C.adsorptionBalance({initial:50,equilibrium:20,volumeL:0.1,massG:0.2});near(r.qe,15);near(r.removal,60);near(r.adsorbedMg,3);
 assert.throws(()=>C.adsorptionBalance({initial:10,equilibrium:15,volumeL:1,massG:1}),/equilibrium-above-initial/);
});
test('nonlinear Langmuir fit recovers known parameters',()=>{
 const qmax=20,KL=.06;
 const data=[2,5,10,20,40,80,150].map(x=>[x,qmax*KL*x/(1+KL*x)]);
 const [m]=C.isotherms(data);near(m.parameters.qmax,qmax,1e-5);near(m.parameters.KL,KL,1e-5);near(m.r2,1,1e-7);
});
test('nonlinear Freundlich fit recovers known parameters',()=>{
 const KF=3,n=2.5;
 const data=[2,5,10,20,40,80,150].map(x=>[x,KF*x**(1/n)]);
 const [,m]=C.isotherms(data);near(m.parameters.KF,KF,1e-5);near(m.parameters.n,n,1e-5);near(m.r2,1,1e-7);
});
test('nonlinear PFO recovers known parameters',()=>{
 const qe=15,k1=.07;
 const data=[0,5,10,20,40,60,90].map(t=>[t,qe*(1-Math.exp(-k1*t))]);
 const [m]=C.kinetics(data);near(m.parameters.qe,qe,1e-5);near(m.parameters.k1,k1,1e-5);
});
test('nonlinear PSO recovers known parameters',()=>{
 const qe=15,k2=.02;
 const data=[0,2,5,10,20,40,60].map(t=>[t,k2*qe**2*t/(1+k2*qe*t)]);
 const [,m]=C.kinetics(data);near(m.parameters.qe,qe,1e-5);near(m.parameters.k2,k2,1e-5);
});
test('nonlinear fit input guards',()=>{
 assert.throws(()=>C.isotherms([[1,1],[2,2]]),/too-few-points/);
 assert.throws(()=>C.kinetics([[1,1],[2,2],[3,-1]]),/negative-data/);
 assert.throws(()=>C.isotherms([[0,0],[1,1],[2,2]]),/need-distinct-positive/);
});
test('CSV, spreadsheet tab and semicolon decimal comma parsing',()=>{
 assert.deepEqual(C.parsePairs('concentration,absorbance\n0,0.01\n5,0.12'),[[0,.01],[5,.12]]);
 assert.deepEqual(C.parsePairs('0;0,01\n5;0,12'),[[0,.01],[5,.12]]);
 assert.deepEqual(C.parsePairs('0\t0,01\n5\t0,12'),[[0,.01],[5,.12]]);
 assert.throws(()=>C.parsePairs('0,0.01\n5,x'),/row:2/);
});
