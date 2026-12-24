'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const video = $('#clip');
const stage = $('#stage');
const seek = $('#seek');
const log = $('#log');
const follow = $('#follow');
const bigPlay = $('#bigPlay');
const play = $('#play');
const size = $('#size');
const speed = $('#speed');
const cc = $('#cc');
const full = $('#full');
const errorBox = $('.error');
const level = $('#level');
const modeButtons = $$('.modes button');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const pad = n => String(n).padStart(2, '0');
const clock = t => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60));
const stamp = t => clock(Math.round(t)).padStart(5, '0');
const icon = (button, id) => button.querySelector('use').setAttribute('href', '#i-' + id);
function label(button, name, key) {
  button.title = name + ' (' + key + ')';
  button.setAttribute('aria-label', name);
}
let mode = 'both', lastMode = 'both';
let active = -1, lastSpoken = -1, frame, idleTimer, toastTimer;
let openPopup = null, seeking = false;
const rows = lines.map((cue, i) => {
  const row = document.createElement('button');
  row.className = 'line';
  row.innerHTML = '<span class="stamp"></span><span class="words"><span lang="en"></span><span lang="th"></span></span>';
  row.firstChild.textContent = stamp(cue.start);
  row.querySelector('[lang=en]').textContent = cue.en;
  row.querySelector('[lang=th]').textContent = cue.th;
  row.title = cue.speaker + ' · ฟังประโยคนี้';
  row.addEventListener('click', () => jump(lines[i].start));
  log.append(row);
  return row;
});

function followCue(smooth = true) {
  const row = rows[lastSpoken];
  if (!row || !follow.checked) return;
  log.scrollTo({
    top: Math.max(0, row.offsetTop - (log.clientHeight - row.offsetHeight) * .36),
    behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant'
  });
}
follow.onchange = () => followCue();
function browse() {
  if (log.scrollHeight > log.clientHeight) follow.checked = false;
}
log.addEventListener('wheel', browse, {passive:true});
log.addEventListener('touchmove', browse, {passive:true});
log.addEventListener('pointerdown', e => { if (e.target === log && e.offsetX >= log.clientWidth - 6) browse(); });
log.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(e.key)) {
    browse();
    e.stopPropagation();
  }
});
new ResizeObserver(() => followCue(false)).observe(log);

function renderCaption() {
  const line = lines[active];
  $('#subs [lang=en]').textContent = line && (mode === 'both' || mode === 'en') ? line.en : '';
  $('#subs [lang=th]').textContent = line && (mode === 'both' || mode === 'th') ? line.th : '';
}
function sync() {
  const time = video.currentTime;
  if (!seeking) {
    seek.value = time;
    seek.style.setProperty('--pos', (100 * time / seek.max) + '%');
  }
  const current = clock(time);
  if ($('#now').textContent !== current) {
    $('#now').textContent = current;
    seek.setAttribute('aria-valuetext', current + ' / ' + clock(+seek.max));
  }
  const index = lines.findIndex(c => time >= c.start && time < c.end);
  if (active === index) return;
  active = index;
  renderCaption();
  if (lastSpoken !== index && index >= 0) {
    rows[lastSpoken]?.classList.remove('active');
    rows[lastSpoken]?.removeAttribute('aria-current');
    lastSpoken = index;
    rows[index].classList.add('active');
    rows[index].setAttribute('aria-current','true');
    followCue();
  } else if (index < 0) {
    rows[lastSpoken]?.classList.remove('active');
    rows[lastSpoken]?.removeAttribute('aria-current');
    lastSpoken = -1;
  }
}
function runFrame() {
  sync();
  if (!video.paused && !video.ended) frame = requestAnimationFrame(runFrame);
}
function setMode(value) {
  mode = value;
  if (mode !== 'off') lastMode = mode;
  stage.dataset.mode = log.dataset.mode = mode;
  modeButtons.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  selectOption(cc, value);
  renderCaption();
  followCue(false);
}
function setSpeed(rate) {
  video.playbackRate = rate;
  speed.textContent = rate + '×';
  selectOption(speed, rate);
}
function setSize(scale) {
  stage.style.setProperty('--font-scale', scale);
  selectOption(size, scale);
}
function notify(text) {
  clearTimeout(toastTimer);
  $('#notice').textContent = text;
  $('#notice').hidden = false;
  toastTimer = setTimeout(() => $('#notice').hidden = true, 2300);
}
function closeOptions(restoreFocus = false) {
  if (!openPopup) return;
  const button = openPopup;
  openPopup = null;
  button.nextElementSibling.hidden = true;
  button.setAttribute('aria-expanded','false');
  if (restoreFocus) button.focus({preventScroll:true});
  wake();
}
function selectOption(button, value) {
  for (const choice of button.nextElementSibling.children) {
    choice.setAttribute('aria-pressed', choice.dataset.value === String(value));
  }
}
function setupOptions(button, choices, select) {
  const box = button.nextElementSibling;
  for (const [value, name] of choices) {
    const choice = document.createElement('button');
    choice.dataset.value = value;
    choice.textContent = name;
    choice.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#i-check"/></svg>');
    choice.onclick = () => { select(value); closeOptions(true); };
    box.append(choice);
  }
  button.onclick = () => {
    const show = openPopup !== button;
    closeOptions();
    if (!show) return;
    wake();
    button.setAttribute('aria-expanded','true');
    openPopup = button;
    box.hidden = false;
    const selected = box.querySelector('[aria-pressed=true]');
    box.scrollTop = selected.offsetTop - box.clientHeight / 2 + selected.offsetHeight / 2;
  };
}
setupOptions(cc, modeButtons.map(b => [b.dataset.mode,b.textContent]), setMode);
setupOptions(speed,[.5,.75,1,1.25,1.5,2].map(n => [n,n+'×']),setSpeed);
setupOptions(size,[[.86,'เล็ก'],[1,'ปกติ'],[1.16,'ใหญ่']],setSize);
modeButtons.forEach(b => b.onclick = () => setMode(b.dataset.mode));
document.addEventListener('pointerdown', e => {
  if (openPopup && !openPopup.parentElement.contains(e.target)) closeOptions();
});
document.addEventListener('focusin', e => {
  if (openPopup && !openPopup.parentElement.contains(e.target)) closeOptions();
});

function wake() {
  stage.classList.remove('idle');
  clearTimeout(idleTimer);
  if (!video.paused) idleTimer = setTimeout(() => {
    if (!video.paused && !openPopup && !seeking && !stage.matches(':has(:focus-visible)')) stage.classList.add('idle');
  }, 2400);
}
function updatePlay() {
  const paused = video.paused;
  icon(play, paused ? 'play' : 'pause');
  label(play, paused ? 'เล่น' : 'หยุดชั่วคราว', 'Space');
  bigPlay.hidden = !paused || (!video.ended && video.currentTime > .01);
  icon(bigPlay, video.ended ? 'replay' : 'play');
  bigPlay.setAttribute('aria-label', video.ended ? 'เล่นซ้ำ' : 'เล่นวิดีโอ');
  wake();
  cancelAnimationFrame(frame);
  runFrame();
}
async function start() {
  try {
    if (video.ended) video.currentTime = 0;
    await video.play();
  } catch (err) {
    if (err.name !== 'AbortError') {
      updatePlay();
      if (video.error) errorBox.hidden = false;
      else notify('กดเล่นอีกครั้งเพื่อเริ่มวิดีโอ');
    }
  }
}
function togglePlay() { if (video.paused) start(); else video.pause(); }
function moveTo(time) {
  video.currentTime = Math.min(+seek.max, Math.max(0,time));
  sync();
  wake();
}
function jump(time) {
  moveTo(time);
  start();
  const rect = stage.getBoundingClientRect();
  if (rect.top < -4 || rect.bottom > innerHeight) stage.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
}
$('.tiles').addEventListener('click', e => {
  const tile = e.target.closest('[data-time]');
  if (!tile) return;
  follow.checked = true;
  jump(Number(tile.dataset.time));
  followCue(false);
});
video.addEventListener('loadedmetadata', () => {
  if (Number.isFinite(video.duration)) {
    seek.max = video.duration;
    $('#duration').textContent = clock(video.duration);
  }
  sync();
});
for (const event of ['timeupdate','seeking','seeked']) video.addEventListener(event,sync);
for (const event of ['play','pause','ended']) video.addEventListener(event,updatePlay);
video.addEventListener('error', () => errorBox.hidden = false);
if (video.error) errorBox.hidden = false;
$('#retry').onclick = () => { errorBox.hidden = true; video.load(); start(); };
play.onclick = bigPlay.onclick = togglePlay;
video.onclick = () => {
  if (coarse.matches && stage.classList.contains('idle')) wake();
  else togglePlay();
};
stage.addEventListener('pointermove', e => { if(e.pointerType === 'mouse') wake(); });
stage.addEventListener('focusin',wake);
stage.addEventListener('focusout',wake);
seek.onpointerdown = () => seeking = true;
function stopSeek() {
  if (seeking) { seeking = false; sync(); wake(); }
}
window.addEventListener('pointerup', stopSeek);
window.addEventListener('pointercancel', stopSeek);
seek.oninput = () => {
  seek.style.setProperty('--pos', (100 * seek.value / seek.max) + '%');
  moveTo(Number(seek.value));
};
seek.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    moveTo(video.currentTime + (e.key === 'ArrowRight' ? 5 : -5));
  }
});

function syncVolume() {
  const silent = video.muted || video.volume === 0;
  level.value = silent ? 0 : video.volume;
  level.style.setProperty('--pos', (100 * level.value) + '%');
  icon($('#mute'),silent ? 'mute' : 'volume');
  label($('#mute'),silent ? 'เปิดเสียง' : 'ปิดเสียง','M');
}
$('#mute').onclick = () => {
  video.muted = !(video.muted || !video.volume);
  if (!video.volume && !video.muted) video.volume = .8;
};
level.oninput = () => { video.volume = Number(level.value); video.muted = !video.volume; };
video.addEventListener('volumechange',syncVolume);

function isFull() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement || stage.classList.contains('fallback'));
}
function syncFull() {
  icon(full, isFull() ? 'shrink' : 'expand');
  label(full,isFull() ? 'ออกจากโหมดเต็มจอ' : 'เต็มจอ','F');
  wake();
}
document.addEventListener('fullscreenchange', syncFull);
document.addEventListener('webkitfullscreenchange', syncFull);
async function toggleFull() {
  closeOptions();
  if (stage.classList.contains('fallback')) stage.classList.remove('fallback');
  else if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else {
    try { await (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage); }
    catch { stage.classList.add('fallback'); }
  }
  syncFull();
}
full.onclick = toggleFull;
document.addEventListener('keydown',e => {
  if (e.metaKey || e.altKey || e.ctrlKey || $('#export').open) return;
  if (e.key === 'Escape') {
    if (openPopup) { e.preventDefault(); closeOptions(true); }
    else if (stage.classList.contains('fallback')) toggleFull();
    return;
  }
  if (e.target.matches('input,select') || (e.key === ' ' && e.target.closest('button'))) return;
  switch(e.key.toLowerCase()) {
    case ' ': case 'k': togglePlay(); break;
    case 'm': $('#mute').click(); break;
    case 'f': toggleFull(); break;
    case 'c': setMode(mode === 'off' ? lastMode : 'off'); break;
    case 'arrowleft': moveTo(video.currentTime - 5); break;
    case 'arrowright': moveTo(video.currentTime + 5); break;
    default: return;
  }
  wake();
  e.preventDefault();
});

$('#share').onclick = async () => {
  const url = location.protocol === 'file:' ? 'https://apirak09.github.io/scottish-accent/' : location.origin + location.pathname;
  try { await navigator.clipboard.writeText(url); notify('คัดลอกลิงก์แล้ว'); }
  catch { window.prompt('คัดลอกลิงก์นี้เพื่อส่งให้เพื่อน', url); }
};
const dialog = $('#export');
$('#download').onclick = () => { $('#language').value = lastMode; dialog.showModal(); };
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
function timecode(seconds, separator) {
  const ms = Math.round(seconds*1000);
  return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(pad).join(':') + separator + String(ms%1000).padStart(3,'0');
}
function subtitleFile(language, format) {
  const vtt = format === 'vtt';
  const time = s => timecode(s,vtt ? '.' : ',');
  const blocks = lines.map(({start,end,en,th},i) => {
    const text = language === 'both' ? en + '\n' + th : language === 'en' ? en : th;
    return (i+1) + '\n' + time(start) + ' --> ' + time(end) + '\n' + text + '\n';
  });
  return (vtt ? 'WEBVTT\n\n' : '\ufeff') + blocks.join('\n');
}
$('#save').onclick = () => {
  const lang = $('#language').value, fmt = $('#format').value;
  const file = new Blob([subtitleFile(lang,fmt)],{type:fmt === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = 'scottish-accent.'+lang+'.'+fmt;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
  dialog.close();
};

setSize(1);
setMode('both');
setSpeed(1);
syncVolume();
sync();
video.controls = false;
stage.classList.add('enhanced');
