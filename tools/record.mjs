// Records a built explainer to MP4, WebM or GIF. One headless Chrome is driven over the DevTools protocol on a
// pipe (no network port): for each frame the player seeks to t and paints, then the page is captured, so the video
// is exactly what the player shows. Narration clips (the first voice, or MOTION_VOICE) are mixed in at their steps.
// usage: node record.mjs <chrome> <file.html> <out.mp4|.webm|.gif> <fps> <scale> [first-last step]
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [chrome, file, out, fpsArg, scaleArg, range] = process.argv.slice(2);
const fps = Number(fpsArg), scale = Number(scaleArg) || 1, W = 1600, H = 1000;
const gifWidth = Number(process.env.MOTION_GIF_WIDTH) || 960;  // bin/motion validates both env values
const kind = path.extname(out).slice(1);
// Encode next to the target, then rename: a failed or interrupted encode never replaces a good earlier video.
const part = path.join(path.dirname(path.resolve(out)), `.${path.basename(out)}.part.${kind}`);
let encoder = null, exitSignal = 0;
const die = msg => { console.error(`record: ${msg}`); process.exit(1); };

const tmp = fs.mkdtempSync(path.join(path.resolve(os.tmpdir()), 'motion-record-'));
const prof = path.join(tmp, 'profile');
// --remote-debugging-pipe: Chrome reads commands on fd 3 and answers on fd 4, NUL-separated JSON. Nothing listens
// on a port, so no other local program can drive this browser while it records.
const browser = chrome.includes(path.sep) ? path.resolve(chrome) : chrome;
const proc = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--force-prefers-no-reduced-motion', '--mute-audio', `--user-data-dir=${prof}`, '--remote-debugging-pipe', `--window-size=${W},${H}`,
  `--force-device-scale-factor=${scale}`, 'about:blank'], {
  // Keep scratch files in the private working directory. A long absolute TMPDIR can push
  // Chrome's Linux SingletonSocket past the Unix socket path limit before the first frame.
  cwd: tmp, env: { ...process.env, TMPDIR: process.platform === 'linux' ? '.' : tmp },
  stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
// Some Chrome builds never exit on their own, and their helpers outlive the main process: stop everything using
// this throwaway profile, then remove it.
let stopping = false;
const stopChrome = () => {
  if (stopping) return;
  stopping = true;
  try { proc.kill('SIGKILL'); } catch {}
  spawnSync('pkill', ['-f', prof]);
};
const cleanup = () => {
  encoder?.kill('SIGKILL');
  stopChrome();
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.rmSync(part, { force: true });
};
process.on('exit', cleanup);
// Ctrl-C, a timeout's SIGTERM or a closed terminal all exit through cleanup.
for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) process.on(sig, () => {
  if (!encoder) process.exit(code);
  exitSignal = code;
  encoder.kill('SIGKILL');  // wait for close before removing a file the encoder may still be writing
});
// A sleeping display can stall Chrome's screenshots for minutes; keep it awake while recording (macOS).
if (process.platform === 'darwin') spawn('caffeinate', ['-d', '-i', '-w', String(process.pid)], { stdio: 'ignore' }).on('error', () => {}).unref();

const [toChrome, fromChrome] = [proc.stdio[3], proc.stdio[4]];
proc.on('error', e => die(`could not start Chrome: ${e.message}`));
proc.once('exit', (code, signal) => {
  if (!stopping && !exitSignal) die(`Chrome exited unexpectedly (${signal || 'code ' + code})`);
});
toChrome.on('error', () => {});  // a dead Chrome is reported by the timeout below
let seq = 0, buf = '';
const waiting = new Map();
fromChrome.setEncoding('utf8');
fromChrome.on('data', chunk => {
  buf += chunk;
  for (let i; (i = buf.indexOf('\0')) >= 0; buf = buf.slice(i + 1)) {
    const m = JSON.parse(buf.slice(0, i));
    if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  }
});
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = ++seq;
  waiting.set(id, m => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
  toChrome.write(JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }) + '\0');
});
const within = (promise, ms, what) => Promise.race([promise,
  sleep(ms, null, { ref: false }).then(() => { throw new Error(`${what} took over ${ms / 1000}s`); })]);

// Attach to the page Chrome opened; every page command goes through this session.
const { targetInfos } = await within(send('Target.getTargets'), 15000, 'starting Chrome').catch(e => die(e.message));
const target = targetInfos.find(t => t.type === 'page') || die('Chrome opened no page');
const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
const page = (method, params) => send(method, params, sessionId);
const js = async expr => {
  const r = await page('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) die(`page error: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
  return r.result.value;
};

await page('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: scale, mobile: false });
await page('Page.navigate', { url: `file://${path.resolve(file)}?still` });
for (let i = 0; i < 100 && !(await js('!!(window.Motion && Motion.player)')); i++) await sleep(100);
if (!(await js('!!(window.Motion && Motion.player)'))) die(`${file} did not boot (run: motion check ${file})`);

const info = await js(`(() => { const C = Motion.player.C;
  return { total: C.total, steps: C.steps.map(s => [s.t0, s.t1]), voice: C.voice || null }; })()`);
let [a, b] = [1, info.steps.length];
if (range) {
  const [x, y] = range.split('-');  // '3' is one step; '2-0' is a backwards range, not step 2
  a = Number(x);
  b = y === undefined ? a : Number(y);
  if (!(a >= 1 && b >= a && b <= info.steps.length)) die(`steps ${range} out of range; the explainer has steps 1-${info.steps.length}`);
}
const t0 = info.steps[a - 1][0], t1 = info.steps[b - 1][1], frames = Math.max(1, Math.round((t1 - t0) * fps));
const dur = (t1 - t0).toFixed(3);

// Narration: every clip of the chosen voice whose step falls in the range, delayed to its step's start. Picked
// before capturing, so an unknown MOTION_VOICE fails in a second, not after every frame.
const audio = [];
const voiceName = info.voice && kind !== 'gif' ? process.env.MOTION_VOICE || Object.keys(info.voice)[0] : null;
if (voiceName && !info.voice[voiceName]) die(`no voice named ${voiceName}; this explainer has ${Object.keys(info.voice).join(', ')}`);
if (voiceName) info.voice[voiceName].forEach((c, k) => {
  if (!c || k < a - 1 || k > b - 1) return;
  const f = path.join(tmp, `a${k}.m4a`);
  fs.writeFileSync(f, Buffer.from(c.src.split(',')[1], 'base64'));
  audio.push({ f, ms: Math.round((info.steps[k][0] - t0) * 1000) });
});

let inputEnded = false, progress = false;
const encodeFailed = () => {
  if (progress) process.stderr.write('\n');
  die('ffmpeg failed');
};
const ffmpeg = (args, stream = false) => new Promise(resolve => {
  const child = encoder = spawn('ffmpeg', args, { stdio: [stream ? 'pipe' : 'ignore', 'inherit', 'inherit'] });
  let inputFailed = false;
  child.stdin?.on('error', () => {
    inputFailed = true;
    child.kill('SIGKILL');
  });
  child.once('error', encodeFailed);
  child.once('close', code => {
    encoder = null;
    if (exitSignal) process.exit(exitSignal);
    // A pipe can close without ever sending drain, even while Chrome is still capturing.
    if (code !== 0 || inputFailed || (stream && !inputEnded)) encodeFailed();
    resolve();
  });
});
const shots = path.join(tmp, 'frames');
let encoded;
if (kind === 'gif') fs.mkdirSync(shots);  // a GIF needs the frames twice (palette, then encode), so they go to disk
else {
  // MP4/WebM: frames stream into ffmpeg while the next one is captured; nothing goes to disk.
  const args = ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-'];
  audio.forEach(x => args.push('-i', x.f));
  if (audio.length) {
    const mix = audio.map((x, i) => `[${i + 1}:a]adelay=${x.ms}|${x.ms}[a${i}]`).join(';') +
      `;${audio.map((_, i) => `[a${i}]`).join('')}amix=inputs=${audio.length}:normalize=0[aout]`;
    args.push('-filter_complex', mix, '-map', '0:v', '-map', '[aout]');
  }
  args.push('-t', dur, '-pix_fmt', 'yuv420p');
  if (kind === 'mp4') args.push('-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', ...(audio.length ? ['-c:a', 'aac', '-b:a', '128k'] : []));
  else args.push('-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0', ...(audio.length ? ['-c:a', 'libopus', '-b:a', '96k'] : []));
  args.push(part);
  encoded = ffmpeg(args, true);
}

const started = Date.now();
for (let i = 0; i < frames; i++) {
  let data;
  for (let tries = 1; !data; tries++) {
    await js(`Motion.player.seek(${t0 + i / fps}); Motion.player.render(); true`);
    try { ({ data } = await within(page('Page.captureScreenshot', { format: 'jpeg', quality: 92 }), 15000, 'a screenshot')); }
    catch (e) { if (tries === 3) die(`frame ${i + 1}: ${e.message}, three times in a row`); }
  }
  const jpeg = Buffer.from(data, 'base64');
  if (!encoder) fs.writeFileSync(path.join(shots, `f${String(i).padStart(5, '0')}.jpg`), jpeg);
  else await new Promise((res, rej) => encoder.stdin.write(jpeg, err => err ? rej(err) : res())).catch(() => {
    encoder.kill('SIGKILL');
    return encoded;  // close reports the failure and exits; no more frames are captured
  });
  if (i % Math.max(1, Math.round(fps * 5)) === 0) {
    process.stderr.write(`\rrecord: frame ${i + 1}/${frames}`);
    progress = true;
  }
}
process.stderr.write(`\rrecord: ${frames} frames in ${((Date.now() - started) / 1000).toFixed(1)}s        \n`);
progress = false;
stopChrome();  // frees its memory for the encode

if (encoder) {
  inputEnded = true;
  encoder.stdin.end();
  await encoded;
} else {
  // Two passes over the frames on disk: a one-pass palettegen holds every frame in memory until the end (GBs).
  const input = ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(shots, 'f%05d.jpg')];
  const palette = path.join(tmp, 'palette.png'), fit = `scale=${gifWidth}:-1:flags=lanczos`;
  await ffmpeg([...input, '-vf', `${fit},palettegen=stats_mode=diff`, palette]);
  await ffmpeg([...input, '-i', palette, '-lavfi', `${fit}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4`, '-loop', '0', part]);
}
fs.renameSync(part, out);
const size = (fs.statSync(out).size / 1e6).toFixed(1);
console.log(`recorded ${out} (${dur}s, ${frames} frames at ${fps} fps, ${kind === 'gif' ? `${gifWidth}px wide` : `${W * scale}x${H * scale}`}${audio.length ? `, ${audio.length} narration clips` : ''}, ${size} MB)`);
process.exit(0);  // the Chrome child handle would otherwise keep node alive
