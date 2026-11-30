// Builds ../public/index.html from the source files. Run: node src/build.js
const fs = require('fs'), path = require('path'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
let h = r('app.html');
h = h.replace('/*ENGINE*/', () => r('engine.js').replace("if (typeof module !== 'undefined') module.exports = TaxEngine;", ''));
h = h.replace('/*I18N*/', () => r('i18n.js')).replace('/*I18NSITE*/', () => r('i18n_site.js'));
fs.writeFileSync(path.join(__dirname, '..', 'public', 'index.html'), h);
console.log('Built public/index.html', h.length, 'bytes');
