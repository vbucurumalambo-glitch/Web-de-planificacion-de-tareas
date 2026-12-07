// Pruebas unitarias de la validación del formulario.
(function () {
  const lib = typeof module !== 'undefined'
    ? Object.assign({}, require('../js/validation.js'), require('../js/taskManager.js'))
    : { validFormFieldInput: validFormFieldInput, getMaxDateString: getMaxDateString, toDateString: toDateString };

  // fecha a "n" días de hoy, en formato AAAA-MM-DD
  function enDias(n) {
    const hoy = new Date();
    return lib.toDateString(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n));
  }

  function buenos() {
    return { name: 'Entregar taller', description: 'Subir el taller a GitHub', date: enDias(3), status: 'PORHACER' };
  }

  function camposConError(data) {
    return lib.validFormFieldInput(data).errors.map((e) => e.field);
  }

  describe('validFormFieldInput', () => {
    it('acepta un formulario completo', () => {
      const r = lib.validFormFieldInput(buenos());
      expect(r.valid).toBe(true);
      expect(r.errors).toEqual([]);
    });

    it('formulario vacío: marca los cuatro campos', () => {
      const vacio = { name: '', description: '', date: '', status: '' };
      expect(lib.validFormFieldInput(vacio).valid).toBe(false);
      expect(camposConError(vacio)).toEqual(['name', 'description', 'date', 'status']);
    });

    it('campos incompletos: solo marca los que faltan', () => {
      const datos = Object.assign(buenos(), { description: '', status: '' });
      expect(camposConError(datos)).toEqual(['description', 'status']);
    });

    it('un nombre con solo espacios no es válido', () => {
      expect(camposConError(Object.assign(buenos(), { name: '    ' }))).toEqual(['name']);
    });

    it('acepta como fecha el día de hoy', () => {
      expect(lib.validFormFieldInput(Object.assign(buenos(), { date: enDias(0) })).valid).toBe(true);
    });

    it('rechaza una fecha anterior a hoy', () => {
      expect(camposConError(Object.assign(buenos(), { date: enDias(-1) }))).toEqual(['date']);
    });

    it('rechaza una fecha demasiado lejana', () => {
      const lejana = (new Date().getFullYear() + 11) + '-01-01';
      expect(camposConError(Object.assign(buenos(), { date: lejana }))).toEqual(['date']);
    });

    it('rechaza una fecha que no existe', () => {
      const imposible = (new Date().getFullYear() + 1) + '-02-31';
      expect(camposConError(Object.assign(buenos(), { date: imposible }))).toEqual(['date']);
    });
  });
})();
