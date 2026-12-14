// juegos.js
// Cuestionario de la Oruga, juegos de creatividad y visual board con poderes.

// ---------- Cuestionario de la Oruga ----------
// Lo pendiente se vuelve una tarea de verdad; lo que quieres realizar va al board.
const orugaPregunta = document.querySelector('#orugaPregunta');
const orugaCampo = document.querySelector('#orugaCampo');
const orugaError = document.querySelector('#orugaError');
const orugaSigue = document.querySelector('#orugaSigue');
const orugaPaso = document.querySelector('#orugaPaso');

const preguntasOruga = [
  { clave: 'pendiente', texto: '¿Quién eres tú… y qué tienes pendiente?', tipo: 'texto' },
  { clave: 'detalle', texto: 'Cuéntame un poco más: ¿qué hay que hacer exactamente?', tipo: 'texto' },
  { clave: 'fecha', texto: '¿Para cuándo lo tienes que entregar?', tipo: 'fecha' },
  { clave: 'deseo', texto: 'Ahora lo bonito: ¿qué quieres realizar este año?', tipo: 'texto' }
];
let pasoOruga = 0;
let respuestas = {};

function pintarOruga() {
  orugaError.textContent = '';
  if (pasoOruga >= preguntasOruga.length) {
    orugaPregunta.textContent = 'Listo. Tu pendiente ya está en la lista y tu deseo quedó pegado en el board.';
    orugaCampo.innerHTML = '<a href="#mis-tareas" class="btn btn-sm btn-wine-outline me-1">Ver mis tareas</a><a href="#board" class="btn btn-sm btn-wine-outline">Ver el board</a>';
    orugaSigue.hidden = true;
    orugaPaso.textContent = '';
    return;
  }
  const pregunta = preguntasOruga[pasoOruga];
  orugaSigue.hidden = false;
  orugaPregunta.textContent = pregunta.texto;
  orugaCampo.innerHTML = pregunta.tipo === 'fecha'
    ? `<input type="date" id="orugaResp" class="form-control" min="${getTodayString()}" max="${getMaxDateString()}">`
    : '<textarea id="orugaResp" class="form-control" rows="2"></textarea>';
  orugaPaso.textContent = `Pregunta ${pasoOruga + 1} de ${preguntasOruga.length}`;
  if (pasoOruga > 0) document.querySelector('#orugaResp').focus();
}

// Enter responde; Shift + Enter hace salto de línea
orugaCampo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    orugaSigue.click();
  }
});

orugaSigue.addEventListener('click', () => {
  const valor = document.querySelector('#orugaResp').value.trim();
  if (!valor) {
    orugaError.textContent = 'La Oruga sigue esperando tu respuesta.';
    return;
  }
  const clave = preguntasOruga[pasoOruga].clave;

  // la fecha pasa por la misma validación del formulario
  if (clave === 'fecha') {
    const revision = validFormFieldInput({ name: respuestas.pendiente, description: respuestas.detalle, date: valor, status: 'PORHACER' });
    if (!revision.valid) {
      orugaError.textContent = revision.errors[0].message;
      return;
    }
    taskManager.addTask(respuestas.pendiente, respuestas.detalle, valor, 'PORHACER');
    warnIfNotSaved(taskManager.save());
    setFilter('todas');
    playChime('success');
    showToast('La Oruga agregó «' + respuestas.pendiente + '» a tus tareas.');
  }

  if (clave === 'deseo') {
    agregarPieza({ tipo: 'nota', texto: valor });
  }

  respuestas[clave] = valor;
  pasoOruga++;
  pintarOruga();
});

document.querySelector('#orugaOtra').addEventListener('click', () => {
  pasoOruga = 0;
  respuestas = {};
  pintarOruga();
});

// ---------- La botella de los retos ----------
const retos = [
  'Dibuja tu pendiente más feo como si fuera un monstruo y ponle nombre.',
  'Escribe cinco títulos para un proyecto que todavía no existe.',
  'Rediseña el botón de tu app favorita usando solo tres colores.',
  'Cuenta tu día como si fueras el Conejo Blanco llegando tarde.',
  'Haz una lista de seis cosas imposibles antes del desayuno.',
  'Explica tu proyecto de la U en veinte palabras.',
  'Elige una canción y diseña en papel la portada de su álbum.',
  'Inventa una regla absurda para el país de las maravillas de tu código.',
  'Escríbele una carta corta a tu yo de dentro de un año.',
  'Dibuja tu escritorio ideal sin levantar el lápiz.'
];
let ultimoReto = -1;
document.querySelector('#botella').addEventListener('click', (e) => {
  let n;
  do { n = Math.floor(Math.random() * retos.length); } while (n === ultimoReto);
  ultimoReto = n;
  e.currentTarget.style.setProperty('--nivel', (20 + Math.random() * 65) + '%');
  document.querySelector('#reto').textContent = retos[n];
});

// ---------- Tres naipes ----------
const palabras = ['reloj', 'té', 'llave', 'espejo', 'gato', 'sombrero', 'jardín', 'reina', 'sueño', 'puerta', 'rosa', 'laberinto', 'pastel', 'luna', 'libro', 'música', 'conejo', 'tinta'];
function sacarNaipes() {
  const mezcla = [...palabras].sort(() => Math.random() - 0.5).slice(0, 3);
  document.querySelector('#mazo').innerHTML = mezcla.map((p, i) =>
    `<div class="naipe-idea" style="--giro:${(i - 1) * 6}deg"><b>${'♠♥♦♣'[Math.floor(Math.random() * 4)]}</b>${p}</div>`
  ).join('');
}
document.querySelector('#barajaBtn').addEventListener('click', sacarNaipes);
document.querySelector('#ideaBtn').addEventListener('click', () => {
  const idea = document.querySelector('#ideaNaipes');
  if (!idea.value.trim()) {
    idea.placeholder = 'Primero escribe tu idea con las tres palabras';
    idea.focus();
    return;
  }
  agregarPieza({ tipo: 'nota', texto: idea.value.trim() });
  idea.value = '';
  document.querySelector('#board').scrollIntoView({ block: 'center' });
});

// ---------- Visual board ----------
// Cada usuario tiene su propio board, igual que sus tareas.
const board = document.querySelector('#board');
let piezas = [];
let elegida = null;
let ultimaCortada = null; // por si la Reina se equivoca

const claveBoard = () => 'board' + sufijoDeSesion();

function guardarBoard() {
  try {
    localStorage.setItem(claveBoard(), JSON.stringify(piezas));
  } catch (error) {
    showToast('El board está muy lleno para guardarse. Quita alguna imagen.', 'warning');
  }
}

function cargarBoard() {
  try {
    piezas = JSON.parse(localStorage.getItem(claveBoard())) || [];
  } catch (error) {
    piezas = [];
  }
  elegida = null;
  ultimaCortada = null;
  pintarBoard();
}

function agregarPieza(datos) {
  piezas.push(Object.assign({
    id: Date.now(),
    x: 20 + Math.random() * Math.max(10, board.clientWidth - 220),
    y: 20 + Math.random() * 260,
    escala: 1,
    giro: Math.round(Math.random() * 8 - 4),
    oculta: false
  }, datos));
  elegida = piezas[piezas.length - 1].id;
  guardarBoard();
  pintarBoard();
}

function pintarBoard() {
  board.querySelectorAll('.pieza').forEach((p) => p.remove());
  document.querySelector('#boardVacio').hidden = piezas.length > 0;

  for (const p of piezas) {
    const el = document.createElement('div');
    el.className = 'pieza' + (p.tipo === 'img' ? ' pieza-foto' : '');
    el.classList.toggle('elegida', p.id === elegida);
    el.classList.toggle('cheshire', p.oculta);
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', p.tipo === 'nota' ? 'Nota: ' + p.texto : (p.tipo === 'pin' ? 'Pin de Pinterest' : 'Imagen del board'));
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    el.style.transform = `rotate(${p.giro}deg) scale(${p.escala})`;

    if (p.tipo === 'img') {
      const img = new Image();
      img.referrerPolicy = 'no-referrer'; // Pinterest bloquea algunas imágenes si se envía de dónde vienen
      img.src = p.src;
      img.alt = 'Imagen de mi board';
      img.draggable = false;
      img.onerror = () => { el.textContent = 'Esta imagen ya no está disponible. Quítala con la Reina.'; };
      el.appendChild(img);
    } else if (p.tipo === 'pin') {
      // el pin se ve con el reproductor oficial de Pinterest; la franja de arriba sirve para arrastrarlo
      el.classList.add('pieza-pin');
      const marco = document.createElement('iframe');
      marco.src = 'https://assets.pinterest.com/ext/embed.html?id=' + p.pinId;
      marco.title = 'Pin de Pinterest';
      marco.loading = 'lazy';
      marco.setAttribute('scrolling', 'no');
      el.appendChild(marco);
    } else {
      el.textContent = p.texto;
    }

    el.addEventListener('focus', () => elegir(p.id));
    el.addEventListener('keydown', (e) => moverConTeclado(e, p, el));
    moverConMouse(el, p);
    board.appendChild(el);
  }
  actualizarPoderes();
}

// Con las flechas se mueve la pieza, con + y - cambia de tamaño y con Supr se elimina
function moverConTeclado(e, p, el) {
  const paso = e.shiftKey ? 40 : 10;
  const movimientos = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] };
  if (movimientos[e.key]) {
    e.preventDefault();
    p.x = Math.min(Math.max(0, p.x + movimientos[e.key][0]), board.clientWidth - 60);
    p.y = Math.min(Math.max(0, p.y + movimientos[e.key][1]), board.clientHeight - 40);
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    guardarBoard();
  } else if (e.key === '+' || e.key === '-') {
    document.querySelector(`[data-poder="${e.key === '+' ? 'crecer' : 'encoger'}"]`).click();
    board.querySelectorAll('.pieza')[piezas.indexOf(p)]?.focus();
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    document.querySelector('[data-poder="reina"]').click();
  }
}

function elegir(id) {
  elegida = id;
  board.querySelectorAll('.pieza').forEach((el, i) => el.classList.toggle('elegida', piezas[i].id === id));
  actualizarPoderes();
}

// los poderes de una pieza solo se pueden usar si hay una elegida
function actualizarPoderes() {
  const hayElegida = piezas.some((p) => p.id === elegida);
  document.querySelectorAll('[data-poder]').forEach((b) => {
    if (b.dataset.poder !== 'sombrero') b.disabled = !hayElegida;
  });
  document.querySelector('[data-poder="sombrero"]').disabled = piezas.length < 2;
  document.querySelector('#recuperarBtn').hidden = !ultimaCortada;
  const p = piezas.find((x) => x.id === elegida);
  document.querySelector('[data-poder="gato"]').textContent = p && p.oculta ? 'Gato: hacer aparecer' : 'Gato: desvanecer';
}

function moverConMouse(el, p) {
  el.addEventListener('pointerdown', (e) => {
    elegir(p.id);
    el.setPointerCapture(e.pointerId);
    const inicioX = e.clientX - p.x;
    const inicioY = e.clientY - p.y;

    const mover = (m) => {
      p.x = Math.min(Math.max(0, m.clientX - inicioX), board.clientWidth - 60);
      p.y = Math.min(Math.max(0, m.clientY - inicioY), board.clientHeight - 40);
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
    };
    const soltar = () => {
      el.removeEventListener('pointermove', mover);
      el.removeEventListener('pointerup', soltar);
      guardarBoard();
    };
    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerup', soltar);
  });
}

// Los poderes
document.querySelectorAll('[data-poder]').forEach((boton) => boton.addEventListener('click', () => {
  const poder = boton.dataset.poder;

  if (poder === 'sombrero') {
    // el Sombrerero cambia todo de puesto, como en la mesa del té
    piezas.forEach((p) => {
      p.x = Math.random() * Math.max(10, board.clientWidth - 200);
      p.y = Math.random() * (board.clientHeight - 140);
      p.giro = Math.round(Math.random() * 16 - 8);
    });
    guardarBoard();
    pintarBoard();
    return;
  }

  const p = piezas.find((x) => x.id === elegida);
  if (!p) {
    showToast('Primero toca una pieza del board.', 'info');
    return;
  }

  if (poder === 'crecer') p.escala = Math.min(1.8, +(p.escala + 0.2).toFixed(1));
  if (poder === 'encoger') p.escala = Math.max(0.5, +(p.escala - 0.2).toFixed(1));
  if (poder === 'gato') p.oculta = !p.oculta;
  if (poder === 'reina') {
    piezas = piezas.filter((x) => x.id !== p.id);
    ultimaCortada = p;
    elegida = null;
    playChime('error');
    showToast('¡Que le corten la cabeza! Si fue sin querer, usa «Recuperar».', 'info');
  }
  guardarBoard();
  pintarBoard();
}));

document.querySelector('#recuperarBtn').addEventListener('click', () => {
  if (!ultimaCortada) return;
  piezas.push(ultimaCortada);
  elegida = ultimaCortada.id;
  ultimaCortada = null;
  guardarBoard();
  pintarBoard();
});

// tocar el fondo del board suelta la pieza elegida
board.addEventListener('pointerdown', (e) => {
  if (e.target === board) {
    elegida = null;
    pintarBoard();
  }
});

// si la pantalla se achica, ninguna pieza queda por fuera
window.addEventListener('resize', () => {
  piezas.forEach((p) => { p.x = Math.min(p.x, Math.max(0, board.clientWidth - 120)); });
  pintarBoard();
});

document.querySelector('#notaBtn').addEventListener('click', () => {
  const nota = document.querySelector('#notaBoard');
  if (!nota.value.trim()) {
    nota.focus();
    return;
  }
  agregarPieza({ tipo: 'nota', texto: nota.value.trim() });
  nota.value = '';
});
document.querySelector('#notaBoard').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.querySelector('#notaBtn').click();
});

// ---------- Pinterest ----------
const pinEnlace = document.querySelector('#pinEnlace');
const pinError = document.querySelector('#pinError');

function esImagen(enlace) {
  return /^https?:\/\/\S+\.(jpe?g|png|gif|webp|avif)(\?\S*)?$/i.test(enlace) || /^https:\/\/i\.pinimg\.com\//i.test(enlace);
}

// Devuelve lo que se puede poner en el board, o un mensaje si el enlace no sirve
function leerEnlace(texto) {
  const enlace = texto.trim();
  const pin = enlace.match(/pinterest\.[a-z.]+\/pin\/(?:[\w-]*--)?(\d+)/i);
  if (pin) return { tipo: 'pin', pinId: pin[1] };
  if (esImagen(enlace)) return { tipo: 'img', src: enlace };
  if (/pin\.it\//i.test(enlace)) {
    return { error: 'Los enlaces cortos pin.it no se pueden leer. Ábrelo y copia el enlace completo de la barra del navegador.' };
  }
  if (/pinterest\./i.test(enlace)) {
    return { error: 'Ese enlace es de un tablero o una búsqueda. Abre un solo pin y copia su enlace.' };
  }
  return { error: 'Pega el enlace de un pin (pinterest.com/pin/...) o la dirección de una imagen.' };
}

document.querySelector('#pinBtn').addEventListener('click', () => {
  if (!pinEnlace.value.trim()) {
    pinError.textContent = 'Primero pega un enlace.';
    pinEnlace.focus();
    return;
  }
  const resultado = leerEnlace(pinEnlace.value);
  if (resultado.error) {
    pinError.textContent = resultado.error;
    return;
  }
  pinError.textContent = '';
  agregarPieza(resultado);
  pinEnlace.value = '';
  showToast(resultado.tipo === 'pin' ? 'Pin agregado al board.' : 'Imagen agregada al board.');
});
pinEnlace.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.querySelector('#pinBtn').click();
});
pinEnlace.addEventListener('input', () => { pinError.textContent = ''; });

// abre Pinterest con lo que tengas escrito en la nota, o con una búsqueda de Alicia
document.querySelector('#pinBuscarBtn').addEventListener('click', () => {
  const tema = document.querySelector('#notaBoard').value.trim() || 'alicia en el país de las maravillas aesthetic';
  window.open('https://www.pinterest.com/search/pins/?q=' + encodeURIComponent(tema), '_blank', 'noopener');
});

// ---------- Tablero de inspiración de Pinterest ----------
// Usa el widget oficial de Pinterest (pinit.js) para mostrar un tablero o un perfil público.
const tableroEnlace = document.querySelector('#tableroEnlace');
const tableroError = document.querySelector('#tableroError');
const tableroMarco = document.querySelector('#tableroMarco');
const claveTablero = () => 'tableroPinterest' + sufijoDeSesion();

function leerTablero(texto) {
  const m = texto.trim().match(/^https?:\/\/(?:[a-z]{2,3}\.|www\.)?pinterest\.[a-z.]+\/([^/?#]+)\/?([^/?#]*)\/?/i);
  if (!m || ['pin', 'search', 'ideas', 'today'].includes(m[1].toLowerCase())) return null;
  return {
    tipo: m[2] ? 'embedBoard' : 'embedUser',
    url: `https://www.pinterest.com/${m[1]}/${m[2] ? m[2] + '/' : ''}`
  };
}

function cargarWidgetPinterest() {
  if (window.PinUtils) {
    window.PinUtils.build();
    return;
  }
  if (document.querySelector('#pinitScript')) return;
  const script = document.createElement('script');
  script.id = 'pinitScript';
  script.async = true;
  script.src = 'https://assets.pinterest.com/js/pinit.js';
  script.onerror = () => { tableroError.textContent = 'No se pudo conectar con Pinterest. Revisa tu internet.'; };
  document.body.appendChild(script);
}

function mostrarTablero(tablero) {
  tableroMarco.innerHTML = '';
  document.querySelector('#tableroQuitarBtn').classList.toggle('d-none', !tablero);
  if (!tablero) return;
  const enlace = document.createElement('a');
  enlace.dataset.pinDo = tablero.tipo;
  enlace.dataset.pinBoardWidth = String(Math.max(240, tableroMarco.clientWidth || 600));
  enlace.dataset.pinScaleHeight = '320';
  enlace.dataset.pinScaleWidth = '90';
  enlace.href = tablero.url;
  enlace.textContent = 'Cargando tu tablero de Pinterest…';
  tableroMarco.appendChild(enlace);
  cargarWidgetPinterest();
}

function cargarTablero() {
  let tablero = null;
  try { tablero = JSON.parse(localStorage.getItem(claveTablero())); } catch (error) { /* sin tablero */ }
  mostrarTablero(tablero);
}

document.querySelector('#tableroBtn').addEventListener('click', () => {
  const tablero = leerTablero(tableroEnlace.value);
  if (!tablero) {
    tableroError.textContent = /pin\.it/i.test(tableroEnlace.value)
      ? 'Los enlaces pin.it no se pueden leer. Abre tu tablero y copia el enlace de la barra del navegador.'
      : 'Pega el enlace de un tablero o de un perfil de Pinterest.';
    tableroEnlace.focus();
    return;
  }
  tableroError.textContent = '';
  tableroEnlace.value = '';
  try { localStorage.setItem(claveTablero(), JSON.stringify(tablero)); } catch (error) { /* se ve igual */ }
  mostrarTablero(tablero);
});
tableroEnlace.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.querySelector('#tableroBtn').click();
});
document.querySelector('#tableroQuitarBtn').addEventListener('click', () => {
  try { localStorage.removeItem(claveTablero()); } catch (error) { /* nada */ }
  mostrarTablero(null);
});

// Arrastrar una imagen (desde Pinterest o desde el computador) y soltarla en el board
board.addEventListener('dragover', (e) => {
  e.preventDefault();
  board.classList.add('soltando');
});
board.addEventListener('dragleave', () => board.classList.remove('soltando'));
board.addEventListener('drop', (e) => {
  e.preventDefault();
  board.classList.remove('soltando');
  const archivo = e.dataTransfer.files[0];
  if (archivo) return agregarFoto(archivo);
  const enlace = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
  const resultado = leerEnlace(enlace.split('\n')[0]);
  if (resultado.error) showToast('No pude leer esa imagen. Copia su dirección y pégala en el campo de Pinterest.', 'warning');
  else agregarPieza(resultado);
});

// Pegar una imagen copiada con Ctrl + V (si no estás escribiendo en un campo)
document.addEventListener('paste', (e) => {
  if (e.target.closest('input, textarea')) return;
  const imagen = [...e.clipboardData.items].find((item) => item.type.startsWith('image/'));
  if (imagen) agregarFoto(imagen.getAsFile());
});

// Las fotos se achican antes de guardarlas, si no el localStorage se llena rápido
document.querySelector('#fotoBoard').addEventListener('change', (e) => {
  if (e.target.files[0]) agregarFoto(e.target.files[0]);
  e.target.value = '';
});

function agregarFoto(archivo) {
  if (!archivo.type.startsWith('image/')) {
    showToast('Ese archivo no es una imagen.', 'warning');
    return;
  }
  const img = new Image();
  img.onload = () => {
    const lienzo = document.createElement('canvas');
    const escala = Math.min(1, 360 / img.width);
    lienzo.width = img.width * escala;
    lienzo.height = img.height * escala;
    lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
    URL.revokeObjectURL(img.src);
    agregarPieza({ tipo: 'img', src: lienzo.toDataURL('image/jpeg', 0.75) });
  };
  img.src = URL.createObjectURL(archivo);
}

// al entrar o salir de una cuenta se cambia también el board
// la Oruga también empieza de cero para la nueva persona
new MutationObserver(() => {
  cargarBoard();
  cargarTablero();
  document.querySelector('#orugaOtra').click();
}).observe(document.querySelector('#cuentaBtn'), { childList: true });

pintarOruga();
sacarNaipes();
cargarBoard();
cargarTablero();
