const $ = id => document.getElementById(id);
const scrollport = $('scrollport'), slider = $('progress'), paper = $('paper');
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const community = new URLSearchParams(location.search).get('mode') === 'community';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const [note, geometry] = await Promise.all([
  fetch(community ? 'community-note.json' : 'personal-note.json').then(response => { if (!response.ok) throw new Error('Note metadata unavailable'); return response.json(); }),
  fetch(community ? 'community-geometry.json' : 'geometry.json').then(response => { if (!response.ok) throw new Error('Paper geometry unavailable'); return response.json(); }),
  document.fonts.load('15px Inter'),
]).catch(error => { $('loading').textContent = 'Could not load the note or font. Reload this preview.'; throw error; });
const supported = new Set(note.greeting?.supportedCodePoints || []);
const measureText = document.createElement('canvas').getContext('2d');
measureText.font = `${note.greeting?.fontSize || 15}px "Inter"`;
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
$('recipient').value = note.recipient || '';
if (community) {
  document.title = 'Mercor note · Mercor Unwrapped';
  $('page-title').textContent = 'Mercor note';
  document.querySelectorAll('.site-nav a').forEach(a => { a.removeAttribute('aria-current'); if (a.href.includes('mode=community')) a.setAttribute('aria-current', 'page'); });
  $('name-controls').hidden = true;
  $('export-link').href = 'mercor-community-note.json';
  $('font-link').hidden = true;
  $('developer-link').href = 'COMMUNITY-README.txt';
  $('letter').setAttribute('aria-label', 'A note to the Mercor community from CEO Brendan Foody');
}
let loaded = false, current = 0, previousTime = 0, raf = 0, playback = null;
let travel, opening, reading, pinEnd, readingTop, startingTop, screenHeight;
const animation = lottie.loadAnimation({ container: $('lottie'), renderer: 'svg', loop: false, autoplay: false, path: community ? 'mercor-community-note.json' : 'mercor-letter.json?v=dynamic-greeting', rendererSettings: { progressiveLoad: false, preserveAspectRatio: 'xMidYMid meet' } });
// Screen-reader copy only. The visible greeting is a real Lottie text layer;
// all other visible lettering remains vector paths inside the same animation.
$('letter').replaceChildren(...note.paragraphs.map(text => {
  const paragraph = document.createElement('p'); paragraph.textContent = text; return paragraph;
}));
function updateName() {
  if (!loaded || community) return;
  const name = $('recipient').value.normalize('NFC').replace(/[\u0000-\u001f\u007f]/gu, ' ').replace(/\s+/gu, ' ').trim();
  const missing = [...name].filter(char => !supported.has(char.codePointAt(0)));
  if (missing.length) {
    $('recipient').setAttribute('aria-invalid', 'true');
    $('name-status').textContent = 'This font supports Latin-script names. The previous greeting is still shown.';
    return;
  }
  $('recipient').removeAttribute('aria-invalid');
  let greeting = name ? `Hi ${name},` : note.greeting.sourceText;
  let shortened = false;
  const characters = [...segmenter.segment(name)].map(part => part.segment);
  while (measureText.measureText(greeting).width > note.greeting.maxWidth && characters.length) {
    characters.pop(); greeting = `Hi ${characters.join('')}…,`; shortened = true;
  }
  animation.updateDocumentData([note.greeting.layerName], { t: greeting }, 0);
  // Force a repaint when a name changes while the animation is paused.
  animation.renderer.renderFrame(null);
  $('letter').firstElementChild.textContent = name ? `Hi ${name},` : note.greeting.sourceText;
  $('name-status').textContent = shortened ? 'Name shortened to fit.' : '';
  requestDraw();
}
$('recipient').addEventListener('input', updateName);
animation.addEventListener('DOMLoaded', () => { loaded = true; $('recipient').disabled = false; $('loading').hidden = true; $('loading').style.display = 'none'; updateName(); measure(); });
animation.addEventListener('data_failed', () => { $('loading').textContent = 'Could not load the animation. Reload this preview.'; });
function measure() {
  screenHeight = scrollport.clientHeight;
  $('stage').style.setProperty('--screen-height', `${screenHeight}px`);
  const sheetHeight = paper.clientWidth * geometry.paper.height / geometry.width;
  readingTop = Math.max(65, (screenHeight - sheetHeight) / 2);
  startingTop = screenHeight * .86;
  travel = Math.min(500, Math.max(280, screenHeight * .5));
  opening = Math.min(460, Math.max(320, screenHeight * .55));
  reading = Math.max(180, screenHeight * .28);
  pinEnd = travel + opening + reading;
  $('journey').style.height = `${pinEnd + screenHeight}px`;
  requestDraw();
}
function requestDraw() { if (!raf) raf = requestAnimationFrame(draw); }
function draw(time) {
  raf = 0;
  if (!loaded) return;
  if (playback) {
    const t = clamp((time - playback.start) / 2400);
    scrollport.scrollTop = travel + (playback.from + (playback.to - playback.from) * t) * opening;
    if (t === 1) { playback = null; $('play').textContent = current > .5 ? 'Play fold' : 'Play unfold'; }
  }
  const offset = Math.max(0, scrollport.scrollTop);
  // Native/browser scroll offsets can round to physical pixels. Snap the end
  // within one logical pixel so the final pose is always reachable.
  const target = reducedMotion.matches || offset >= travel + opening - 1 ? 1 : clamp((offset - travel) / opening);
  const dt = previousTime ? Math.min((time - previousTime) / 1000, .06) : 1 / 60;
  previousTime = time;
  current += (target - current) * (1 - Math.exp(-14 * dt));
  if (Math.abs(target - current) < .0002) current = target;
  animation.goToAndStop(current * 120, true);
  const rise = reducedMotion.matches ? 1 : ease(offset / travel);
  const paperTop = startingTop + (readingTop - startingTop) * rise;
  paper.style.transform = `translateY(${paperTop - paper.clientWidth * geometry.paper.y / geometry.width}px)`;
  $('title').style.transform = `translateY(${-Math.min(100, screenHeight * .12) * rise}px)`;
  $('title').style.opacity = reducedMotion.matches ? 0 : 1 - ease((offset - travel * .15) / (travel * .85 + opening * .65));
  const open = current === 1;
  $('letter').inert = !open;
  $('hint').style.opacity = 1 - rise;
  slider.value = Math.round(current * 1000);
  $('value').textContent = `${Math.round(current * 100)}%`;
  const phase = offset < travel ? 'SCROLL TO BRING THE LETTER INTO VIEW' : target < 1 ? 'UNFOLDING · PRINTED TEXT MOVES WITH THE PAPER' : offset < pinEnd ? (community ? 'OPEN · MERCOR COMMUNITY NOTE' : 'OPEN · PERSONAL NOTE') : 'CONTINUE INTO YOUR REPORT';
  if ($('phase').textContent !== phase) $('phase').textContent = phase;
  if (playback || current !== target) requestDraw(); else previousTime = 0;
}
function cancelPlayback() { playback = null; $('play').textContent = current > .5 ? 'Play fold' : 'Play unfold'; }
scrollport.addEventListener('scroll', requestDraw, { passive: true });
for (const type of ['wheel', 'touchstart', 'keydown']) scrollport.addEventListener(type, cancelPlayback, { passive: true });
slider.addEventListener('input', () => { cancelPlayback(); scrollport.scrollTop = travel + Number(slider.value) / 1000 * opening; requestDraw(); });
$('play').addEventListener('click', () => {
  if (playback) { cancelPlayback(); return; }
  const to = current > .95 ? 0 : 1;
  playback = { from: current, to, start: performance.now() };
  $('play').textContent = 'Pause';
  requestDraw();
});
function reset() { cancelPlayback(); scrollport.scrollTop = 0; requestDraw(); }
$('reset').addEventListener('click', reset);
$('again').addEventListener('click', reset);
new ResizeObserver(measure).observe(scrollport);
reducedMotion.addEventListener('change', requestDraw);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelPlayback(); cancelAnimationFrame(raf); raf = 0; previousTime = 0; }
  else requestDraw();
});
// Exposed for browser verification of exact frames; no alternate drawing path.
window.letterPrototype = { animation, seek: p => { cancelPlayback(); current = clamp(p); scrollport.scrollTop = travel + current * opening; requestDraw(); }, get progress() { return current; } };
