import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import './style.css';
import { CHAPTERS, FPS, LAST_FRAME, TOTAL_FRAMES, chapterAt, timecode } from './timeline';
import { HEIGHT, WIDTH, renderFrame } from './scene';
import { renderHero } from './hero';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
canvas.width = WIDTH;
canvas.height = HEIGHT;
const ctx = canvas.getContext('2d')!;

async function fontsReady() {
  await Promise.all([
    document.fonts.load('600 40px "Space Grotesk"'),
    document.fonts.load('500 25px "Space Grotesk"'),
    document.fonts.load('400 15px "JetBrains Mono"'),
    document.fonts.load('600 15px "JetBrains Mono"'),
  ]);
}

function setupPlayer() {
  const playBtn = document.querySelector<HTMLButtonElement>('#play')!;
  const scrub = document.querySelector<HTMLInputElement>('#scrub')!;
  const readout = document.querySelector<HTMLSpanElement>('#readout')!;
  const chapterNav = document.querySelector<HTMLDivElement>('#chapters')!;
  const ticks = document.querySelector<HTMLDivElement>('#ticks')!;
  const recordBtn = document.querySelector<HTMLButtonElement>('#record')!;
  const pngBtn = document.querySelector<HTMLButtonElement>('#png')!;
  const status = document.querySelector<HTMLSpanElement>('#status')!;

  scrub.max = String(LAST_FRAME);
  let frame = clampFrame(Number(params.get('frame') ?? 0));
  let playing = !params.has('frame') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anchorTime = 0;
  let anchorFrame = frame;
  let recording = false;

  const chapterButtons = CHAPTERS.map((c) => {
    const b = document.createElement('button');
    b.className = 'chapter';
    b.type = 'button';
    b.innerHTML = `<span class="chapter-num">${String(c.id).padStart(2, '0')}</span><span class="chapter-title">${c.title}</span><span class="chapter-range">${c.start}–${c.end}</span>`;
    b.title = c.summary;
    b.addEventListener('click', () => seek(c.start));
    chapterNav.appendChild(b);
    const t = document.createElement('span');
    t.className = 'tick';
    t.style.left = `${(c.start / TOTAL_FRAMES) * 100}%`;
    ticks.appendChild(t);
    return b;
  });

  function clampFrame(v: number) {
    return Number.isFinite(v) ? Math.min(LAST_FRAME, Math.max(0, Math.round(v))) : 0;
  }

  function draw() {
    renderFrame(ctx, frame);
    scrub.value = String(frame);
    readout.textContent = `${timecode(frame)} · frame ${String(frame).padStart(4, '0')} / ${LAST_FRAME}`;
    const ch = chapterAt(frame);
    chapterButtons.forEach((b, i) => b.classList.toggle('active', CHAPTERS[i].id === ch.id));
    playBtn.textContent = playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', String(playing));
  }

  function seek(f: number) {
    frame = clampFrame(f);
    anchorFrame = frame;
    anchorTime = performance.now();
    draw();
  }

  function toggle(force?: boolean) {
    playing = force ?? !playing;
    if (playing && frame >= LAST_FRAME) frame = 0;
    anchorFrame = frame;
    anchorTime = performance.now();
    draw();
  }

  function tick(now: number) {
    if (playing && !recording) {
      const next = anchorFrame + Math.floor(((now - anchorTime) / 1000) * FPS);
      if (next >= LAST_FRAME) {
        frame = LAST_FRAME;
        playing = false;
        draw();
      } else if (next !== frame) {
        frame = next;
        draw();
      }
    }
    requestAnimationFrame(tick);
  }

  playBtn.addEventListener('click', () => toggle());
  scrub.addEventListener('input', () => {
    playing = false;
    seek(Number(scrub.value));
  });
  document.querySelector('#prev')!.addEventListener('click', () => { playing = false; seek(frame - 1); });
  document.querySelector('#next')!.addEventListener('click', () => { playing = false; seek(frame + 1); });
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    if (e.code === 'ArrowLeft') { e.preventDefault(); playing = false; seek(frame - (e.shiftKey ? 30 : 1)); }
    if (e.code === 'ArrowRight') { e.preventDefault(); playing = false; seek(frame + (e.shiftKey ? 30 : 1)); }
    if (e.code === 'Home') seek(0);
    if (e.code === 'End') seek(LAST_FRAME);
  });

  pngBtn.addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = `hsm-explainer-frame-${String(frame).padStart(4, '0')}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  });

  recordBtn.addEventListener('click', async () => {
    if (recording) return;
    if (!('MediaRecorder' in window) || !canvas.captureStream) {
      status.textContent = 'This browser cannot record canvas video.';
      return;
    }
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) {
      status.textContent = 'No supported WebM encoder in this browser.';
      return;
    }
    recording = true;
    playing = false;
    recordBtn.disabled = true;
    const stream = canvas.captureStream(FPS);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const done = new Promise<void>((r) => (rec.onstop = () => r()));
    rec.start();
    const t0 = performance.now();
    for (let f = 0; f <= LAST_FRAME; f++) {
      frame = f;
      draw();
      status.textContent = `Recording in real time… ${Math.round((f / LAST_FRAME) * 100)}%`;
      const due = t0 + ((f + 1) * 1000) / FPS;
      await new Promise((r) => setTimeout(r, Math.max(0, due - performance.now())));
    }
    rec.stop();
    await done;
    const blob = new Blob(chunks, { type: 'video/webm' });
    const a = document.createElement('a');
    a.download = 'hsm-anatomy-explainer.webm';
    a.href = URL.createObjectURL(blob);
    a.click();
    status.textContent = 'WebM saved. Real-time capture: frame pacing depends on your device.';
    recording = false;
    recordBtn.disabled = false;
  });

  draw();
  anchorTime = performance.now();
  requestAnimationFrame(tick);
}

async function main() {
  await fontsReady();
  if (params.has('hero')) {
    document.body.classList.add('bare');
    renderHero(ctx);
    document.body.dataset.ready = '1';
    return;
  }
  if (params.has('clean')) {
    document.body.classList.add('bare');
    renderFrame(ctx, Number(params.get('frame') ?? 0));
    document.body.dataset.ready = '1';
    return;
  }
  setupPlayer();
  document.body.dataset.ready = '1';
}

main();
