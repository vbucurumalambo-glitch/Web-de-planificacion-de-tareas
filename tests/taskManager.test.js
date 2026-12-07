// Pruebas unitarias de TaskManager y de las funciones de apoyo.
(function () {
  // En Node se importa el archivo; en el navegador las funciones ya son globales
  const lib = typeof module !== 'undefined'
    ? require('../js/taskManager.js')
    : { TaskManager: TaskManager, createTaskHtml: createTaskHtml, formatDate: formatDate };

  // localStorage de mentiras, para que las pruebas no toquen tus tareas reales
  class FakeStorage {
    constructor() { this.datos = {}; }
    getItem(clave) { return clave in this.datos ? this.datos[clave] : null; }
    setItem(clave, valor) { this.datos[clave] = String(valor); }
  }

  class StorageLleno {
    getItem() { return null; }
    setItem() { throw new Error('cuota excedida'); }
  }

  let storage;
  let manager;

  describe('TaskManager: constructor', () => {
    it('empieza con tasks vacío, currentId en 0 y filtro "todas"', () => {
      const m = new lib.TaskManager(0, new FakeStorage());
      expect(m.tasks).toEqual([]);
      expect(m.currentId).toBe(0);
      expect(m.filter).toBe('todas');
    });

    it('acepta un currentId inicial', () => {
      expect(new lib.TaskManager(7, new FakeStorage()).currentId).toBe(7);
    });
  });

  describe('TaskManager: addTask', () => {
    beforeEach(() => { manager = new lib.TaskManager(0, new FakeStorage()); });

    it('registra la tarea con sus datos', () => {
      manager.addTask('Sacar la basura', 'Al frente de la casa', '2026-12-20', 'ENPROGRESO');
      expect(manager.tasks).toHaveLength(1);
      expect(manager.tasks[0].name).toBe('Sacar la basura');
      expect(manager.tasks[0].status).toBe('ENPROGRESO');
    });

    it('sin estado, la tarea empieza como PORHACER', () => {
      manager.addTask('Hacer de cenar', 'Cena familiar', '2026-12-20');
      expect(manager.tasks[0].status).toBe('PORHACER');
    });

    it('asigna ids consecutivos y distintos', () => {
      manager.addTask('A', 'a', '2026-12-20');
      manager.addTask('B', 'b', '2026-12-21');
      expect(manager.tasks[0].id).toBe(1);
      expect(manager.tasks[1].id).toBe(2);
      expect(manager.currentId).toBe(2);
    });
  });

  describe('TaskManager: getTaskById', () => {
    beforeEach(() => {
      manager = new lib.TaskManager(0, new FakeStorage());
      manager.addTask('Uno', 'primera', '2026-12-20');
      manager.addTask('Dos', 'segunda', '2026-12-21');
    });

    it('devuelve la tarea que coincide con el id', () => {
      expect(manager.getTaskById(2).name).toBe('Dos');
    });

    it('devuelve undefined si el id no existe', () => {
      expect(manager.getTaskById(99)).toBeUndefined();
    });

    it('cambiar el status de la tarea encontrada solo afecta a esa tarea', () => {
      manager.getTaskById(1).status = 'DONE';
      expect(manager.tasks[0].status).toBe('DONE');
      expect(manager.tasks[1].status).toBe('PORHACER');
    });
  });

  describe('TaskManager: deleteTask', () => {
    beforeEach(() => {
      manager = new lib.TaskManager(0, new FakeStorage());
      manager.addTask('Uno', 'primera', '2026-12-20');
      manager.addTask('Dos', 'segunda', '2026-12-21');
      manager.addTask('Tres', 'tercera', '2026-12-22');
    });

    it('elimina solo la tarea indicada', () => {
      manager.deleteTask(2);
      expect(manager.tasks).toHaveLength(2);
      expect(manager.tasks[0].id).toBe(1);
      expect(manager.tasks[1].id).toBe(3);
    });

    it('no cambia nada si el id no existe', () => {
      manager.deleteTask(50);
      expect(manager.tasks).toHaveLength(3);
    });

    it('no reutiliza ids después de eliminar', () => {
      manager.deleteTask(3);
      manager.addTask('Cuatro', 'cuarta', '2026-12-23');
      expect(manager.tasks[manager.tasks.length - 1].id).toBe(4);
    });
  });

  describe('TaskManager: save y load', () => {
    beforeEach(() => { storage = new FakeStorage(); });

    it('save guarda tasks como JSON y currentId como texto', () => {
      const m = new lib.TaskManager(0, storage);
      m.addTask('Guardar', 'probar save', '2026-12-20');
      expect(m.save()).toBe(true);
      expect(storage.getItem('tasks')).toBe(JSON.stringify(m.tasks));
      expect(storage.getItem('currentId')).toBe('1');
    });

    it('save devuelve false si el navegador no deja guardar', () => {
      const m = new lib.TaskManager(0, new StorageLleno());
      expect(m.save()).toBe(false);
    });

    it('load recupera las tareas y currentId como número', () => {
      const original = new lib.TaskManager(0, storage);
      original.addTask('Uno', 'primera', '2026-12-20');
      original.addTask('Dos', 'segunda', '2026-12-21');
      original.save();

      const recargado = new lib.TaskManager(0, storage);
      recargado.load();
      expect(recargado.tasks).toEqual(original.tasks);
      expect(recargado.currentId).toBe(2);
    });

    it('después de load, la numeración continúa', () => {
      const original = new lib.TaskManager(0, storage);
      original.addTask('Uno', 'primera', '2026-12-20');
      original.save();

      const recargado = new lib.TaskManager(0, storage);
      recargado.load();
      recargado.addTask('Dos', 'segunda', '2026-12-21');
      expect(recargado.tasks[1].id).toBe(2);
    });

    it('conserva el estado DONE al recargar', () => {
      const original = new lib.TaskManager(0, storage);
      original.addTask('Uno', 'primera', '2026-12-20');
      original.getTaskById(1).status = 'DONE';
      original.save();

      const recargado = new lib.TaskManager(0, storage);
      recargado.load();
      expect(recargado.getTaskById(1).status).toBe('DONE');
    });

    it('con el almacenamiento vacío no cambia nada', () => {
      const m = new lib.TaskManager(0, storage);
      m.load();
      expect(m.tasks).toEqual([]);
      expect(m.currentId).toBe(0);
    });

    it('si el JSON está dañado deja todo en cero sin romperse', () => {
      storage.setItem('tasks', '{esto no es json');
      const m = new lib.TaskManager(0, storage);
      m.load();
      expect(m.tasks).toEqual([]);
      expect(m.currentId).toBe(0);
    });

    it('el currentId nunca queda por debajo del id más alto', () => {
      storage.setItem('tasks', JSON.stringify([{ id: 9, name: 'x', description: 'y', dueDate: '2026-12-20', status: 'PORHACER' }]));
      storage.setItem('currentId', '3');
      const m = new lib.TaskManager(0, storage);
      m.load();
      expect(m.currentId).toBe(9);
    });

    it('cada usuario guarda sus tareas con su propio sufijo', () => {
      const a = new lib.TaskManager(0, storage);
      a.keySuffix = '_u1';
      a.addTask('De Ana', 'solo suya', '2026-12-20');
      a.save();

      const b = new lib.TaskManager(0, storage);
      b.keySuffix = '_u2';
      b.load();
      expect(b.tasks).toEqual([]);

      const a2 = new lib.TaskManager(0, storage);
      a2.keySuffix = '_u1';
      a2.load();
      expect(a2.tasks).toHaveLength(1);
    });
  });

  describe('createTaskHtml', () => {
    it('incluye el data-task-id y los dos botones con sus clases', () => {
      const html = lib.createTaskHtml(5, 'Estudiar', 'Repasar JS', '2099-01-10', 'PORHACER');
      expect(html).toContain('data-task-id="5"');
      expect(html).toContain('done-button');
      expect(html).toContain('delete-button');
      expect(html).toContain('Mark As Done');
    });

    it('en una tarea hecha el botón pasa a "Desmarcar"', () => {
      const html = lib.createTaskHtml(1, 'Estudiar', 'Repasar JS', '2099-01-10', 'DONE');
      expect(html).toContain('Desmarcar');
      expect(html).toContain('task-DONE');
    });

    it('escapa el HTML que escribe la persona', () => {
      const html = lib.createTaskHtml(1, '<b>hola</b>', '<script>x</script>', '2099-01-10', 'PORHACER');
      expect(html).not.toContain('<b>hola</b>');
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;b&gt;');
    });

    it('marca como vencida una tarea pendiente con fecha pasada', () => {
      expect(lib.createTaskHtml(1, 'Vieja', 'ya pasó', '2000-01-01', 'PORHACER')).toContain('Vencida');
    });

    it('una tarea hecha no se marca como vencida', () => {
      expect(lib.createTaskHtml(1, 'Vieja', 'ya pasó', '2000-01-01', 'DONE')).not.toContain('Vencida');
    });
  });

  describe('formatDate', () => {
    it('muestra el día y el año sin correrse por la zona horaria', () => {
      const texto = lib.formatDate('2026-12-10');
      expect(texto).toContain('10');
      expect(texto).toContain('2026');
    });
  });
})();
