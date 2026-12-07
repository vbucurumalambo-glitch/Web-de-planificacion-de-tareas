// mini-runner.js
// Mini librería de pruebas con la misma forma que Jest (describe, it, expect),
// para poder correr las pruebas en el navegador (tests/index.html) o con
// "npm test" sin instalar nada.
(function (root) {
  const suites = [];
  let actual = null;

  function describe(nombre, fn) {
    const suite = { nombre, antes: [], pruebas: [] };
    suites.push(suite);
    const anterior = actual;
    actual = suite;
    fn();
    actual = anterior;
  }

  function beforeEach(fn) { actual.antes.push(fn); }
  function it(nombre, fn) { actual.pruebas.push({ nombre, fn }); }

  function fallar(msg) { throw new Error(msg); }
  const texto = (v) => JSON.stringify(v);

  function expect(valor) {
    return {
      toBe(esperado) {
        if (valor !== esperado) fallar(`Se esperaba ${texto(esperado)} pero llegó ${texto(valor)}`);
      },
      toEqual(esperado) {
        if (texto(valor) !== texto(esperado)) fallar(`Se esperaba ${texto(esperado)} pero llegó ${texto(valor)}`);
      },
      toHaveLength(n) {
        if (!valor || valor.length !== n) fallar(`Se esperaba longitud ${n} pero llegó ${valor && valor.length}`);
      },
      toBeUndefined() {
        if (valor !== undefined) fallar(`Se esperaba undefined pero llegó ${texto(valor)}`);
      },
      toBeTruthy() {
        if (!valor) fallar(`Se esperaba un valor verdadero pero llegó ${texto(valor)}`);
      },
      toBeFalsy() {
        if (valor) fallar(`Se esperaba un valor falso pero llegó ${texto(valor)}`);
      },
      toContain(parte) {
        if (!valor || !valor.includes(parte)) fallar(`No se encontró ${texto(parte)} en ${texto(valor)}`);
      },
      not: {
        toContain(parte) {
          if (valor && valor.includes(parte)) fallar(`No debía contener ${texto(parte)}`);
        }
      }
    };
  }

  function run() {
    const resultados = [];
    for (const suite of suites) {
      for (const prueba of suite.pruebas) {
        try {
          suite.antes.forEach((f) => f());
          prueba.fn();
          resultados.push({ suite: suite.nombre, nombre: prueba.nombre, ok: true });
        } catch (error) {
          resultados.push({ suite: suite.nombre, nombre: prueba.nombre, ok: false, error: error.message });
        }
      }
    }
    return resultados;
  }

  root.describe = describe;
  root.it = it;
  root.beforeEach = beforeEach;
  root.expect = expect;
  root.runTests = run;
})(typeof window !== 'undefined' ? window : globalThis);
