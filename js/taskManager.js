// taskManager.js
// Clase TaskManager y la función que arma el HTML de cada tarea.

const STATUS_LABELS = {
  PORHACER: 'Por hacer',
  ENPROGRESO: 'En progreso',
  DONE: 'Hecha'
};

// Escapa el texto del usuario para que no se interprete como HTML
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Fecha local en formato AAAA-MM-DD (el mismo que usa el input date)
function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getTodayString() {
  return toDateString(new Date());
}

// "2026-12-05" -> "5 dic 2026", sin que la zona horaria mueva el día
function formatDate(dateString) {
  const [year, month, day] = String(dateString).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Tarjeta de tarea (Card de Bootstrap). Los botones son hijos directos
// del elemento que lleva el data-task-id.
function createTaskHtml(id, name, description, dueDate, status) {
  const isDone = status === 'DONE';
  const label = STATUS_LABELS[status] || status;
  const doneText = isDone ? 'Desmarcar' : 'Mark As Done';
  const doneClass = isDone ? 'btn-outline-secondary' : 'btn-done';

  const today = getTodayString();
  let dateText = 'Entrega: ' + formatDate(dueDate);
  if (dueDate === today) {
    dateText = 'Entrega: hoy';
  }
  const overdue = !isDone && dueDate < today
    ? '<span class="task-overdue">Vencida</span>'
    : '';

  return `
    <li class="col">
      <div class="card task-card task-${escapeHtml(status)}">
        <div class="card-body" data-task-id="${id}">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
            <h3 class="task-name">${escapeHtml(name)}</h3>
            <span class="badge status-badge status-${escapeHtml(status)}">${escapeHtml(label)}</span>
          </div>
          <p class="card-text">${escapeHtml(description)}</p>
          <p class="task-date">${dateText}${overdue}</p>
          <button type="button" class="done-button btn btn-sm ${doneClass}">${doneText}</button>
          <button type="button" class="delete-button btn btn-sm btn-outline-danger">Eliminar</button>
        </div>
      </div>
    </li>`;
}

// ---------- Backend ----------
const API_URL = 'http://localhost:8080/api/tasks';

// hace la petición y devuelve el JSON; si el servidor responde con error lanza una excepción
async function llamarApi(url, opciones = {}) {
  const respuesta = await fetch(url, opciones);

  if (!respuesta.ok) {
    throw new Error('El servidor respondió ' + respuesta.status);
  }

  // el DELETE no devuelve cuerpo, por eso no se puede usar .json() directo
  const texto = await respuesta.text();
  return texto ? JSON.parse(texto) : null;
}

function apiListarTareas() {
  return llamarApi(API_URL);
}

function apiCrearTarea(tarea) {
  return llamarApi(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tarea)
  });
}

function apiActualizarTarea(id, tarea) {
  return llamarApi(API_URL + '/' + id, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tarea)
  });
}

function apiEliminarTarea(id) {
  return llamarApi(API_URL + '/' + id, { method: 'DELETE' });
}

class TaskManager {
  // storage: se puede pasar uno falso para las pruebas; por defecto usa localStorage
  constructor(currentId = 0, storage = null) {
    this.tasks = [];
    this.currentId = currentId;
    this.filter = 'todas'; // 'todas' o uno de los estados
    this.storage = storage;
    this.keySuffix = ''; // cada usuario con sesión guarda sus tareas con su propio sufijo
    this.usaApi = false; // true si las tareas vienen del servidor
  }

  get store() {
    return this.storage || localStorage;
  }

  // Agrega una tarea con id consecutivo. Sin estado, empieza como PORHACER.
  addTask(name, description, dueDate, status = 'PORHACER') {
    this.currentId++;

    this.tasks.push({
      id: this.currentId,
      name: name,
      description: description,
      dueDate: dueDate,
      status: status
    });
  }

  getTaskById(taskId) {
    let foundTask;

    for (let task of this.tasks) {
      if (task.id === taskId) {
        foundTask = task;
      }
    }

    return foundTask;
  }

  deleteTask(taskId) {
    const newTasks = [];

    for (let task of this.tasks) {
      if (task.id !== taskId) {
        newTasks.push(task);
      }
    }

    this.tasks = newTasks;
  }

  // Dibuja la lista (respetando el filtro) y actualiza el resumen
  render() {
    // en las pruebas con Node no hay document
    if (typeof document === 'undefined') {
      return;
    }
    const tasksList = document.querySelector('#tasksList');
    const emptyMessage = document.querySelector('#emptyMessage');
    const taskCount = document.querySelector('#taskCount');

    const tasksHtmlList = [];
    const counts = { PORHACER: 0, ENPROGRESO: 0, DONE: 0 };

    for (let task of this.tasks) {
      if (task.status in counts) {
        counts[task.status]++;
      }

      if (this.filter === 'todas' || task.status === this.filter) {
        tasksHtmlList.push(
          createTaskHtml(task.id, task.name, task.description, task.dueDate, task.status)
        );
      }
    }

    tasksList.innerHTML = tasksHtmlList.join('');

    const total = this.tasks.length;
    const visible = tasksHtmlList.length;

    if (total === 0) {
      emptyMessage.textContent = 'Todavía no tienes tareas. Crea la primera con el formulario.';
    } else {
      emptyMessage.textContent = 'No hay tareas con este estado.';
    }
    emptyMessage.classList.toggle('d-none', visible > 0);

    taskCount.textContent = total === 0 ? '' : `Mostrando ${visible} de ${total}`;

    this.renderSummary(total, counts);
  }

  renderSummary(total, counts) {
    const percent = total === 0 ? 0 : Math.round((counts.DONE / total) * 100);

    document.querySelector('#statTotal').textContent = total;
    document.querySelector('#statPorHacer').textContent = counts.PORHACER;
    document.querySelector('#statEnProgreso').textContent = counts.ENPROGRESO;
    document.querySelector('#statDone').textContent = counts.DONE;

    const bar = document.querySelector('#progressBar');
    bar.style.width = percent + '%';
    bar.parentElement.setAttribute('aria-valuenow', percent);

    document.querySelector('#progressText').textContent = total === 0
      ? 'Todavía no hay tareas.'
      : `Avance general: ${percent}% de tus tareas están hechas.`;
  }

  // Guarda tasks y currentId. Devuelve false si el navegador no deja guardar.
  save() {
    try {
      const tasksJson = JSON.stringify(this.tasks);
      this.store.setItem('tasks' + this.keySuffix, tasksJson);

      const currentId = String(this.currentId);
      this.store.setItem('currentId' + this.keySuffix, currentId);
      return true;
    } catch (error) {
      console.warn('No se pudo guardar en el navegador:', error);
      return false;
    }
  }

  load() {
    try {
      const tasksJson = this.store.getItem('tasks' + this.keySuffix);
      if (tasksJson) {
        const savedTasks = JSON.parse(tasksJson);
        if (Array.isArray(savedTasks)) {
          this.tasks = savedTasks;
        }
      }

      const currentId = this.store.getItem('currentId' + this.keySuffix);
      if (currentId) {
        this.currentId = Number(currentId);
      }

      // el contador nunca debe quedar por debajo del id más alto
      for (let task of this.tasks) {
        if (task.id > this.currentId) {
          this.currentId = task.id;
        }
      }
    } catch (error) {
      console.warn('No se pudieron leer las tareas guardadas:', error);
      this.tasks = [];
      this.currentId = 0;
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TaskManager, createTaskHtml, formatDate, toDateString, getTodayString, escapeHtml,
    apiListarTareas, apiCrearTarea, apiActualizarTarea, apiEliminarTarea
  };
}
