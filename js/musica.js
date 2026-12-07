// musica.js
// Música ambiental y sonidos pequeños. Todo se genera en el navegador con
// la Web Audio API, así que no hay archivos de audio que descargar.

const musicToggleBtn = document.querySelector('#musicToggleBtn');
const volumeRange = document.querySelector('#volumeRange');
const trackSelect = document.querySelector('#trackSelect');

let audioCtx = null;
let masterGain = null;
let musicTimer = null;
let currentStep = 0;

const midiToFreq = midi => 440 * Math.pow(2, (midi - 69) / 12);

// Cada melodía tiene su ritmo, sus acordes y una línea melódica por pasos (0 = silencio)
const tracks = [
  {
    name: 'Vals del té',
    secondsPerStep: 0.28,
    stepsPerBar: 6,
    chords: [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]],
    melody: [72, 0, 76, 0, 79, 0,  81, 0, 79, 76, 72, 0,  77, 0, 81, 0, 84, 0,  83, 0, 79, 74, 67, 0],
    style: 'vals'
  },
  {
    name: 'Madriguera',
    secondsPerStep: 0.5,
    stepsPerBar: 8,
    chords: [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]],
    melody: [76, 0, 0, 72, 0, 0, 69, 0,  77, 0, 0, 74, 0, 0, 72, 0,  79, 0, 76, 0, 72, 0, 0, 0,  74, 0, 0, 71, 0, 67, 0, 0],
    style: 'pad'
  },
  {
    name: 'Jardín de rosas',
    secondsPerStep: 0.2,
    stepsPerBar: 8,
    chords: [[50, 54, 57], [47, 50, 54], [43, 47, 50], [45, 49, 52]],
    melody: [78, 81, 86, 81, 78, 81, 86, 81,  83, 86, 90, 86, 83, 86, 90, 86,
             79, 83, 86, 83, 79, 83, 86, 83,  81, 85, 88, 85, 81, 85, 88, 85],
    style: 'arpeggio'
  },
  {
    name: 'Piano sereno',
    secondsPerStep: 0.55,
    stepsPerBar: 8,
    chords: [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]],
    melody: [76, 0, 0, 0, 79, 0, 76, 0,  72, 0, 0, 0, 76, 0, 74, 0,
             77, 0, 0, 0, 81, 0, 79, 0,  74, 0, 0, 0, 79, 0, 71, 0],
    style: 'piano',
    hand: 'arpeggio'
  },
  {
    name: 'Piano alegre',
    secondsPerStep: 0.21,
    stepsPerBar: 8,
    chords: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]],
    melody: [76, 79, 84, 79, 76, 79, 84, 0,  74, 79, 83, 79, 74, 79, 83, 0,
             76, 81, 84, 81, 76, 81, 84, 0,  77, 81, 84, 81, 77, 81, 84, 0],
    style: 'piano',
    hand: 'bounce'
  },
  {
    name: 'Violín soñador',
    secondsPerStep: 0.5,
    stepsPerBar: 8,
    chords: [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]],
    melody: [81, 0, 0, 0, 79, 0, 76, 0,  77, 0, 0, 0, 76, 0, 72, 0,
             84, 0, 0, 0, 83, 0, 79, 0,  79, 0, 0, 0, 74, 0, 71, 0],
    style: 'violin',
    hand: 'arpeggio'
  },
  {
    name: 'Violín festivo',
    secondsPerStep: 0.22,
    stepsPerBar: 8,
    chords: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]],
    melody: [79, 0, 84, 0, 83, 84, 86, 0,  83, 0, 79, 0, 81, 83, 86, 0,
             84, 0, 81, 0, 83, 84, 88, 0,  84, 0, 81, 0, 79, 81, 84, 0],
    style: 'violin',
    hand: 'bounce'
  }
];


// Doce pianos tranquilos: [nombre, segundos por paso, tono base, grados, dibujo de la melodía]
const pianos = [
  ['Lluvia en la ventana', 0.5, 48, [0, 9, 5, 7], '2...1...'],
  ['Té de media tarde', 0.46, 53, [0, 4, 5, 7], '0.1.2...'],
  ['Jardín dormido', 0.58, 45, [0, 8, 3, 10], '3.....1.'],
  ['Luz de farol', 0.52, 50, [0, 5, 9, 7], '1..2..3.'],
  ['Página en blanco', 0.44, 55, [0, 7, 9, 5], '0...2.1.'],
  ['Nubes lentas', 0.62, 46, [0, 5, 2, 7], '2.....0.'],
  ['Reloj sin prisa', 0.48, 52, [0, 9, 2, 7], '3.2.1...'],
  ['Bosque en calma', 0.55, 43, [0, 5, 0, 7], '0..1..2.'],
  ['Rosas al amanecer', 0.42, 51, [0, 4, 9, 5], '1.2.3.2.'],
  ['Carta guardada', 0.56, 47, [0, 8, 5, 7], '2..1....'],
  ['Río de luna', 0.6, 49, [0, 3, 5, 10], '3...2...'],
  ['Buenas noches, Alicia', 0.64, 44, [0, 5, 9, 5], '1.......'],
];

// grados menores según la tonalidad (mayor o menor)
pianos.forEach(([name, secondsPerStep, base, grados, dibujo], i) => {
  const menor = [2, 6, 9, 11].includes(i);
  const chords = grados.map((g) => {
    const esMenor = menor ? g === 0 || g === 5 : [2, 4, 9].includes(g);
    return [base + g, base + g + (esMenor ? 3 : 4), base + g + 7];
  });
  const melody = chords.flatMap((acorde) => {
    const notas = [...acorde, acorde[0] + 12];
    return [...dibujo].map((c) => (c === '.' ? 0 : notas[Number(c)] + 24));
  });
  tracks.push({ name, secondsPerStep, stepsPerBar: 8, chords, melody, style: 'piano', hand: 'arpeggio' });
});

let currentTrack = tracks[Number(trackSelect.value)];

// Los navegadores piden un clic antes de dejar sonar audio
function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return;
  }

  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  masterGain = audioCtx.createGain();
  masterGain.gain.value = volumeRange.value / 100;

  // un eco suave da sensación de sala grande
  const echo = audioCtx.createDelay(1);
  echo.delayTime.value = 0.34;
  const feedback = audioCtx.createGain();
  feedback.gain.value = 0.35;
  const echoMix = audioCtx.createGain();
  echoMix.gain.value = 0.3;

  masterGain.connect(audioCtx.destination);
  masterGain.connect(echo);
  echo.connect(feedback);
  feedback.connect(echo);
  echo.connect(echoMix);
  echoMix.connect(audioCtx.destination);
}

// Campana de cajita de música
function playBell(midi, duration, volume, when) {
  const t = when || audioCtx.currentTime;

  [[1, 1], [2.76, 0.25]].forEach(([multiple, weight]) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = midiToFreq(midi) * multiple;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume * weight, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  });
}

function playPiano(midi, duration, volume) {
  const t = audioCtx.currentTime;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2600;
  filter.connect(masterGain);

  [[1, 1, 'sine'], [2, 0.4, 'sine'], [3, 0.15, 'triangle'], [4, 0.06, 'sine']].forEach(([multiple, weight, type]) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = midiToFreq(midi) * multiple;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume * weight, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(filter);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  });
}

// Cuerda frotada (diente de sierra filtrado) con un poco de vibrato
function playViolin(midi, duration, volume) {
  const t = audioCtx.currentTime;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2800;
  filter.Q.value = 1.2;

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + Math.min(0.15, duration * 0.3));
  gain.gain.setValueAtTime(volume, t + duration * 0.7);
  gain.gain.linearRampToValueAtTime(0.0001, t + duration);
  filter.connect(gain);
  gain.connect(masterGain);

  const vibrato = audioCtx.createOscillator();
  const depth = audioCtx.createGain();
  vibrato.frequency.value = 5.5;
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(9, t + 0.5);
  vibrato.connect(depth);
  vibrato.start(t);
  vibrato.stop(t + duration + 0.05);

  [-4, 4].forEach(detune => {
    const osc = audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = midiToFreq(midi);
    osc.detune.value = detune;
    depth.connect(osc.detune);
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  });
}

// Nota larga y suave para los acordes de fondo
function playPad(midi, duration, volume) {
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = midiToFreq(midi);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + duration * 0.3);
  gain.gain.linearRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

// Segundos que dura una nota hasta que empieza la siguiente
function secondsUntilNextNote(track, index) {
  let steps = 1;
  while (track.melody[(index + steps) % track.melody.length] === 0 && steps < track.melody.length) {
    steps++;
  }
  return Math.min(steps * track.secondsPerStep, 3.2);
}

function nextStep() {
  const track = currentTrack;
  const stepInBar = currentStep % track.stepsPerBar;
  const bar = Math.floor(currentStep / track.stepsPerBar) % track.chords.length;
  const chord = track.chords[bar];
  const note = track.melody[currentStep % track.melody.length];

  if (note) {
    if (track.style === 'piano') {
      playPiano(note, 2, 0.3);
    } else if (track.style === 'violin') {
      playViolin(note, secondsUntilNextNote(track, currentStep % track.melody.length), 0.2);
    } else {
      playBell(note, track.style === 'pad' ? 2.4 : 1.2, 0.28);
    }
  }

  if (track.style === 'piano' || track.style === 'violin') {
    if (track.hand === 'arpeggio') {
      if (stepInBar === 0) playPiano(chord[0] - 12, 2.5, 0.28);
      if (stepInBar % 2 === 0) playPiano(chord[(stepInBar / 2) % chord.length] + 12, 1.6, 0.16);
    } else {
      if (stepInBar === 0) playPiano(chord[0] - 12, 0.9, 0.3);
      if (stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
        chord.forEach(m => playPiano(m, 0.5, 0.1));
      }
    }
  } else if (track.style === 'vals') {
    if (stepInBar === 0) playPad(chord[0] - 12, 0.9, 0.3);
    if (stepInBar === 2 || stepInBar === 4) chord.forEach(m => playBell(m + 12, 0.6, 0.1));
  } else if (track.style === 'pad') {
    if (stepInBar === 0) chord.forEach(m => playPad(m, track.secondsPerStep * 8, 0.12));
  } else {
    if (stepInBar === 0) playPad(chord[0] - 12, 1.4, 0.28);
    if (stepInBar === 4) chord.forEach(m => playBell(m + 12, 0.8, 0.08));
  }

  currentStep++;
}

function startMusic() {
  ensureAudio();
  clearInterval(musicTimer);
  musicTimer = setInterval(nextStep, currentTrack.secondsPerStep * 1000);
  musicToggleBtn.classList.add('playing');
  musicToggleBtn.setAttribute('aria-pressed', 'true');
  musicToggleBtn.textContent = 'Pausar música';
}

function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
  musicToggleBtn.classList.remove('playing');
  musicToggleBtn.setAttribute('aria-pressed', 'false');
  musicToggleBtn.textContent = 'Poner música';
}

musicToggleBtn.addEventListener('click', () => {
  if (musicTimer) {
    stopMusic();
  } else {
    startMusic();
  }
});

trackSelect.addEventListener('change', () => {
  currentTrack = tracks[Number(trackSelect.value)];
  currentStep = 0;
  if (musicTimer) {
    startMusic();
  }
});

volumeRange.addEventListener('input', () => {
  if (masterGain) {
    masterGain.gain.value = volumeRange.value / 100;
  }
});

// Sonidos cortos de guardado y de error. Solo suenan si la música está activada.
function playChime(kind) {
  if (!audioCtx || !musicTimer) {
    return;
  }
  const t = audioCtx.currentTime;
  if (kind === 'success') {
    [72, 76, 79, 84].forEach((midi, i) => playBell(midi, 0.8, 0.22, t + i * 0.09));
  } else {
    playBell(60, 0.7, 0.25, t);
    playBell(55, 0.9, 0.25, t + 0.18);
  }
}

// ---------- Reproductor de un archivo propio ----------
const archivoMusica = document.querySelector('#archivoMusica');
const audioPropio = document.querySelector('#audioPropio');
const nombrePista = document.querySelector('#nombrePista');
let urlAudioPropio = null;

archivoMusica.addEventListener('change', () => {
  const archivo = archivoMusica.files[0];
  if (!archivo) {
    return;
  }

  if (urlAudioPropio) {
    URL.revokeObjectURL(urlAudioPropio);
  }
  urlAudioPropio = URL.createObjectURL(archivo);

  audioPropio.src = urlAudioPropio;
  audioPropio.hidden = false;
  nombrePista.textContent = 'Reproduciendo: ' + archivo.name;
  audioPropio.play().catch(() => { /* si el navegador lo bloquea, se da play a mano */ });
});

// suena una sola fuente a la vez
audioPropio.addEventListener('play', () => {
  if (musicTimer) {
    stopMusic();
  }
});

musicToggleBtn.addEventListener('click', () => {
  if (!audioPropio.paused) {
    audioPropio.pause();
  }
});

// Botones de los doce pianos
const botonesPiano = document.querySelectorAll('[data-piano]');
const marcarPiano = () => botonesPiano.forEach((b) => {
  b.setAttribute('aria-pressed', String(Boolean(musicTimer) && b.dataset.piano === trackSelect.value));
  b.classList.toggle('active', b.getAttribute('aria-pressed') === 'true');
});
botonesPiano.forEach((b) => b.addEventListener('click', () => {
  audioPropio.pause();
  trackSelect.value = b.dataset.piano;
  trackSelect.dispatchEvent(new Event('change'));
  if (!musicTimer) startMusic();
  marcarPiano();
}));
trackSelect.addEventListener('change', marcarPiano);
new MutationObserver(marcarPiano).observe(musicToggleBtn, { attributes: true, attributeFilter: ['aria-pressed'] });
