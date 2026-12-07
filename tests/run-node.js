// Corre las pruebas desde la terminal: npm test
require('./mini-runner.js');
require('./taskManager.test.js');
require('./validation.test.js');

const resultados = runTests();
let fallidas = 0;
for (const r of resultados) {
  if (r.ok) {
    console.log(`  ✓ ${r.suite} › ${r.nombre}`);
  } else {
    fallidas++;
    console.log(`  ✗ ${r.suite} › ${r.nombre}\n      ${r.error}`);
  }
}
console.log(`\n${resultados.length - fallidas} de ${resultados.length} pruebas pasaron`);
process.exit(fallidas ? 1 : 0);
