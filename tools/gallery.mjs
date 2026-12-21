// Rebuild the offline demos in docs/ or compare them with their sources.
// Reuse the embedded recordings so engine-only updates never need the voice model.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const docs = path.join(root, 'docs'), examples = path.join(root, 'examples');
const check = process.argv[2] === '--check';
if (process.argv.length !== (check ? 3 : 2)) throw Error('Usage: node tools/gallery.mjs [--check]');
const voices = {
  'idler-gears': ['af_heart'],
  'what-is-access': ['af_heart'],
  'que-es-access': ['ef_dora', 'em_alex', 'em_santa'],
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-gallery-'));
try {
  const pages = [];
  for (const file of fs.readdirSync(examples).filter(f => f.endsWith('.scene.js')).sort()) {
    const name = file.slice(0, -'.scene.js'.length);
    const page = path.join(docs, name + '.html'), build = path.join(tmp, name + '.html');
    let scene = path.join(examples, file);
    if (voices[name]) {
      const folder = name + '.voice', cached = path.join(examples, folder, 'voice.js');
      const old = fs.existsSync(page) ? fs.readFileSync(page, 'utf8') : '';
      const audio = !check && fs.existsSync(cached) ? fs.readFileSync(cached, 'utf8')
        : old.split('<script>\n').find(block => block.startsWith('Motion.voice = '))?.split('</script>')[0];
      const fix = 'Run bin/motion voice examples/' + file + ' and rebuild the gallery.';
      if (!audio) throw Error(name + ' has no recording. ' + fix);
      const sets = JSON.parse(audio.trim().replace(/^Motion\.voice = /, '').replace(/;$/, ''));
      if (Object.keys(sets).join() !== voices[name].join() ||
          Object.values(sets).some(clips => clips.some(clip => !clip?.src?.startsWith('data:audio/mp4;base64,') || !(clip.dur > 0)))) {
        throw Error(name + ' has a missing or unexpected voice. ' + fix);
      }
      const copy = path.join(tmp, file);
      fs.copyFileSync(scene, copy);
      scene = copy;
      fs.mkdirSync(path.join(tmp, folder));
      fs.writeFileSync(path.join(tmp, folder, 'voice.js'), audio);
    }
    const log = execFileSync(path.join(root, 'bin/motion'), ['build', scene, build], {
      encoding: 'utf8', env: { ...process.env, MOTION_REQUIRE_SOURCES: '1', MOTION_CLAIMS: '0' },
    });
    // Lint also catches a stale clip if the text has changed since the last recording.
    if (/^warn/m.test(log) || (!voices[name] && /^voice /m.test(log))) throw Error(name + '\n' + log);
    if (check && (!fs.existsSync(page) || !fs.readFileSync(page).equals(fs.readFileSync(build)))) {
      throw Error(name + ' is out of date. Run node tools/gallery.mjs.');
    }
    pages.push([build, page]);
    console.log(name, log.match(/^steps .+$/m)[0], log.match(/^duration .+$/m)[0], 'voices', voices[name]?.length || 0);
  }
  if (!check) for (const [build, page] of pages) fs.copyFileSync(build, page);
  console.log(check ? 'Verified' : 'Rebuilt', pages.length, 'demos');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
