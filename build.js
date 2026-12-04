const fs=require('node:fs');
let html=fs.readFileSync('src/template.html','utf8');
html=html.replace('/* STYLES */',()=>fs.readFileSync('src/style.css','utf8'))
  .replace('/* CALCULATIONS */',()=>fs.readFileSync('src/calculations.js','utf8'))
  .replace('/* APP */',()=>fs.readFileSync('src/app.js','utf8'));
fs.writeFileSync('index.html',html);
console.log('Built self-contained index.html');
