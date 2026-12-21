// A simulated DNS trace. The address blocks are reserved for documentation.
const cached = ['c1', 'c1t', 'c2', 'c2t', 'c3', 'c3t'];
const ip = '192.0.2.7';

const model = { archivo: 'dns-resolution.scene.js', titulo: 'Simulated lookup, illustrative timings',
  ubicacion: 'Stub and resolver. Root 84 ms, .com 66 ms, authority 10 ms, local resolver 5 ms. Example TTLs of 2 days and 300 seconds.', primaria: true };
const dns = { url: 'https://www.rfc-editor.org/rfc/rfc1034.html#section-5.3.3', titulo: 'RFC 1034', ubicacion: '§4.3.2 and §5.3.3, referrals and resolver algorithm', primaria: true };
const records = { url: 'https://www.rfc-editor.org/rfc/rfc1035.html', titulo: 'RFC 1035', ubicacion: '§3.2.1 TTL, §3.4.1 A, §4.2.1 UDP', primaria: true };
const testNet = { url: 'https://www.rfc-editor.org/rfc/rfc5737.html#section-3', titulo: 'RFC 5737', ubicacion: '§3, documentation address blocks', primaria: true };
const stale = { url: 'https://www.rfc-editor.org/rfc/rfc8767.html', titulo: 'RFC 8767', ubicacion: 'Serving stale data in exceptional conditions', primaria: true };

Motion.scene({
  detalle: 'profundo', investigacion: 2, grafica: 'rico', permitirNoVerificado: false,
  title: 'How DNS finds an IP · simulated lookup',
  subtitle: 'Stub resolver, recursive resolver, root, `.com`, authoritative, and the **TTL** caches that make it fast',
  eyebrow: 'Networking',
  elements: [
    // Your machine
    { id: 'pc', type: 'zone', x: 220, y: 400, w: 320, h: 560, label: 'Your computer', tone: 'teal' },
    { id: 'browser', type: 'box', x: 220, y: 250, w: 260, h: 110, label: 'Browser', sub: 'own DNS cache', icon: 'globe' },
    { id: 'stub', type: 'box', x: 220, y: 540, w: 260, h: 110, label: 'Stub resolver', sub: 'hosts file · OS cache', icon: 'laptop' },
    { id: 'b2s', type: 'arrow', from: 'browser', to: 'stub', label: 'getaddrinfo()' },

    // Lookup clock
    { id: 'ms', type: 'text', x: 690, y: 115, value: 0, fmt: '{} ms', size: 48, weight: 700 },
    { id: 'msCap', type: 'text', x: 690, y: 165, text: 'simulated lookup time', size: 18, tone: 'dim' },

    // Recursive resolver and its cache
    { id: 'resolver', type: 'box', x: 690, y: 330, w: 340, h: 120, label: 'Recursive resolver', sub: 'shared cache · example network', icon: 'server' },
    { id: 's2r', type: 'arrow', from: 'stub', to: 'resolver', label: 'UDP 53' },
    { id: 'cache', type: 'zone', x: 690, y: 640, w: 520, h: 230, label: 'Resolver cache', tone: 'info' },
    { id: 'c1', type: 'text', x: 450, y: 590, text: '.com → TLD servers', size: 18, mono: true, align: 'start' },
    { id: 'c1t', type: 'text', x: 930, y: 590, text: 'TTL 2 d', size: 18, mono: true, align: 'end', tone: 'dim' },
    { id: 'c2', type: 'text', x: 450, y: 650, text: 'example.com → ns.example.net', size: 18, mono: true, align: 'start' },
    { id: 'c2t', type: 'text', x: 930, y: 650, text: 'TTL 2 d', size: 18, mono: true, align: 'end', tone: 'dim' },
    { id: 'c3', type: 'text', x: 450, y: 710, text: 'example.com → ' + ip, size: 18, mono: true, align: 'start', tone: 'ok' },
    { id: 'c3t', type: 'text', x: 930, y: 710, value: 300, fmt: 'TTL {} s', size: 18, mono: true, align: 'end', tone: 'ok' },

    // The hierarchy
    { id: 'tree', type: 'zone', x: 1260, y: 400, w: 440, h: 620, label: 'DNS hierarchy' },
    { id: 'root', type: 'box', x: 1260, y: 200, w: 380, h: 110, label: 'Root servers', sub: 'referrals for top-level domains', icon: 'network' },
    { id: 'tld', type: 'box', x: 1260, y: 400, w: 380, h: 110, label: '.com TLD servers', sub: 'referrals for .com names', icon: 'layers' },
    { id: 'auth', type: 'box', x: 1260, y: 600, w: 380, h: 110, label: 'Authoritative', sub: 'example.com: ns.example.net', icon: 'database' },
    { id: 'q1', type: 'arrow', from: 'resolver', to: 'root', fromOffset: [170, -40] },
    { id: 'q2', type: 'arrow', from: 'resolver', to: 'tld', fromOffset: [170, 0] },
    { id: 'q3', type: 'arrow', from: 'resolver', to: 'auth', fromOffset: [170, 40] },

    { id: 'nRoot', type: 'note', x: 1260, y: 790, w: 440, tone: 'warn', title: 'Follow the delegation',
      text: 'This reply points to the .com servers. Our simulated resolver caches the referral for two days.' },
    { id: 'nProp', type: 'note', x: 1260, y: 790, w: 440, tone: 'warn', title: 'Caches can disagree',
      text: 'Cached copies can expire at different times. Some resolvers can serve stale data if the authority is unreachable.' },
  ],
  steps: [
    { title: 'You type example.com', say: 'We will use **simulated records and timings** for example.com. In this setup, the browser checks its own DNS cache and misses.',
      estado: 'verificado', fuente: [model, dns],
      do: [{ camera: 'pc', pad: 40, dur: .1 }, { show: 'pc' }, { show: 'browser' }, { set: 'browser', sub: 'own cache: miss', tone: 'warn' }, { pulse: 'browser', tone: 'warn', with: true }] },
    { title: 'The stub resolver sends one query', say: 'Here the **stub resolver** checks the hosts file and OS cache, then sends a query to a recursive resolver over UDP port 53.',
      estado: 'verificado', fuente: [model, records],
      do: [{ show: ['stub', 'b2s'] }, { flow: 'b2s', label: 'example.com?' }, { set: 'stub', sub: 'hosts ✗ · OS cache ✗', tone: 'warn' },
           { camera: ['pc', 'resolver'], pad: 100 }, { show: ['resolver', 's2r'], with: true }, { flow: 's2r', label: 'example.com A?' }] },
    { title: 'The recursive resolver does the legwork', say: 'Our **recursive resolver** has no cached answer. It follows the DNS hierarchy, starting at the root.',
      estado: 'verificado', fuente: [model, dns],
      do: [{ camera: 'canvas' }, { show: 'cache' }, { pulse: 'cache', tone: 'warn' }, { set: 'resolver', sub: 'cache: miss · walking the tree', tone: 'accent' },
           { show: ['ms', 'msCap'] }, { show: 'tree' }] },
    { title: 'Root: "ask .com"', say: 'The root sends a **referral** to the .com servers. A referral can include addresses for those servers.',
      estado: 'verificado', fuente: [model, dns],
      do: [{ show: ['root', 'q1'] }, { flow: 'q1', label: 'example.com?' }, { flow: 'q1', reverse: true, label: 'referral: .com servers', tone: 'accent' },
           { set: 'ms', value: 84, with: true }, { show: 'nRoot' }] },
    { title: 'The .com referral', say: 'The .com server returns another referral. In our example, it points to ns.example.net, the authority for example.com.',
      estado: 'verificado', fuente: [model, dns],
      do: [{ hide: 'nRoot' }, { show: ['tld', 'q2'] }, { flow: 'q2', label: 'example.com?' }, { flow: 'q2', reverse: true, label: 'referral: example.com NS', tone: 'accent' },
           { set: 'ms', value: 150, with: true }] },
    { title: 'Authoritative: the answer', say: 'The authority returns a sample **A record** and a **TTL** of 300 seconds. Both the address and lifetime are illustrative.',
      estado: 'verificado', fuente: [model, records, testNet],
      do: [{ show: ['auth', 'q3'] }, { flow: 'q3', label: 'example.com?' }, { flow: 'q3', reverse: true, label: 'A ' + ip + ' · TTL 300', tone: 'ok' },
           { set: 'auth', tone: 'ok', with: true }, { set: 'ms', value: 160, with: true }] },
    { title: 'Everyone caches on the way back', say: 'Our resolver caches two referrals for two days and the A record for five minutes. The modeled round trips total **165 ms**. The OS and browser also cache this answer.',
      estado: 'inferido', fuente: [model, records, dns],
      motivo: "Serial timings in this model add up to 84 + 66 + 10 + 5 = 165 ms.",
      do: [{ show: cached, fx: 'left', stagger: .15 }, { set: ['resolver', 'auth'], tone: 'plain' }, { set: 'resolver', sub: 'cache: 3 answers saved', with: true },
           { flow: 's2r', reverse: true, label: ip, tone: 'ok' }, { set: 'stub', sub: 'OS cache: example.com ✓', tone: 'ok' },
           { flow: 'b2s', reverse: true, label: ip, tone: 'ok' }, { set: 'browser', sub: 'connecting to ' + ip, tone: 'ok' },
           { set: 'ms', value: 165, with: true }] },
    { title: 'Next lookup: a cache hit', say: 'Another device asks while the answer is fresh. In this example the cached reply costs **one round trip**, 5 ms instead of 165.',
      estado: 'inferido', fuente: [model, dns],
      motivo: "The cache hit only uses the local 5 ms round trip in this example.",
      do: [{ set: ['stub', 'browser', 'resolver'], tone: 'plain' }, { set: 'resolver', sub: 'cache: hit', with: true }, { set: 'stub', sub: 'hosts file · OS cache', with: true },
           { set: 'browser', sub: 'own DNS cache', with: true }, { set: 'ms', value: 0, dur: .3, with: true },
           { focus: ['pc', 'browser', 'stub', 'b2s', 's2r', 'resolver', 'cache', 'ms', 'msCap', ...cached] },
           { flow: 's2r', label: 'example.com A?' }, { highlight: 'c3', tone: 'ok' }, { flow: 's2r', reverse: true, label: ip, tone: 'ok' },
           { set: 'ms', value: 5, with: true }] },
    { title: 'The TTL runs out', say: 'After 300 seconds the A record expires. The referrals are still fresh, so the resolver can ask the authority directly. Here that takes **15 ms** including the local round trip.',
      estado: 'inferido', fuente: [model, records, stale],
      motivo: "The two referrals are still fresh. One 10 ms query plus 5 ms to reach the resolver gives 15 ms.",
      do: [{ unhighlight: '*' }, { unfocus: true, with: true }, { set: 'c3t', value: 0, dur: 2.5, ease: 'linear' },
           { set: ['c3', 'c3t'], tone: 'bad' }, { hide: ['c3', 'c3t'] }, { set: 'c3t', value: 300, dur: .1 }, { set: ['c3', 'c3t'], tone: 'ok', dur: .1 },
           { set: 'ms', value: 0, dur: .3 }, { focus: ['resolver', 'cache', ...cached, 'auth', 'q3', 'ms', 'msCap'] }, { highlight: 'c2', tone: 'accent' }, { set: 'resolver', sub: 'A expired · referral cached', with: true },
           { flow: 'q3', label: 'example.com?' }, { flow: 'q3', reverse: true, label: 'A ' + ip + ' · TTL 300', tone: 'ok' },
           { show: ['c3', 'c3t'], fx: 'left' }, { set: 'ms', value: 15, with: true }] },
    { title: 'Caches expire at different times', say: 'When an address changes, some resolvers can still have a fresh copy of the old address. The **TTL** helps explain why users may see the change at different times.',
      estado: 'verificado', fuente: [model, records, stale, testNet],
      do: [{ unhighlight: '*' }, { unfocus: true, with: true }, { set: 'auth', sub: 'A changed → 203.0.113.7', tone: 'warn' }, { pulse: 'auth', tone: 'warn', with: true },
           { set: ['c3', 'c3t'], tone: 'warn' }, { set: 'resolver', sub: 'serves old IP until TTL ends', with: true }, { pulse: 'cache', tone: 'warn', with: true }, { show: 'nProp' }] },
  ],
});
