(function(){
'use strict';
const C=window.OpenLab;
const app=document.getElementById('app');
const I={
 flask:'<path d="M9 3h6M10 3v6l-5.5 9.5A2.3 2.3 0 0 0 6.5 22h11a2.3 2.3 0 0 0 2-3.5L14 9V3M7.5 15h9"/>',
 calibrate:'<path d="M3 3v18h18M6 17l4-5 4 2 6-8"/><circle cx="10" cy="12" r="1"/><circle cx="14" cy="14" r="1"/>',
 adsorption:'<path d="M3 4v17h18M6 17c4-8 8-10 14-11"/><circle cx="7" cy="15" r="1.5"/><circle cx="12" cy="10" r="1.5"/><circle cx="18" cy="7" r="1.5"/>',
 kinetics:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.2"/>',
 results:'<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+I[k]+'</svg>';
let lang='es', page='solutions', solutionMode='dilute', adsMode='fit';
let snapshots={};
const tr=(es,en)=>lang==='es'?es:en;
const navs=()=>[
 ['solutions',tr('Soluciones','Solutions'),'flask'],
 ['calibration',tr('Calibración','Calibration'),'calibrate'],
 ['adsorption',tr('Adsorción','Adsorption'),'adsorption'],
 ['kinetics',tr('Cinética','Kinetics'),'kinetics'],
 ['about',tr('Sobre el proyecto','About the project'),'info']
];
const titleMap=()=>({
 solutions:[tr('Preparación de soluciones','Solution preparation'),tr('Calcula diluciones y la masa necesaria para preparar soluciones a partir de sólidos.','Calculate dilutions and the mass needed to prepare solutions from solids.')],
 calibration:[tr('Curvas de calibración','Calibration curves'),tr('Ajusta una recta por mínimos cuadrados, estima concentraciones y detecta extrapolaciones.','Fit a least-squares line, estimate concentrations, and detect extrapolation.')],
 adsorption:[tr('Adsorción en equilibrio','Equilibrium adsorption'),tr('Calcula capacidad de adsorción y compara los modelos de Langmuir y Freundlich.','Calculate adsorption capacity and compare Langmuir and Freundlich models.')],
 kinetics:[tr('Cinética de adsorción','Adsorption kinetics'),tr('Compara ajustes no lineales de pseudo primer y pseudo segundo orden.','Compare nonlinear pseudo-first- and pseudo-second-order fits.')],
 about:[tr('Ciencia abierta, desde el laboratorio','Open science, from the laboratory'),tr('Un proyecto de software libre para facilitar el análisis reproducible de datos químicos.','An open-source project for reproducible chemical data analysis.')]
});
const f=n=>n===null||n===undefined?'—':n===Infinity?'∞':!Number.isFinite(n)?'—':Math.abs(n)>0&&(Math.abs(n)<1e-4||Math.abs(n)>=1e6)?n.toExponential(4):new Intl.NumberFormat(lang==='es'?'es-CL':'en-US',{maximumSignificantDigits:6,useGrouping:false}).format(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val=id=>document.getElementById(id).value;
const result=html=>{document.getElementById('result').innerHTML=html;};
const concUnits=['ug/L','mg/L','g/L','uM','mM','M'];
const unitsLabel=u=>u.replace(/^u/,'µ');
const opts=(xs,selected)=>xs.map(x=>'<option value="'+x+'"'+(x===selected?' selected':'')+'>'+unitsLabel(x)+'</option>').join('');
const input=(id,label,v,extra='')=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="number" step="any" value="'+v+'" '+extra+'></div>';
const pair=(id,label,v,items,u)=>'<div class="field"><label for="'+id+'">'+label+'</label><div class="field-row"><input id="'+id+'" type="number" step="any" value="'+v+'"><select id="'+id+'Unit" aria-label="'+label+' · '+tr('unidad','unit')+'">'+opts(items,u)+'</select></div></div>';
const textArea=(id,label,v)=>'<div class="field"><label for="'+id+'">'+label+'</label><textarea id="'+id+'" spellcheck="false" aria-describedby="formatHint">'+esc(v)+'</textarea></div>';
const btn=(label,id,kind='secondary',extra='')=>'<button type="button" id="'+id+'" class="btn '+kind+'" '+extra+'>'+label+'</button>';
const header=(name,k)=>'<div class="card-title">'+icon(k)+'<h2>'+name+'</h2></div>';
const stat=(label,value)=>'<div class="stat"><span>'+label+'</span><strong>'+value+'</strong></div>';
const lead=(label,v,unit='')=>'<div class="result-lead"><span>'+label+'</span><strong>'+v+'</strong><small>'+unit+'</small></div>';
const stats=arr=>'<div class="stat-grid">'+arr.map(x=>stat(...x)).join('')+'</div>';
const formula=t=>'<div class="formula">'+esc(t)+'</div>';
const note=t=>'<p class="note">'+t+'</p>';
const warn=t=>'<div class="notice" role="status">'+t+'</div>';
const errors=code=>{
 const [k,a]=String(code).split(':');
 const map={
 'missing':tr('Completa todos los campos necesarios.','Complete all required fields.'),
 'invalid':tr('Uno o más valores no son válidos. Usa valores positivos cuando corresponda.','One or more values are invalid. Use positive values where required.'),
 'target-above-stock':tr('La concentración objetivo no puede superar la solución madre con una dilución.','The target concentration cannot exceed the stock concentration by dilution.'),
 'too-few-points':tr('Se requieren al menos '+a+' puntos.','At least '+a+' points are required.'),
 'too-many-points':tr('Máximo 5000 puntos por análisis.','Maximum of 5000 points per analysis.'),
 'constant-x':tr('Se requieren valores de X diferentes.','Different X values are required.'),
 'zero-slope':tr('La pendiente es cero; no se puede estimar la concentración.','The slope is zero; concentration cannot be estimated.'),
 'equilibrium-above-initial':tr('La concentración de equilibrio supera la inicial. Revisa los datos.','The equilibrium concentration exceeds the initial value. Check the data.'),
 'negative-data':tr('Los modelos requieren datos no negativos.','Models require nonnegative data.'),
 'need-distinct-positive':tr('Usa al menos tres valores positivos distintos de X y algún Y positivo.','Use at least three distinct positive X values and at least one positive Y value.'),
 'row':tr('Formato incorrecto en la fila '+a+'.','Invalid format in row '+a+'.')
 };
 return map[k]||tr('Revisa los datos ingresados.','Please check your input.');
};
const exportBtn=()=>'<button type="button" class="btn secondary small" id="exportCsv">'+tr('Descargar CSV','Download CSV')+'</button>';
const csvDownload=(name,rows)=>{
 const csv=rows.map(row=>row.map(x=>{const s=x===null||x===undefined?'':String(x);return '"'+s.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500);
};
function wireExport(name,rows){document.getElementById('exportCsv')?.addEventListener('click',()=>csvDownload(name,rows));}
const examples={
 calibration:'0,0.010\n5,0.113\n10,0.215\n15,0.315\n20,0.417\n25,0.519\n30,0.620',
 adsorption:'5,4.35\n10,7.30\n20,10.75\n40,14.28\n60,16.10\n100,17.84',
 kinetics:'0,0\n5,4.10\n10,6.60\n20,10.25\n30,12.05\n45,13.20\n60,13.70'
};
function snapKey(){return page+(page==='solutions'?solutionMode:page==='adsorption'?adsMode:'');}
function saveInputs(){const fields=app.querySelectorAll('.content input:not([type=file]), .content select, .content textarea');if(fields.length)snapshots[snapKey()]=Object.fromEntries([...fields].map(e=>[e.id,e.value]));}
function restoreInputs(){for(const [id,value] of Object.entries(snapshots[snapKey()]||{})){const e=document.getElementById(id);if(e)e.value=value;}}
function segment(items,active){return '<div class="segmented">'+items.map(([id,t])=>'<button type="button" data-mode="'+id+'" class="'+(active===id?'active':'')+'" aria-pressed="'+(active===id)+'">'+t+'</button>').join('')+'</div>';}
function shell(){
 const [title,desc]=titleMap()[page];
 app.innerHTML='<div class="layout"><aside class="sidebar"><div class="logo"><div class="logo-mark">'+icon('flask')+'</div><div><strong>OpenLab Chem</strong><small>OPEN SCIENCE WORKSPACE</small></div></div><div><p class="nav-heading">'+tr('Herramientas científicas','Scientific tools')+'</p><nav class="nav" aria-label="'+tr('Módulos científicos','Scientific modules')+'">'+navs().map(([id,label,k])=>'<button type="button" data-page="'+id+'" class="'+(id===page?'active':'')+'" '+(id===page?'aria-current="page"':'')+'>'+icon(k)+label+'</button>').join('')+'</nav></div><div class="side-foot"><strong>Open source · MIT</strong><br>'+tr('Versión','Version')+' 0.1.0 · Prototype<br>'+tr('Sin cuentas ni servidores.','No accounts or servers.')+'</div></aside><main class="main"><div class="topbar"><span class="crumb">OpenLab Chem / '+navs().find(n=>n[0]===page)[1]+'</span><div class="top-actions"><div class="offline"><span class="dot"></span>'+tr('Procesamiento local','Local processing')+'</div><div class="lang" aria-label="Language"><button data-lang="es" class="'+(lang==='es'?'active':'')+'" aria-pressed="'+(lang==='es')+'">ES</button><button data-lang="en" class="'+(lang==='en'?'active':'')+'" aria-pressed="'+(lang==='en')+'">EN</button></div></div></div><div class="content"><p class="eyebrow">'+tr('Laboratorio digital / v0.1','Digital laboratory / v0.1')+'</p><h1>'+title+'</h1><p class="subtitle">'+desc+'</p><div id="tool"></div><div class="footer">'+tr('Herramienta educativa y de investigación preliminar. Verifica los resultados, las unidades y la incertidumbre antes de usarlos en un informe.','Educational and preliminary research tool. Verify results, units, and uncertainty before using them in a report.')+'<br>OpenLab Chem · MIT License · '+tr('Datos de ejemplo sintéticos.','Synthetic example data.')+'</div></div></main></div>';
 app.querySelectorAll('[data-page]').forEach(e=>e.onclick=()=>{saveInputs();page=e.dataset.page;shell();});
 app.querySelectorAll('[data-lang]').forEach(e=>e.onclick=()=>{saveInputs();lang=e.dataset.lang;document.documentElement.lang=lang;shell();});
 renderTool();
}
function panel(form,extra=''){
 return '<div class="grid"><section class="card">'+form+'</section><section class="card" aria-label="'+tr('Resultados','Results')+'">'+header(tr('Resultados','Results'),'results')+'<div id="result" aria-live="polite"></div></section></div>'+extra;
}
function calculate(){
 try{
   if(page==='solutions') calcSolutions();
   if(page==='calibration') calcCalibration();
   if(page==='adsorption') adsMode==='balance'?calcBalance():calcFit('adsorption');
   if(page==='kinetics') calcFit('kinetics');
 }catch(e){result('<div class="notice error" role="alert">'+esc(errors(e.message))+'</div>');}
}
function renderTool(){
 const tool=document.getElementById('tool');
 if(page==='solutions'){
   let form=header(tr('Datos de entrada','Input data'),'flask')+segment([['dilute',tr('Dilución','Dilution')],['solid',tr('Desde sólido','From solid')]],solutionMode);
   form+=solutionMode==='dilute'?
     pair('stock',tr('Concentración madre (C₁)','Stock concentration (C₁)'),1000,concUnits,'mg/L')+
     pair('target',tr('Concentración final (C₂)','Target concentration (C₂)'),50,concUnits,'mg/L')+
     pair('volume',tr('Volumen final (V₂)','Final volume (V₂)'),100,['uL','mL','L'],'mL')+
     input('mw',tr('Masa molar (g/mol, si cambias entre familia molar y másica)','Molar mass (g/mol, when switching molar / mass units)'),'','min="0" placeholder="'+tr('Opcional','Optional')+'"'):
     pair('target',tr('Concentración deseada','Desired concentration'),50,concUnits,'mg/L')+
     pair('volume',tr('Volumen final','Final volume'),100,['uL','mL','L'],'mL')+
     '<div class="two">'+input('mw',tr('Masa molar (g/mol)','Molar mass (g/mol)'),'','placeholder="'+tr('Si es molar','If molar')+'"')+input('purity',tr('Pureza (%)','Purity (%)'),100,'min="0" max="100"')+'</div>';
   form+='<div class="actions">'+btn(tr('Calcular','Calculate'),'run','primary')+'</div>';
   tool.innerHTML=panel(form);
 }else if(page==='calibration'){
   const form=header(tr('Datos experimentales','Experimental data'),'calibrate')+
    textArea('data',tr('Concentración (mg/L), absorbancia','Concentration (mg/L), absorbance'),examples.calibration)+dataHelp()+
    '<div class="two spaced">'+input('signal',tr('Absorbancia muestra','Sample absorbance'),0.32)+input('factor',tr('Factor de dilución','Dilution factor'),1,'min="1"')+'</div>'+
    '<div class="actions">'+btn(tr('Ajustar curva','Fit curve'),'run','primary')+btn(tr('Cargar ejemplo','Load example'),'example')+'</div>';
   tool.innerHTML=panel(form);
 }else if(page==='adsorption'){
   const modes=segment([['fit',tr('Isotermas','Isotherms')],['balance',tr('Balance de masa','Mass balance')]],adsMode);
   if(adsMode==='fit'){
    tool.innerHTML=panel(header(tr('Datos de equilibrio','Equilibrium data'),'adsorption')+modes+
    textArea('data','Cₑ (mg/L), qₑ (mg/g)',examples.adsorption)+dataHelp()+'<div class="actions spaced">'+btn(tr('Ajustar modelos','Fit models'),'run','primary')+btn(tr('Cargar ejemplo','Load example'),'example')+'</div>');
   }else{
    tool.innerHTML=panel(header(tr('Balance de adsorción','Adsorption balance'),'adsorption')+modes+
    input('initial',tr('Concentración inicial, C₀ (mg/L)','Initial concentration, C₀ (mg/L)'),50)+
    input('equilibrium',tr('Concentración de equilibrio, Cₑ (mg/L)','Equilibrium concentration, Cₑ (mg/L)'),20)+
    '<div class="two">'+input('volume',tr('Volumen (L)','Volume (L)'),0.1)+input('mass',tr('Masa adsorbente (g)','Adsorbent mass (g)'),0.2)+'</div>'+
    '<div class="actions">'+btn(tr('Calcular','Calculate'),'run','primary')+'</div>');
   }
 }else if(page==='kinetics'){
   tool.innerHTML=panel(header(tr('Datos de tiempo','Time-series data'),'kinetics')+
    textArea('data','t (min), qₜ (mg/g)',examples.kinetics)+dataHelp()+
    '<div class="actions spaced">'+btn(tr('Ajustar modelos','Fit models'),'run','primary')+btn(tr('Cargar ejemplo','Load example'),'example')+'</div>');
 }else{
    tool.innerHTML='<div class="project-info">'+tr('OpenLab Chem nace como un prototipo para reducir la barrera entre conocimiento científico y programación. Funciona completamente en tu dispositivo y no transmite datos experimentales.','OpenLab Chem is a prototype to help bridge scientific knowledge and programming. It runs entirely on your device and does not transmit experimental data.')+'</div><div class="grid"><section class="card info-section"><h2>'+tr('Métodos implementados','Implemented methods')+'</h2><ul><li>C₁V₁ = C₂V₂</li><li>'+tr('Regresión lineal ordinaria','Ordinary least-squares regression')+'</li><li>'+tr('Balance de masa de adsorción','Adsorption mass balance')+'</li><li>Langmuir &amp; Freundlich</li><li>'+tr('Cinética de pseudo primer y segundo orden','Pseudo-first- and second-order kinetics')+'</li></ul></section><section class="card info-section"><h2>'+tr('Transparencia y próximos pasos','Transparency and next steps')+'</h2><ul><li>'+tr('Licencia MIT; código fuente auditable.','MIT license; auditable source code.')+'</li><li>'+tr('Pruebas automáticas incluidas en el repositorio.','Automated tests included in the repository.')+'</li><li>'+tr('Próximos pasos: validación independiente, incertidumbre y más modelos.','Next steps: independent validation, uncertainty, and more models.')+'</li><li>'+tr('Versión inicial; sin aval institucional ni afirmaciones de adopción.','Initial release; no institutional endorsement or claims of adoption.')+'</li></ul></section></div>';
    return;
 }
 restoreInputs();
 document.getElementById('run').onclick=()=>{saveInputs();calculate();};
 app.querySelectorAll('[data-mode]').forEach(e=>e.onclick=()=>{saveInputs();if(page==='solutions')solutionMode=e.dataset.mode;else adsMode=e.dataset.mode;renderTool();});
 const example=document.getElementById('example');
 if(example)example.onclick=()=>{document.getElementById('data').value=examples[page];saveInputs();calculate();};
 const file=document.getElementById('importCsv');
 if(file)file.onchange=async()=>{if(!file.files[0])return; if(file.files[0].size>2e6){result(warn(tr('Archivo demasiado grande (máximo 2 MB).','File is too large (2 MB maximum).')));return;}const value=await file.files[0].text();if(!document.contains(file))return;document.getElementById('data').value=value;saveInputs();calculate();};
 app.querySelectorAll('.content input:not([type=file]),.content select,.content textarea').forEach(e=>e.addEventListener('input',()=>{saveInputs();calculate();}));
 calculate();
}
function dataHelp(){return '<p class="hint" id="formatHint">'+tr('Pega dos columnas de Excel/CSV, una fila por punto. Usa coma con decimales de punto, o tabulador/punto y coma con decimales de coma. Ejemplos sintéticos.','Paste two Excel/CSV columns, one row per point. Use commas with decimal points, or tabs/semicolons with decimal commas. Synthetic examples.')+'</p><div class="field" style="margin-top:10px"><label for="importCsv">'+tr('Importar CSV/TSV (opcional)','Import CSV/TSV (optional)')+'</label><input class="file-input" type="file" id="importCsv" accept=".csv,.tsv,.txt,text/plain,text/csv"></div>';}
function volumeText(ml){return ml>0&&ml<1?f(ml*1000)+' µL':f(ml)+' mL';}
function calcSolutions(){
 if(solutionMode==='dilute'){
  const r=C.dilute({stock:val('stock'),target:val('target'),stockUnit:val('stockUnit'),targetUnit:val('targetUnit'),volume:val('volume'),volumeUnit:val('volumeUnit'),molarMass:val('mw')});
  result(lead(tr('Volumen de solución madre','Stock solution volume'),volumeText(r.aliquotML),tr('Alícuota a utilizar','Stock aliquot to use'))+
   stats([[tr('Solvente estimado','Estimated solvent'),volumeText(r.diluentML)],[tr('Factor de dilución','Dilution factor'),f(r.factor)+'×'],[tr('Volumen final','Final volume'),volumeText(r.finalML)]])+formula('C₁V₁ = C₂V₂')+
   note(tr('Toma la alícuota y afora al volumen final. El volumen de solvente mostrado es una diferencia nominal (no considera contracción).','Take the aliquot and bring to the final volume. The displayed solvent volume is a nominal difference (volume contraction is not included).'))+
   (r.aliquotML>0&&r.aliquotML<0.01?warn(tr('Alícuota muy pequeña: comprueba el rango de tu pipeta; considera una dilución intermedia.','Very small aliquot: check your pipette range; consider an intermediate dilution.')):'')+
   '<div class="actions spaced">'+exportBtn()+'</div>');
  wireExport('openlab-dilution.csv',[['stock',val('stock')],['stock_unit',val('stockUnit')],['target',val('target')],['target_unit',val('targetUnit')],['molar_mass_g_mol',val('mw')],['aliquot_mL',r.aliquotML],['nominal_diluent_mL',r.diluentML],['final_mL',r.finalML],['dilution_factor',r.factor]]);
 }else{
  const r=C.solid({concentration:val('target'),unit:val('targetUnit'),volume:val('volume'),volumeUnit:val('volumeUnit'),molarMass:val('mw'),purity:val('purity')});
  result(lead(tr('Masa a pesar','Mass to weigh'),f(r.massMg)+' mg',tr('Equivalente: ','Equivalent: ')+f(r.massG)+' g')+
   formula('m = C · V / (pureza / purity)')+note(tr('La concentración se refiere a la especie que se está pesando. Para sales hidratadas o concentración elemental, ajusta la masa molar y la estequiometría por separado.','Concentration refers to the weighed species. For hydrated salts or elemental concentration, account for molar mass and stoichiometry separately.'))+
   '<div class="actions spaced">'+exportBtn()+'</div>');
  wireExport('openlab-solid.csv',[['target',val('target')],['unit',val('targetUnit')],['volume',val('volume')],['volume_unit',val('volumeUnit')],['molar_mass_g_mol',val('mw')],['purity_percent',val('purity')],['mass_mg',r.massMg],['mass_g',r.massG]]);
 }
}
const colors=['#14735b','#ce8129'];
function plot(data,models,xLabel,yLabel){
 const W=640,H=340,p={l:66,r:25,t:22,b:60};
 const xMin=Math.min(...data.map(d=>d[0]),0),xMax=Math.max(...data.map(d=>d[0]));
 const xs=Array.from({length:101},(_,i)=>xMin+(xMax-xMin)*i/100);
 const series=models.map(m=>xs.map(x=>[x,m.predict(x)]));
 const ys=[0,...data.map(d=>d[1]),...series.flat().map(d=>d[1])].filter(Number.isFinite);
 const minY=Math.min(...ys),maxY=Math.max(...ys);
 const yMin=minY-(maxY-minY)*.03,yMax=maxY+(maxY-minY)*.08||1;
 const tx=x=>p.l+(x-xMin)/(xMax-xMin||1)*(W-p.l-p.r);
 const ty=y=>H-p.b-(y-yMin)/(yMax-yMin||1)*(H-p.t-p.b);
 let content='<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(tr('Gráfico de datos y ajustes','Data and fit plot'))+'" xmlns="http://www.w3.org/2000/svg">';
 for(let j=0;j<=5;j++){
   const y=yMin+(yMax-yMin)*j/5,x=xMin+(xMax-xMin)*j/5;
   content+='<line x1="'+p.l+'" x2="'+(W-p.r)+'" y1="'+ty(y)+'" y2="'+ty(y)+'" stroke="#e1e9e3"/><text x="'+(p.l-10)+'" y="'+(ty(y)+4)+'" text-anchor="end" font-size="11" fill="#657a70">'+esc(f(y))+'</text><text x="'+tx(x)+'" y="'+(H-p.b+19)+'" text-anchor="middle" font-size="11" fill="#657a70">'+esc(f(x))+'</text>';
 }
 content+='<path d="M'+p.l+' '+p.t+'V'+(H-p.b)+'H'+(W-p.r)+'" stroke="#759286" stroke-width="1.5" fill="none"/>';
 series.forEach((s,i)=>{content+='<polyline fill="none" stroke="'+colors[i]+'" stroke-width="2.8" '+(i===1?'stroke-dasharray="7 4"':'')+' points="'+s.map(([x,y])=>tx(x)+','+ty(y)).join(' ')+'"/>';});
 data.forEach(([x,y])=>{content+='<circle cx="'+tx(x)+'" cy="'+ty(y)+'" r="4.4" fill="#233b3a" stroke="#fff" stroke-width="1.4"><title>'+esc(x+', '+y)+'</title></circle>';});
 content+='<text x="'+((W+p.l-p.r)/2)+'" y="'+(H-15)+'" text-anchor="middle" fill="#466258" font-size="12">'+esc(xLabel)+'</text><text transform="translate(15 '+(H-p.b+p.t)/2+') rotate(-90)" text-anchor="middle" fill="#466258" font-size="12">'+esc(yLabel)+'</text></svg>';
 return content+'<div class="legend"><span><i style="background:#233b3a"></i>'+tr('Experimento','Experiment')+'</span>'+models.map((m,i)=>'<span><i style="background:'+colors[i]+'"></i>'+m.name+'</span>').join('')+'</div>';
}
function calcCalibration(){
 const data=C.parsePairs(val('data'));
 const fit=C.linearRegression(data);
 let sample='', estimate=null;
 if(val('signal').trim()){
  if(Math.abs(fit.slope)>=Number.EPSILON){
   estimate=C.inverseCalibration(fit,val('signal'),val('factor'));
   sample=lead(tr('Concentración original estimada','Estimated original concentration'),f(estimate.original)+' mg/L',tr('Muestra medida: ','Measured sample: ')+f(estimate.measured)+' mg/L')+
    (estimate.extrapolation?warn(tr('Fuera del rango calibrado. No consideres esta estimación cuantitativa sin validar el rango.','Outside the calibration range. Do not treat this as quantitative without validating the range.')):'')+
    (estimate.measured<0?warn(tr('La concentración calculada es negativa. Revisa blanco y límite de cuantificación.','The calculated concentration is negative. Check blank and quantification limit.')):'');
  }else sample=warn(tr('Pendiente cero: no es posible estimar la muestra.','Zero slope: the sample cannot be estimated.'));
 }
 result(sample+stats([[tr('Pendiente','Slope'),f(fit.slope)],['R²',f(fit.r2)],[tr('Intercepto','Intercept'),f(fit.intercept)],['RMSE',f(fit.rmse)]])+
  formula('A = '+f(fit.slope)+' · C '+(fit.intercept<0?'− ':'+ ')+f(Math.abs(fit.intercept)))+
  plot(data,[{name:tr('Ajuste lineal','Linear fit'),predict:fit.predict}],tr('Concentración (mg/L)','Concentration (mg/L)'),tr('Absorbancia','Absorbance'))+
  note(tr('Mínimos cuadrados ordinarios sin ponderación. R² no garantiza validez analítica ni cuantifica la incertidumbre.','Unweighted ordinary least squares. R² does not establish analytical validity or quantify uncertainty.'))+
  '<div class="actions spaced">'+exportBtn()+'</div>');
 wireExport('openlab-calibration.csv',[['concentration_mg_L','absorbance','fitted_absorbance','residual'],...data.map(([x,y])=>[x,y,fit.predict(x),y-fit.predict(x)]),[],['slope',fit.slope],['intercept',fit.intercept],['R2',fit.r2],['RMSE',fit.rmse],['sample_signal',val('signal')],['dilution_factor',val('factor')],['sample_original_mg_L',estimate?.original]]);
}
function calcBalance(){
 const r=C.adsorptionBalance({initial:val('initial'),equilibrium:val('equilibrium'),volumeL:val('volume'),massG:val('mass')});
 result(lead(tr('Capacidad de adsorción','Adsorption capacity'),f(r.qe)+' mg/g','qₑ')+
  stats([[tr('Remoción','Removal'),f(r.removal)+' %'],[tr('Masa adsorbida','Adsorbed mass'),f(r.adsorbedMg)+' mg']])+formula('qₑ = (C₀ − Cₑ) · V / m\n% = 100 · (C₀ − Cₑ) / C₀')+note(tr('Supone volumen constante y que la pérdida de soluto en solución se atribuye a adsorción.','Assumes constant volume and that solute loss from solution is attributable to adsorption.'))+'<div class="actions spaced">'+exportBtn()+'</div>');
 wireExport('openlab-adsorption-balance.csv',[['C0_mg_L',val('initial')],['Ce_mg_L',val('equilibrium')],['volume_L',val('volume')],['adsorbent_g',val('mass')],['qe_mg_g',r.qe],['removal_percent',r.removal],['adsorbed_mg',r.adsorbedMg]]);
}
function calcFit(kind){
 const data=C.parsePairs(val('data')),models=kind==='adsorption'?C.isotherms(data):C.kinetics(data);
 const best=[...models].sort((a,b)=>a.sse-b.sse)[0];
 const labels={qmax:'qₘₐₓ (mg/g)',KL:'Kₗ (L/mg)',KF:'K𝒻 ((mg/g)(L/mg)¹⁄ⁿ)',n:'n (−)',qe:'qₑ (mg/g)',k1:'k₁ (min⁻¹)',k2:'k₂ (g/(mg·min))'};
 const modelHtml=models.map(m=>'<div class="model '+(m===best?'best':'')+'"><div class="model-title"><h2>'+m.name+'</h2>'+(m===best?'<span class="tag">'+tr('Menor RMSE','Lowest RMSE')+'</span>':'')+'</div>'+stats([...Object.entries(m.parameters).map(([k,v])=>[labels[k],f(v)]),['R²',f(m.r2)],['RMSE',f(m.rmse)]])+(m.boundary?warn(tr('Parámetro cercano a un límite de búsqueda; ajuste potencialmente no identificable.','Parameter near a search bound; fit may be poorly identifiable.')):'')+'</div>').join('');
 result(plot(data,models,kind==='adsorption'?'Cₑ (mg/L)':'t (min)',kind==='adsorption'?'qₑ (mg/g)':'qₜ (mg/g)')+modelHtml+
 formula(kind==='adsorption'?'Langmuir: q = qmax · KL · C / (1 + KL · C)\nFreundlich: q = KF · C^(1/n)':'PFO: q(t) = qe · (1 − exp(−k1·t))\nPSO: q(t) = (k2·qe²·t) / (1 + k2·qe·t)')+
 note(tr('Ajuste no lineal no ponderado en las unidades originales de q. Un RMSE más bajo no prueba por sí solo el mecanismo; considera residuos, incertidumbre y plausibilidad física.','Unweighted nonlinear least squares in original q units. A lower RMSE alone does not establish the mechanism; assess residuals, uncertainty, and physical plausibility.'))+
 '<div class="actions spaced">'+exportBtn()+'</div>');
 wireExport('openlab-'+kind+'.csv',[[kind==='adsorption'?'Ce_mg_L':'time_min','q_observed_mg_g',...models.map(m=>m.name+'_predicted'),...models.map(m=>m.name+'_residual')],...data.map(([x,y])=>[x,y,...models.map(m=>m.predict(x)),...models.map(m=>y-m.predict(x))]),[],['model','parameter','value'],...models.flatMap(m=>[...Object.entries(m.parameters),['R2',m.r2],['RMSE',m.rmse]].map(([k,v])=>[m.name,k,v]))]);
}
shell();
})();
