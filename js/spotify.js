// spotify.js
// Reproductor de Spotify con favoritas guardadas por cada persona.
// Usa el reproductor oficial (embed): si la persona tiene la sesión de Spotify
// abierta en el navegador, suena completo y con su cuenta.

const spotifyEnlace = document.querySelector('#spotifyEnlace');
const spotifyError = document.querySelector('#spotifyError');
const spotifyMarco = document.querySelector('#spotifyMarco');
const spotifyAbrir = document.querySelector('#spotifyAbrir');
const spotifyGuardarBtn = document.querySelector('#spotifyGuardarBtn');
const listaFavoritas = document.querySelector('#spotifyFavoritas');

const NOMBRES_SPOTIFY = { track: 'Canción', album: 'Álbum', playlist: 'Playlist', artist: 'Artista', episode: 'Episodio', show: 'Podcast' };
let musicaSpotify = { actual: null, favoritas: [] };

const claveSpotify = () => 'spotify' + sufijoDeSesion();

// Acepta enlaces web (open.spotify.com/...) y los de la app (spotify:playlist:...)
function leerSpotify(texto) {
  const limpio = texto.trim();
  const web = limpio.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{10,})/i);
  const app = limpio.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]{10,})$/i);
  const m = web || app;
  return m ? { tipo: m[1].toLowerCase(), id: m[2] } : null;
}

function guardarSpotify() {
  try {
    localStorage.setItem(claveSpotify(), JSON.stringify(musicaSpotify));
  } catch (error) { /* se escucha igual, solo no se recuerda */ }
}

function cargarSpotify() {
  try {
    const guardado = JSON.parse(localStorage.getItem(claveSpotify()));
    musicaSpotify = guardado && guardado.favoritas ? guardado : { actual: null, favoritas: [] };
  } catch (error) {
    musicaSpotify = { actual: null, favoritas: [] };
  }
  // las versiones anteriores guardaban solo el enlace
  if (!musicaSpotify.actual && sufijoDeSesion() === '') {
    try {
      const viejo = leerSpotify(localStorage.getItem('spotify') || '');
      if (viejo) musicaSpotify.actual = viejo;
    } catch (error) { /* nada que recuperar */ }
  }
  pintarReproductor();
  pintarFavoritas();
}

function pintarReproductor() {
  const sonando = musicaSpotify.actual;
  spotifyAbrir.classList.toggle('d-none', !sonando);
  spotifyGuardarBtn.classList.toggle('d-none', !sonando || esFavorita(sonando));
  if (!sonando) {
    spotifyMarco.replaceChildren();
    return;
  }
  const marco = document.createElement('iframe');
  marco.src = `https://open.spotify.com/embed/${sonando.tipo}/${sonando.id}?utm_source=generator`;
  marco.height = sonando.tipo === 'track' || sonando.tipo === 'episode' ? 152 : 352;
  marco.title = 'Reproductor de Spotify';
  marco.loading = 'lazy';
  marco.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  spotifyMarco.replaceChildren(marco);
  spotifyAbrir.href = `https://open.spotify.com/${sonando.tipo}/${sonando.id}`;
}

const esFavorita = (x) => musicaSpotify.favoritas.some((f) => f.id === x.id);

function pintarFavoritas() {
  listaFavoritas.innerHTML = '';
  musicaSpotify.favoritas.forEach((f) => {
    const li = document.createElement('li');
    const tocar = document.createElement('button');
    tocar.type = 'button';
    tocar.className = 'btn btn-sm btn-link favorita-nombre';
    tocar.textContent = f.nombre;
    tocar.setAttribute('aria-pressed', String(musicaSpotify.actual && musicaSpotify.actual.id === f.id));
    tocar.addEventListener('click', () => escuchar({ tipo: f.tipo, id: f.id }));
    const quitar = document.createElement('button');
    quitar.type = 'button';
    quitar.className = 'btn btn-sm btn-link text-danger';
    quitar.textContent = 'Quitar';
    quitar.setAttribute('aria-label', 'Quitar ' + f.nombre + ' de mis favoritas');
    quitar.addEventListener('click', () => {
      musicaSpotify.favoritas = musicaSpotify.favoritas.filter((x) => x.id !== f.id);
      guardarSpotify();
      pintarReproductor();
      pintarFavoritas();
    });
    li.append(tocar, quitar);
    listaFavoritas.appendChild(li);
  });
}

function escuchar(cancion) {
  musicaSpotify.actual = cancion;
  guardarSpotify();
  pintarReproductor();
  pintarFavoritas();
  // suena una sola fuente a la vez
  if (typeof stopMusic === 'function' && musicTimer) stopMusic();
}

// Le pide a Spotify el nombre real de la playlist o canción; si no responde, queda el tipo
async function nombreDe(cancion) {
  try {
    const respuesta = await fetch('https://open.spotify.com/oembed?url=' +
      encodeURIComponent(`https://open.spotify.com/${cancion.tipo}/${cancion.id}`));
    if (respuesta.ok) {
      const datos = await respuesta.json();
      if (datos.title) return datos.title;
    }
  } catch (error) { /* sin internet o bloqueado */ }
  return NOMBRES_SPOTIFY[cancion.tipo] + ' ' + (musicaSpotify.favoritas.length + 1);
}

document.querySelector('#spotifyBtn').addEventListener('click', () => {
  if (!spotifyEnlace.value.trim()) {
    spotifyError.textContent = 'Primero pega un enlace de Spotify.';
    spotifyEnlace.focus();
    return;
  }
  const cancion = leerSpotify(spotifyEnlace.value);
  if (!cancion) {
    const texto = spotifyEnlace.value;
    if (/spotify\.link/i.test(texto)) {
      spotifyError.textContent = 'Ese enlace corto no se puede leer. Ábrelo y copia el enlace de open.spotify.com.';
    } else if (/spotify/i.test(texto)) {
      spotifyError.textContent = 'No reconocí ese enlace. En Spotify usa Compartir › Copiar enlace y pégalo completo.';
    } else {
      spotifyError.textContent = 'Ese enlace no es de Spotify. Debe empezar por open.spotify.com.';
    }
    return;
  }
  spotifyError.textContent = '';
  spotifyEnlace.value = '';
  escuchar(cancion);
});
spotifyEnlace.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.querySelector('#spotifyBtn').click();
});
spotifyEnlace.addEventListener('input', () => { spotifyError.textContent = ''; });

spotifyGuardarBtn.addEventListener('click', async () => {
  const cancion = musicaSpotify.actual;
  if (!cancion || esFavorita(cancion)) return;
  spotifyGuardarBtn.disabled = true;
  const nombre = await nombreDe(cancion);
  musicaSpotify.favoritas.push({ tipo: cancion.tipo, id: cancion.id, nombre });
  spotifyGuardarBtn.disabled = false;
  guardarSpotify();
  pintarReproductor();
  pintarFavoritas();
  showToast('«' + nombre + '» quedó en tus favoritas.');
});

// cada persona tiene su propia música
new MutationObserver(cargarSpotify).observe(document.querySelector('#cuentaBtn'), { childList: true });
cargarSpotify();
