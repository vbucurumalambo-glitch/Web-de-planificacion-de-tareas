// ambiente.js
// Reloj en vivo y frases de la sección "Hora del té".

const quotes = [
  { type: 'Ánimo', text: 'Hoy es un gran día para empezar eso que tanto has postergado.' },
  { type: 'Ánimo', text: 'No necesitas verlo todo claro, solo dar el siguiente paso.' },
  { type: 'Ánimo', text: 'Tu esfuerzo de hoy es la sorpresa feliz de tu futuro.' },
  { type: 'Reflexión', text: 'A veces, lo imposible solo está esperando a que alguien lo intente.' },
  { type: 'Reflexión', text: 'Descansar también es avanzar: afila la mente para volver con más fuerza.' },
  { type: 'Reflexión', text: 'Los errores no son el final del camino, son parte del mapa.' },
  { type: 'Inspiración', text: 'Imagina seis cosas imposibles antes del desayuno y haz una de ellas realidad.' },
  { type: 'Inspiración', text: 'Los grandes proyectos nacen como una idea pequeña y terca.' },
  { type: 'Inspiración', text: 'Crea algo nuevo hoy: el mundo todavía tiene espacio para tu idea.' },
  { type: 'Inspiración', text: 'Cada línea de código es una puerta nueva. Atrévete a abrirla.' }
];

const quoteType = document.querySelector('#quoteType');
const quoteText = document.querySelector('#quoteText');
let quoteIndex = Math.floor(Math.random() * quotes.length);
let quoteTimer;

function showQuote() {
  quoteText.classList.add('leaving');
  setTimeout(() => {
    const quote = quotes[quoteIndex];
    quoteType.textContent = quote.type;
    quoteText.textContent = quote.text;
    quoteText.classList.remove('leaving');
    quoteIndex = (quoteIndex + 1) % quotes.length;
  }, 300);
}

function restartQuoteRotation() {
  clearInterval(quoteTimer);
  quoteTimer = setInterval(showQuote, 12000);
}

document.querySelector('#newQuoteBtn').addEventListener('click', () => {
  showQuote();
  restartQuoteRotation();
});

// ---------- Reloj ----------
const hourHand = document.querySelector('#hourHand');
const minuteHand = document.querySelector('#minuteHand');
const secondHand = document.querySelector('#secondHand');
const clockText = document.querySelector('#clockText');

function drawClockMarks() {
  let marks = '';
  for (let i = 0; i < 60; i++) {
    const isHour = i % 5 === 0;
    const length = isHour ? 12 : 5;
    marks += `<line x1="100" y1="18" x2="100" y2="${18 + length}" ` +
      `class="${isHour ? 'marca-hora' : 'marca-min'}" transform="rotate(${i * 6} 100 100)"/>`;
  }
  document.querySelector('#clockMarks').innerHTML = marks;
}

function updateClock() {
  const now = new Date();
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  secondHand.setAttribute('transform', `rotate(${seconds * 6} 100 100)`);
  minuteHand.setAttribute('transform', `rotate(${minutes * 6} 100 100)`);
  hourHand.setAttribute('transform', `rotate(${hours * 30} 100 100)`);

  const time = now.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  clockText.textContent = `Son las ${time}: siempre es buen momento para crear algo nuevo.`;
}

drawClockMarks();
updateClock();
setInterval(updateClock, 1000);

showQuote();
restartQuoteRotation();
