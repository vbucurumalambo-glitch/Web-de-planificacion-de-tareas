// index.js
// Formulario, validación, filtros y eventos de la lista.

const taskManager = new TaskManager();
console.log(taskManager.tasks); // [] antes de cargar lo guardado

// trae las tareas del servidor; si no responde usa el localStorage
cargarTareas();

// ---------- Elementos ----------
const newTaskForm = document.querySelector('#newTaskForm');
const newTaskNameInput = document.querySelector('#newTaskNameInput');
const newTaskDescriptionInput = document.querySelector('#newTaskDescriptionInput');
const newTaskDateInput = document.querySelector('#newTaskDateInput');
const newTaskStatusSelect = document.querySelector('#newTaskStatusSelect');

const formAlert = document.querySelector('#formAlert');
const formAlertTitle = document.querySelector('#formAlertTitle');
const formAlertList = document.querySelector('#formAlertList');
const formAlertClose = document.querySelector('#formAlertClose');
const tasksList = document.querySelector('#tasksList');
const taskFilters = document.querySelector('#taskFilters');

const fields = {
  name: newTaskNameInput,
  description: newTaskDescriptionInput,
  date: newTaskDateInput,
  status: newTaskStatusSelect
};

const feedbacks = {
  name: document.querySelector('#nameFeedback'),
  description: document.querySelector('#descriptionFeedback'),
  date: document.querySelector('#dateFeedback'),
  status: document.querySelector('#statusFeedback')
};

// ---------- Cargar tareas ----------
async function cargarTareas() {
  taskManager.keySuffix = sufijoDeSesion();
  taskManager.tasks = [];
  taskManager.currentId = 0;

  try {
    taskManager.tasks = await apiListarTareas();
    taskManager.usaApi = true;
  } catch (error) {
    console.warn('No se pudo conectar con el servidor:', error);
    taskManager.usaApi = false;

    taskManager.load();

    // las tareas de ejemplo solo las ve quien entra sin cuenta
    if (debeVerEjemplos()) {
      addSampleTasks();
      taskManager.save();
    }

    showToast('No hay conexión con el servidor, se usan las tareas de este navegador.', 'warning');
  }

  taskManager.render();
}

// ---------- Fecha: hoy y límites del calendario ----------
function setDateLimits() {
  newTaskDateInput.min = getTodayString();
  newTaskDateInput.max = getMaxDateString();
}

function showToday() {
  const text = new Date().toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  document.querySelector('#todayLabel').textContent = text.charAt(0).toUpperCase() + text.slice(1);
}

setDateLimits();
showToday();
window.addEventListener('focus', setDateLimits);

function getFormData() {
  const name = newTaskNameInput.value;
  const description = newTaskDescriptionInput.value;
  const date = newTaskDateInput.value;
  const status = newTaskStatusSelect.value;

  console.log('name: ' + name);
  console.log('description: ' + description);
  console.log('date: ' + date);
  console.log('status: ' + status);

  return { name, description, date, status };
}

function clearFieldError(key) {
  fields[key].classList.remove('is-invalid');
  fields[key].removeAttribute('aria-invalid');
  feedbacks[key].textContent = '';
}

function clearAllFieldErrors() {
  for (let key in fields) {
    clearFieldError(key);
  }
}

function showErrors(errors) {
  clearAllFieldErrors();
  formAlertList.innerHTML = '';

  for (let error of errors) {
    fields[error.field].classList.add('is-invalid');
    fields[error.field].setAttribute('aria-invalid', 'true');
    feedbacks[error.field].textContent = error.message;

    const item = document.createElement('li');
    item.textContent = error.message;
    formAlertList.appendChild(item);
  }

  formAlertTitle.textContent = errors.length === 1 ? 'Revisa este campo' : 'Revisa estos campos';
  formAlert.classList.remove('d-none');

  // lleva al usuario al primer campo con problema
  fields[errors[0].field].focus();
}

function hideErrors() {
  clearAllFieldErrors();
  formAlert.classList.add('d-none');
  formAlertList.innerHTML = '';
}

// al corregir un campo se le quita su error
for (let key in fields) {
  const eventName = fields[key].tagName === 'SELECT' ? 'change' : 'input';
  fields[key].addEventListener(eventName, () => clearFieldError(key));
}

formAlertClose.addEventListener('click', hideErrors);

// ---------- Avisos ----------
function showToast(message, type = 'success') {
  const toastElement = document.querySelector('#appToast');
  document.querySelector('#appToastText').textContent = message;

  toastElement.classList.remove('toast-warning', 'toast-info');
  if (type !== 'success') {
    toastElement.classList.add('toast-' + type);
  }

  if (window.bootstrap) {
    bootstrap.Toast.getOrCreateInstance(toastElement, { delay: 3000 }).show();
  }
}

function warnIfNotSaved(saved) {
  if (!saved) {
    showToast('No se pudo guardar en este navegador. Los cambios se perderán al recargar.', 'warning');
  }
}

// ---------- Filtros ----------
function setFilter(value) {
  taskManager.filter = value;

  for (let button of taskFilters.querySelectorAll('[data-filter]')) {
    const isActive = button.dataset.filter === value;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  }

  taskManager.render();
}

taskFilters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (button) {
    setFilter(button.dataset.filter);
  }
});

// ---------- Enviar el formulario ----------
newTaskForm.addEventListener('submit', async function (event) {
  event.preventDefault();

  const data = getFormData();
  const result = validFormFieldInput(data);

  if (!result.valid) {
    showErrors(result.errors);
    playChime('error');
    return;
  }

  hideErrors();

  let saved = true;

  if (taskManager.usaApi) {
    // manda la tarea al servidor y vuelve con su id
    try {
      const nueva = await apiCrearTarea({
        name: data.name.trim(),
        description: data.description.trim(),
        dueDate: data.date,
        status: data.status
      });
      taskManager.tasks.push(nueva);
    } catch (error) {
      console.error(error);
      showToast('No se pudo guardar la tarea en el servidor.', 'warning');
      playChime('error');
      return;
    }
  } else {
    taskManager.addTask(data.name.trim(), data.description.trim(), data.date, data.status);
    saved = taskManager.save();
  }

  // si había un filtro activo, se vuelve a "Todas" para que se vea la tarea nueva
  setFilter('todas');

  newTaskForm.reset();

  if (saved) {
    showToast('Tarea guardada.');
    playChime('success');
  } else {
    warnIfNotSaved(saved);
  }

  // en pantallas pequeñas la lista queda debajo del formulario
  if (window.innerWidth < 992 && tasksList.lastElementChild) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tasksList.lastElementChild.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center'
    });
  }
});

// ---------- Botones de la lista (un solo listener) ----------
tasksList.addEventListener('click', async (event) => {
  if (event.target.classList.contains('done-button')) {
    const parentTask = event.target.parentElement;
    const taskId = Number(parentTask.dataset.taskId);
    const task = taskManager.getTaskById(taskId);

    if (!task) {
      return;
    }

    // marca como hecha o, si ya lo estaba, vuelve a pendiente
    const newStatus = task.status === 'DONE' ? 'PORHACER' : 'DONE';

    if (taskManager.usaApi) {
      // el PUT lleva la tarea completa con el estado nuevo
      try {
        const updated = await apiActualizarTarea(taskId, {
          name: task.name,
          description: task.description,
          dueDate: task.dueDate,
          status: newStatus
        });
        task.status = updated.status;
      } catch (error) {
        console.error(error);
        showToast('No se pudo actualizar la tarea en el servidor.', 'warning');
        return;
      }
    } else {
      task.status = newStatus;
      warnIfNotSaved(taskManager.save());
    }

    taskManager.render();
  }

  if (event.target.classList.contains('delete-button')) {
    const parentTask = event.target.parentElement;
    const taskId = Number(parentTask.dataset.taskId);
    let saved = true;

    if (taskManager.usaApi) {
      // primero se borra en el servidor y luego de la lista
      try {
        await apiEliminarTarea(taskId);
      } catch (error) {
        console.error(error);
        showToast('No se pudo eliminar la tarea en el servidor.', 'warning');
        return;
      }
      taskManager.deleteTask(taskId);
    } else {
      taskManager.deleteTask(taskId);
      saved = taskManager.save();
    }

    taskManager.render();

    if (saved) {
      showToast('Tarea eliminada.', 'info');
    } else {
      warnIfNotSaved(saved);
    }
  }
});

// ---------- Datos de ejemplo ----------
function debeVerEjemplos() {
  return taskManager.keySuffix === '' && !hasSavedTasks();
}

function hasSavedTasks() {
  try {
    return localStorage.getItem('tasks' + taskManager.keySuffix) !== null;
  } catch (error) {
    return false;
  }
}

function addSampleTasks() {
  const now = new Date();

  function inDays(days) {
    return toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
  }

  taskManager.addTask(
    'Terminar el taller de bases de datos',
    'Completar las fases 3 y 4 y subir el backup al repositorio.',
    inDays(2),
    'ENPROGRESO'
  );
  taskManager.addTask(
    'Estudiar para el examen de Java',
    'Repasar clases, objetos, arreglos y colecciones.',
    inDays(4),
    'PORHACER'
  );
  taskManager.addTask(
    'Pagar el servicio de internet',
    'Hacerlo antes de la fecha de corte para evitar el recargo.',
    inDays(0),
    'DONE'
  );
  taskManager.addTask(
    'Preparar la exposición del viernes',
    'Armar cinco diapositivas y ensayar el discurso en voz alta.',
    inDays(5),
    'PORHACER'
  );
  taskManager.addTask(
    'Rutina de piernas en el gimnasio',
    'Sentadillas, prensa y 20 minutos de cardio.',
    inDays(1),
    'ENPROGRESO'
  );
}
