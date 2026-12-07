// validation.js
// Validación del formulario (Tarea 3). Está en su propio archivo para poder probarla.

const MAX_YEARS_AHEAD = 10;

// En Node (pruebas) hay que importar la fecha de hoy; en el navegador ya es global
const _helpersFecha = typeof module !== 'undefined' ? require('./taskManager.js') : null;

function hoyEnTexto() {
  return _helpersFecha ? _helpersFecha.getTodayString() : getTodayString();
}

// Revisa que la fecha exista de verdad (2027-02-31 no existe)
function isRealDate(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [anio, mes, dia] = texto.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

function getMaxDateString() {
  return `${new Date().getFullYear() + MAX_YEARS_AHEAD}-12-31`;
}

function validFormFieldInput(data) {
  const errors = [];

  if (!data.name || data.name.trim() === '') {
    errors.push({ field: 'name', message: 'Escribe un nombre para la tarea.' });
  }

  if (!data.description || data.description.trim() === '') {
    errors.push({ field: 'description', message: 'Escribe una descripción.' });
  }

  if (!data.date || !isRealDate(data.date)) {
    errors.push({ field: 'date', message: 'Elige una fecha de entrega.' });
  } else if (data.date < hoyEnTexto()) {
    errors.push({ field: 'date', message: 'La fecha de entrega no puede ser anterior a hoy.' });
  } else if (data.date > getMaxDateString()) {
    errors.push({ field: 'date', message: 'Elige una fecha de entrega más cercana (máximo ' + (new Date().getFullYear() + MAX_YEARS_AHEAD) + ').' });
  }

  if (!data.status) {
    errors.push({ field: 'status', message: 'Selecciona un estado.' });
  }

  return { valid: errors.length === 0, errors: errors };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { validFormFieldInput, getMaxDateString };
}
