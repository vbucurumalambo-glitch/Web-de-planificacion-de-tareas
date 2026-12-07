// extras.js: portada, buscador, temporizador, carta al azar, copia y música
const $ = (s) => document.querySelector(s);

// Portada
const cubierta = $('#cubierta');
const fondo = document.querySelectorAll('body > nav, body > header, body > main, body > footer');
function verPortada(ver) {
  if (!ver && !cubierta.hidden) {
    // caída por la madriguera antes de ocultar la portada
    cubierta.classList.add('cayendo');
    setTimeout(() => { cubierta.hidden = true; cubierta.classList.remove('cayendo'); }, 800);
  } else {
    cubierta.hidden = !ver;
  }
  fondo.forEach((el) => { el.inert = ver; });
  document.body.style.overflow = ver ? 'hidden' : '';
}
verPortada(!usuarioActual() && !sessionStorage.getItem('invitado'));
document.querySelectorAll('[data-invitado]').forEach((b) => b.addEventListener('click', () => {
  sessionStorage.setItem('invitado', '1');
  verPortada(false);
}));
$('#modalCuenta').addEventListener('hidden.bs.modal', () => {
  if (usuarioActual()) verPortada(false);
});
$('#cerrarSesionBtn').addEventListener('click', () => {
  sessionStorage.removeItem('invitado');
  verPortada(true);
});

// Buscador
const buscador = $('#buscador');
function buscar() {
  const q = buscador.value.trim().toLowerCase();
  document.querySelectorAll('#tasksList > li').forEach((li) => {
    const texto = li.querySelector('.task-name').textContent + ' ' + li.querySelector('.card-text').textContent;
    li.classList.toggle('d-none', !texto.toLowerCase().includes(q));
  });
}
buscador.addEventListener('input', buscar);
new MutationObserver(buscar).observe($('#tasksList'), { childList: true });

// Lluvia de naipes al terminar una tarea
document.addEventListener('click', (e) => {
  if (!e.target.matches('.done-button') || e.target.textContent !== 'Mark As Done') return;
  for (let i = 0; i < 18; i++) {
    const n = document.createElement('span');
    n.className = 'naipe';
    n.textContent = '♥♠♦♣'[i % 4];
    n.style.left = Math.random() * 90 + 'vw';
    n.style.color = i % 2 ? '#222' : '#c1121f';
    n.style.animationDelay = Math.random() * 0.5 + 's';
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 2300);
  }
}, true);

// Temporizador de 25 minutos
let restante = 25 * 60;
let fin = 0;
let intervalo = null;
const pintar = () => {
  $('#reloj-te').textContent = String(Math.floor(restante / 60)).padStart(2, '0') + ':' + String(restante % 60).padStart(2, '0');
};
function parar() {
  clearInterval(intervalo);
  intervalo = null;
  $('#teBtn').textContent = 'Empezar';
}
$('#teBtn').addEventListener('click', () => {
  if (intervalo) return parar();
  if (!restante) restante = 25 * 60;
  fin = Date.now() + restante * 1000;
  $('#teBtn').textContent = 'Pausar';
  intervalo = setInterval(() => {
    restante = Math.max(0, Math.round((fin - Date.now()) / 1000));
    pintar();
    if (!restante) {
      parar();
      showToast('¡Hora del té! Descansa cinco minutos.');
    }
  }, 500);
});
$('#teReiniciar').addEventListener('click', () => { parar(); restante = 25 * 60; pintar(); });

// Carta al azar
$('#cartaBtn').addEventListener('click', () => {
  const pendientes = taskManager.tasks.filter((t) => t.status !== 'DONE');
  const t = pendientes[Math.floor(Math.random() * pendientes.length)];
  $('#cartaTexto').textContent = t ? 'La Reina ordena: ' + t.name : 'No hay pendientes. ¡Salvaste tu cabeza!';
});

// Copia de seguridad
$('#copiaBtn').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(taskManager.tasks, null, 2)], { type: 'application/json' }));
  a.download = 'mis-tareas.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// Spotify
function ponerSpotify(enlace) {
  const m = enlace.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|artist)\/([A-Za-z0-9]+)/);
  if (!m) return false;
  const marco = document.createElement('iframe');
  marco.src = `https://open.spotify.com/embed/${m[1]}/${m[2]}`;
  marco.height = 152;
  marco.title = 'Reproductor de Spotify';
  marco.allow = 'autoplay; encrypted-media';
  $('#spotifyMarco').replaceChildren(marco);
  localStorage.setItem('spotify', enlace);
  return true;
}
$('#spotifyBtn').addEventListener('click', () => {
  if (!ponerSpotify($('#spotifyEnlace').value)) showToast('Pega un enlace de open.spotify.com', 'warning');
});
ponerSpotify(localStorage.getItem('spotify') || '');

// Varias canciones del dispositivo, una tras otra
let turno = 0;
$('#archivoMusica').addEventListener('change', () => { turno = 0; });
$('#audioPropio').addEventListener('ended', () => {
  const lista = $('#archivoMusica').files;
  if (lista.length < 2) return;
  turno = (turno + 1) % lista.length;
  const audio = $('#audioPropio');
  URL.revokeObjectURL(audio.src);
  audio.src = URL.createObjectURL(lista[turno]);
  $('#nombrePista').textContent = 'Reproduciendo: ' + lista[turno].name;
  audio.play();
});

// Elegir el mundo (tema) desde la portada
const mundos = document.querySelectorAll('[data-elegir]');
const marcarMundo = () => mundos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.elegir === document.body.dataset.tema)));
mundos.forEach((b) => b.addEventListener('click', () => {
  temaSelect.value = b.dataset.elegir;
  temaSelect.dispatchEvent(new Event('change'));
}));
new MutationObserver(marcarMundo).observe(document.body, { attributes: true, attributeFilter: ['data-tema'] });
marcarMundo();

// Poción: encoge o agranda las tareas
$('#pocionBtn').addEventListener('click', (e) => {
  const chicas = $('#tasksList').classList.toggle('encogidas');
  e.target.setAttribute('aria-pressed', String(chicas));
  e.target.textContent = chicas ? 'Cómeme: agrandar tareas' : 'Bébeme: encoger tareas';
});
