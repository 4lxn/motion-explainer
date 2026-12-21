// Image tests: a local file is embedded at build time and drawn, with its caption; test/run.sh builds this.
Motion.scene({ title: 'Images', elements: [
  { id: 'pic', type: 'image', src: 'logo.svg', x: 500, y: 420, w: 480, h: 320, label: 'Our dashboard' },
  { id: 'cov', type: 'image', src: 'logo.svg', x: 1150, y: 420, w: 400, h: 200, fit: 'cover', radius: 24 },
  { id: 'a', type: 'arrow', from: 'pic', to: 'cov', label: 'zoom' },
], steps: [{ title: 'both', say: 'Two images.', do: [{ show: ['pic', 'cov', 'a'] }, { flow: 'a' }] }] });
document.addEventListener('DOMContentLoaded', () => {
  const out = document.getElementById('lint'), st = Motion.player.stage;
  let pass = 0;
  const ok = (name, cond, info) => { if (cond) pass++; else out.textContent += `error test: ${name}${info === undefined ? '' : ` (got ${JSON.stringify(info)})`}\n`; };
  Motion.player.seek(Motion.player.C.steps[0].rest); Motion.player.render();
  const img = st.nodes.pic.img, cov = st.nodes.cov.img;
  ok('the file is embedded as a data URI', /^data:image\/svg\+xml;base64,/.test(img.getAttribute('href')), img.getAttribute('href').slice(0, 30));
  ok('contain keeps the whole image, cover fills the box', img.getAttribute('preserveAspectRatio') === 'xMidYMid meet' && cov.getAttribute('preserveAspectRatio') === 'xMidYMid slice');
  ok('the image is sized and clipped to its box', +img.getAttribute('width') === 480 && img.getAttribute('clip-path').startsWith('url(#clip'));
  ok('the caption shows under the image', st.nodes.pic.lab.textContent === 'Our dashboard');
  out.textContent += `test-pass ${pass}\n`;
});
