/* ==========================================================
   Planificador de Tareas · usuarios.js
   Cuentas de usuario y temas de color.
   Todo se guarda en LocalStorage de este navegador (no hay servidor),
   así que sirve para la demo pero no es un inicio de sesión real.
   ========================================================== */

const NOMBRES_TEMA = {
  madriguera: 'Madriguera',
  rosas: 'Té de rosas',
  sombrerero: 'Medianoche del Sombrerero',
  reina: 'Reina de Corazones',
  gato: 'Bosque del Gato',
  luna: 'Biblioteca de la Luna'
};

const temaSelect = document.querySelector('#temaSelect');
const cuentaBtn = document.querySelector('#cuentaBtn');
const cuentaForm = document.querySelector('#cuentaForm');
const cuentaAlerta = document.querySelector('#cuentaAlerta');
const modalCuenta = document.querySelector('#modalCuenta');
let modoCuenta = 'ingresar'; // o 'crear'

/* ---------- Datos guardados ---------- */
function leerUsuarios() {
  try {
    return JSON.parse(localStorage.getItem('usuarios')) || [];
  } catch (error) {
    return [];
  }
}

function guardarUsuarios(lista) {
  localStorage.setItem('usuarios', JSON.stringify(lista));
}

function usuarioActual() {
  const id = Number(localStorage.getItem('sesionUsuario'));
  return leerUsuarios().find(u => u.id === id) || null;
}

/** Cada usuario guarda sus tareas con su propio sufijo; sin sesión se usan las claves normales. */
function sufijoDeSesion() {
  const usuario = usuarioActual();
  return usuario ? '_u' + usuario.id : '';
}

/* ---------- Contraseña: nunca se guarda tal cual ---------- */
async function hashear(clave, sal) {
  const texto = sal + clave;
  if (window.crypto && crypto.subtle) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let n = 0;
  for (const letra of texto) n = (n * 31 + letra.charCodeAt(0)) >>> 0;
  return 'simple-' + n;
}

/* ---------- Temas ---------- */
function aplicarTema(tema) {
  if (!NOMBRES_TEMA[tema]) tema = 'madriguera';
  document.body.dataset.tema = tema;
  temaSelect.value = tema;
  localStorage.setItem('tema', tema);
}

temaSelect.addEventListener('change', () => {
  aplicarTema(temaSelect.value);
  const usuario = usuarioActual();
  if (usuario) {
    const lista = leerUsuarios();
    lista.find(u => u.id === usuario.id).tema = temaSelect.value;
    guardarUsuarios(lista);
  }
  showToast('Tema: ' + NOMBRES_TEMA[temaSelect.value] + '');
});

/* ---------- Pantalla según la sesión ---------- */
function actualizarSesionEnPantalla() {
  const usuario = usuarioActual();
  cuentaBtn.textContent = usuario ? usuario.nombre : 'Entrar';
  document.querySelectorAll('.solo-visitante').forEach(el => el.classList.toggle('d-none', !!usuario));
  document.querySelectorAll('.solo-sesion').forEach(el => el.classList.toggle('d-none', !usuario));
  document.querySelector('.hero-kicker').textContent = usuario
    ? 'Madriguera de ' + usuario.nombre
    : 'Tu madriguera de ideas';
}

function recargarTareas() {
  taskManager.keySuffix = sufijoDeSesion();
  taskManager.tasks = [];
  taskManager.currentId = 0;
  taskManager.load();
  if (!hasSavedTasks()) {
    addSampleTasks();
    taskManager.save();
  }
  taskManager.render();
  actualizarSesionEnPantalla();
}

function mostrarVista() {
  const usuario = usuarioActual();
  const crear = modoCuenta === 'crear';
  cuentaForm.classList.toggle('d-none', !!usuario);
  document.querySelector('#vistaPerfil').classList.toggle('d-none', !usuario);
  document.querySelector('#cuentaTitulo').textContent = usuario
    ? 'Hola, ' + usuario.nombre
    : (crear ? 'Crea tu cuenta' : 'Entra a la madriguera');
  document.querySelector('#grupoNombre').classList.toggle('d-none', !crear);
  document.querySelector('#cuentaEnviar').textContent = crear ? 'Crear cuenta' : 'Entrar';
  document.querySelector('#cuentaCambiar').textContent = crear
    ? '¿Ya tienes cuenta? Entra aquí'
    : '¿Aún no tienes cuenta? Créala';
  document.querySelector('#cuentaClave').autocomplete = crear ? 'new-password' : 'current-password';
  if (usuario) document.querySelector('#perfilCorreo').textContent = usuario.correo;
  cuentaAlerta.classList.add('d-none');
}

function mostrarErrorCuenta(mensaje) {
  cuentaAlerta.textContent = mensaje;
  cuentaAlerta.classList.remove('d-none');
  playChime('error');
}

// los botones de la portada dicen si quieren iniciar sesión o crear cuenta
document.querySelectorAll('[data-cuenta-modo]').forEach(boton => {
  boton.addEventListener('click', () => { modoCuenta = boton.dataset.cuentaModo; });
});

modalCuenta.addEventListener('show.bs.modal', mostrarVista);

document.querySelector('#cuentaCambiar').addEventListener('click', () => {
  modoCuenta = modoCuenta === 'crear' ? 'ingresar' : 'crear';
  mostrarVista();
});

/* ---------- Crear cuenta e iniciar sesión ---------- */
cuentaForm.addEventListener('submit', async evento => {
  evento.preventDefault();
  const nombre = document.querySelector('#cuentaNombre').value.trim();
  const correo = document.querySelector('#cuentaCorreo').value.trim().toLowerCase();
  const clave = document.querySelector('#cuentaClave').value;
  const lista = leerUsuarios();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return mostrarErrorCuenta('Ese correo parece un acertijo del Sombrerero. Revisa que esté bien escrito.');
  }
  if (clave.length < 6) {
    return mostrarErrorCuenta('La contraseña necesita al menos 6 caracteres.');
  }

  let usuario;
  if (modoCuenta === 'crear') {
    if (nombre.length < 2) return mostrarErrorCuenta('Escribe tu nombre (mínimo 2 letras).');
    if (lista.some(u => u.correo === correo)) {
      return mostrarErrorCuenta('Ese correo ya tiene cuenta. Prueba entrando con él.');
    }
    const sal = String(Date.now()) + Math.random().toString(36).slice(2);
    usuario = { id: Date.now(), nombre, correo, sal, hash: await hashear(clave, sal), tema: temaSelect.value };
    lista.push(usuario);
    guardarUsuarios(lista);
  } else {
    usuario = lista.find(u => u.correo === correo);
    if (!usuario || usuario.hash !== await hashear(clave, usuario.sal)) {
      return mostrarErrorCuenta('Correo o contraseña incorrectos. ¡Cuidado con la Reina de Corazones!');
    }
  }

  localStorage.setItem('sesionUsuario', usuario.id);
  aplicarTema(usuario.tema);
  cuentaForm.reset();
  bootstrap.Modal.getInstance(modalCuenta).hide();
  recargarTareas();
  playChime('success');
  showToast('¡Bienvenido a la madriguera, ' + usuario.nombre + '!');
});

document.querySelector('#cerrarSesionBtn').addEventListener('click', () => {
  localStorage.removeItem('sesionUsuario');
  modoCuenta = 'ingresar';
  bootstrap.Modal.getInstance(modalCuenta).hide();
  recargarTareas();
  showToast('Sesión cerrada. ¡Hasta la próxima aventura!');
});

/* ---------- Al abrir la página ---------- */
aplicarTema(usuarioActual() ? usuarioActual().tema : localStorage.getItem('tema'));
actualizarSesionEnPantalla();
