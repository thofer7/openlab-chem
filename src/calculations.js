/* OpenLab Chem – deterministic scientific calculation functions, MIT license. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.OpenLab=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const volumeScale={uL:1e-3,mL:1,L:1e3};
  const concScale={'ug/L':1e-3,'mg/L':1,'g/L':1e3,'uM':1e-3,'mM':1,'M':1e3};
  const massUnits=['ug/L','mg/L','g/L'];
  function number(value,name,{positive=false,nonnegative=false}={}){
    if(typeof value==='string' && !value.trim()) throw Error('missing:'+name);
    const n=Number(value);
    if(!Number.isFinite(n)||(positive&&n<=0)||(nonnegative&&n<0))throw Error('invalid:'+name);
    return n;
  }
  function volumeML(v,u){
    if(!(u in volumeScale))throw Error('invalid:unit');
    return number(v,'volume',{positive:true})*volumeScale[u];
  }
  function concentrationMgL(value,unit,mw){
    if(!(unit in concScale))throw Error('invalid:unit');
    const n=number(value,'concentration',{nonnegative:true})*concScale[unit];
    return massUnits.includes(unit)?n:n*number(mw,'molar mass',{positive:true});
  }
  function dilute({stock,target,stockUnit,targetUnit,volume,volumeUnit='mL',molarMass}){
    const total=volumeML(volume,volumeUnit);
    const sameFamily=massUnits.includes(stockUnit)===massUnits.includes(targetUnit);
    if(!(stockUnit in concScale)||!(targetUnit in concScale))throw Error('invalid:unit');
    const c1=sameFamily?number(stock,'stock',{positive:true})*concScale[stockUnit]:concentrationMgL(stock,stockUnit,molarMass);
    const c2=sameFamily?number(target,'target',{nonnegative:true})*concScale[targetUnit]:concentrationMgL(target,targetUnit,molarMass);
    if(c1<=0)throw Error('invalid:stock');
    if(c2>c1*(1+1e-12))throw Error('target-above-stock');
    const aliquot=total*Math.min(1,c2/c1);
    return {aliquotML:aliquot,diluentML:total-aliquot,finalML:total,factor:c2===0?Infinity:c1/c2};
  }
  function solid({concentration,unit,volume,volumeUnit='mL',molarMass,purity=100}){
    const p=number(purity,'purity',{positive:true});
    if(p>100)throw Error('invalid:purity');
    const massMg=concentrationMgL(concentration,unit,molarMass)*volumeML(volume,volumeUnit)/1000/(p/100);
    return {massMg,massG:massMg/1000};
  }
  function points(data, min=2){
    if(!Array.isArray(data)||data.length<min)throw Error('too-few-points:'+min);
    if(data.length>5000)throw Error('too-many-points');
    return data.map(([x,y])=>[number(x,'x'),number(y,'y')]);
  }
  function metrics(data,predict){
    const mean=data.reduce((s,p)=>s+p[1],0)/data.length;
    const sse=data.reduce((s,[x,y])=>s+(y-predict(x))**2,0);
    const sst=data.reduce((s,p)=>s+(p[1]-mean)**2,0);
    return {sse,r2:sst>0?1-sse/sst:null,rmse:Math.sqrt(sse/data.length)};
  }
  function linearRegression(raw){
    const data=points(raw);
    const n=data.length;
    const xm=data.reduce((s,p)=>s+p[0],0)/n;
    const ym=data.reduce((s,p)=>s+p[1],0)/n;
    const xx=data.reduce((s,[x])=>s+(x-xm)**2,0);
    if(xx===0)throw Error('constant-x');
    const xy=data.reduce((s,[x,y])=>s+(x-xm)*(y-ym),0);
    const slope=xy/xx,intercept=ym-slope*xm;
    const predict=x=>slope*x+intercept;
    return {slope,intercept,predict,...metrics(data,predict),minX:Math.min(...data.map(p=>p[0])),maxX:Math.max(...data.map(p=>p[0])),n};
  }
  function inverseCalibration(model,signal,dilution=1){
    const y=number(signal,'signal');
    const factor=number(dilution,'dilution',{positive:true});
    if(factor<1)throw Error('invalid:dilution');
    if(Math.abs(model.slope)<Number.EPSILON)throw Error('zero-slope');
    const measured=(y-model.intercept)/model.slope;
    return {measured,original:measured*factor,extrapolation:measured<model.minX||measured>model.maxX};
  }
  function adsorptionBalance({initial,equilibrium,volumeL,massG}){
    const c0=number(initial,'initial',{positive:true});
    const ce=number(equilibrium,'equilibrium',{nonnegative:true});
    const v=number(volumeL,'volume',{positive:true});
    const m=number(massG,'mass',{positive:true});
    if(ce>c0)throw Error('equilibrium-above-initial');
    return {qe:(c0-ce)*v/m,removal:100*(c0-ce)/c0,adsorbedMg:(c0-ce)*v};
  }
  // Nonlinear least squares in original response units. For each positive
  // shape parameter, the best nonnegative amplitude is found analytically.
  // Grid search plus local refinement makes fits deterministic and dependency-free.
  function fitAmplitude(data,basis,lo,hi,logScale=true){
    const transform=logScale?Math.exp:v=>v;
    const a=logScale?Math.log(lo):lo,b=logScale?Math.log(hi):hi;
    function evaluate(t){
      const shape=transform(t);
      let cross=0,norm=0;
      for(const [x,y] of data){const z=basis(x,shape);cross+=z*y;norm+=z*z;}
      const amp=norm>0?Math.max(0,cross/norm):0;
      const predict=x=>amp*basis(x,shape);
      return {shape,amp,predict,...metrics(data,predict),t};
    }
    let best=evaluate(a),step=(b-a)/180;
    for(let i=1;i<=180;i++){const fit=evaluate(a+i*step);if(fit.sse<best.sse)best=fit;}
    let left=Math.max(a,best.t-step),right=Math.min(b,best.t+step);
    for(let i=0;i<60;i++){
      const l=left+(right-left)/3,r=right-(right-left)/3;
      const lf=evaluate(l),rf=evaluate(r);
      if(lf.sse<best.sse)best=lf;if(rf.sse<best.sse)best=rf;
      if(lf.sse<=rf.sse)right=r;else left=l;
    }
    return {...best,boundary:Math.min(best.t-a,b-best.t)<1e-4};
  }
  function validPositiveData(raw){
    const data=points(raw,3);
    if(data.some(([x,y])=>x<0||y<0))throw Error('negative-data');
    const xs=data.map(p=>p[0]).filter(x=>x>0);
    if(new Set(xs).size<3||!data.some(p=>p[1]>0))throw Error('need-distinct-positive');
    return {data,min:Math.min(...xs),max:Math.max(...xs)};
  }
  function isotherms(raw){
    const {data,min,max}=validPositiveData(raw);
    const l=fitAmplitude(data,(x,k)=>k*x/(1+k*x),1e-6/max,1e6/min);
    const f=fitAmplitude(data,(x,p)=>x**p,0.01,3,false);
    return [
      {name:'Langmuir',parameters:{qmax:l.amp,KL:l.shape},predict:l.predict,r2:l.r2,rmse:l.rmse,sse:l.sse,boundary:l.boundary},
      {name:'Freundlich',parameters:{KF:f.amp,n:1/f.shape},predict:f.predict,r2:f.r2,rmse:f.rmse,sse:f.sse,boundary:f.boundary}
    ];
  }
  function kinetics(raw){
    const {data,min,max}=validPositiveData(raw);
    const p1=fitAmplitude(data,(t,k)=>-Math.expm1(-k*t),1e-6/max,1e6/min);
    // PSO: q(t)=qe*b*t/(1+b*t), b=k2*qe.
    const p2=fitAmplitude(data,(t,b)=>b*t/(1+b*t),1e-6/max,1e6/min);
    return [
      {name:'PFO',parameters:{qe:p1.amp,k1:p1.shape},predict:p1.predict,r2:p1.r2,rmse:p1.rmse,sse:p1.sse,boundary:p1.boundary},
      {name:'PSO',parameters:{qe:p2.amp,k2:p2.amp>0?p2.shape/p2.amp:NaN},predict:p2.predict,r2:p2.r2,rmse:p2.rmse,sse:p2.sse,boundary:p2.boundary}
    ];
  }
  function parsePairs(text){
    const rows=String(text).trim().split(/\r?\n/).filter(l=>l.trim()&&!l.trim().startsWith('#'));
    const out=[];
    for (let i=0;i<rows.length;i++){
      const row=rows[i].trim();
      const delimiter=row.includes(';')?';':row.includes('\t')?'\t':row.includes(',')?',':/\s+/;
      const cells=row.split(delimiter).map(v=>v.trim().replace(/^"(.*)"$/, '$1'));
      const header=i===0&&cells.length===2&&cells.every(c=>/[a-zA-Z]/.test(c)&&!Number.isFinite(Number(c)));
      if(header)continue;
      if(cells.length!==2)throw Error('row:'+String(i+1));
      const normalized=cells.map(c=>delimiter===';'||delimiter==='\t'?c.replace(',','.'):c);
      if(normalized.some(c=>!c||!Number.isFinite(Number(c))))throw Error('row:'+String(i+1));
      out.push(normalized.map(Number));
    }
    if(out.length>5000)throw Error('too-many-points');
    return out;
  }
  return {dilute,solid,linearRegression,inverseCalibration,adsorptionBalance,isotherms,kinetics,parsePairs};
});
