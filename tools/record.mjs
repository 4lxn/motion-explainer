// Records a built explainer to MP4, WebM or GIF. One headless Chrome is driven over the DevTools protocol:
// for each frame the player seeks to t and paints, then the page is captured, so the video is exactly what
// the player shows. Narration clips (the first voice, or MOTION_VOICE) are mixed in at their steps.
// usage: node record.mjs <chrome> <file.html> <out.mp4|.webm|.gif> <fps> <scale> [first-last step]
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [chrome, file, out, fpsArg, scaleArg, range] = process.argv.slice(2);
const fps = Number(fpsArg), scale = Number(scaleArg) || 1, W = 1600, H = 1000;
const kind = path.extname(out).slice(1);
const die = msg => { console.error(`record: ${msg}`); process.exit(1); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-record-'));
const prof = path.join(tmp, 'profile');
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--force-prefers-no-reduced-motion', '--mute-audio', `--user-data-dir=${prof}`, '--remote-debugging-port=0', `--window-size=${W},${H}`,
  `--force-device-scale-factor=${scale}`, 'about:blank'], { stdio: 'ignore' });
// Some Chrome builds never exit on their own, and their helpers outlive the main process: stop everything using
// this throwaway profile, then remove it.
const cleanup = () => {
  try { proc.kill('SIGKILL'); } catch {}
  spawnSync('pkill', ['-f', prof]);
  fs.rmSync(tmp, { recursive: true, force: true });
};
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));

// Chrome writes its debugging port to DevToolsActivePort once it is listening.
let port;
for (let i = 0; i < 100 && !port; i++) {
  await sleep(100);
  try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {}
}
if (!port) die('Chrome did not start its debugging port');
const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const waiting = new Map();
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  waiting.set(id, m => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const js = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) die(`page error: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  return r.result.value;
};

await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: scale, mobile: false });
await send('Page.navigate', { url: `file://${path.resolve(file)}?still` });
for (let i = 0; i < 100 && !(await js('!!(window.Motion && Motion.player)')); i++) await sleep(100);
if (!(await js('!!(window.Motion && Motion.player)'))) die(`${file} did not boot (run: motion check ${file})`);

const info = await js(`(() => { const C = Motion.player.C;
  return { total: C.total, steps: C.steps.map(s => [s.t0, s.t1]), voice: C.voice || null }; })()`);
let [a, b] = [1, info.steps.length];
if (range) {
  [a, b] = range.split('-').map(Number);
  b = b || a;
  if (!(a >= 1 && b >= a && b <= info.steps.length)) die(`steps ${range} out of range; the explainer has steps 1-${info.steps.length}`);
}
const t0 = info.steps[a - 1][0], t1 = info.steps[b - 1][1], frames = Math.max(1, Math.round((t1 - t0) * fps));

const shots = path.join(tmp, 'frames');
fs.mkdirSync(shots);
const started = Date.now();
for (let i = 0; i < frames; i++) {
  await js(`Motion.player.seek(${t0 + i / fps}); Motion.player.render(); true`);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  fs.writeFileSync(path.join(shots, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
  if (i % Math.max(1, Math.round(fps * 5)) === 0) process.stderr.write(`\rrecord: frame ${i + 1}/${frames}`);
}
process.stderr.write(`\rrecord: ${frames} frames in ${((Date.now() - started) / 1000).toFixed(1)}s        \n`);
ws.close();

// Narration: every clip of the chosen voice whose step falls in the range, delayed to its step's start.
const audio = [];
if (info.voice && kind !== 'gif') {
  const name = process.env.MOTION_VOICE || Object.keys(info.voice)[0];
  const set = info.voice[name];
  if (!set) die(`no voice named ${name}; this explainer has ${Object.keys(info.voice).join(', ')}`);
  set.forEach((c, k) => {
    if (!c || k < a - 1 || k > b - 1) return;
    const f = path.join(tmp, `a${k}.m4a`);
    fs.writeFileSync(f, Buffer.from(c.src.split(',')[1], 'base64'));
    audio.push({ f, ms: Math.round((info.steps[k][0] - t0) * 1000) });
  });
}

const args = ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(shots, 'f%05d.jpg')];
audio.forEach(x => args.push('-i', x.f));
const dur = ((t1 - t0)).toFixed(3);
if (kind === 'gif') {
  const width = Number(process.env.MOTION_GIF_WIDTH) || 960;
  args.push('-vf', `scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, '-loop', '0');
} else {
  if (audio.length) {
    const mix = audio.map((x, i) => `[${i + 1}:a]adelay=${x.ms}|${x.ms}[a${i}]`).join(';') +
      `;${audio.map((_, i) => `[a${i}]`).join('')}amix=inputs=${audio.length}:normalize=0[aout]`;
    args.push('-filter_complex', mix, '-map', '0:v', '-map', '[aout]');
  }
  args.push('-t', dur, '-pix_fmt', 'yuv420p');
  if (kind === 'mp4') args.push('-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', ...(audio.length ? ['-c:a', 'aac', '-b:a', '128k'] : []));
  else args.push('-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0', ...(audio.length ? ['-c:a', 'libopus', '-b:a', '96k'] : []));
}
args.push(path.resolve(out));
const enc = spawnSync('ffmpeg', args, { stdio: ['ignore', 'inherit', 'inherit'] });
try { proc.kill('SIGKILL'); } catch {}
if (enc.status !== 0) die('ffmpeg failed');
const size = (fs.statSync(out).size / 1e6).toFixed(1);
process.exitCode = 0;
console.log(`recorded ${out} (${dur}s, ${frames} frames at ${fps} fps, ${kind === 'gif' ? `${Number(process.env.MOTION_GIF_WIDTH) || 960}px wide` : `${W * scale}x${H * scale}`}${audio.length ? `, ${audio.length} narration clips` : ''}, ${size} MB)`);
process.exit(0);  // the Chrome child handle would otherwise keep node alive
