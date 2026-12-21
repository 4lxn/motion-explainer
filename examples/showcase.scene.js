// Resource showcase: icons, kinetic type, frames, charts, the hud theme and effects in one short story.
// These values are design inputs. They make no claim about a real deployment.
const demo = { archivo: 'showcase.scene.js', titulo: 'Fictional release', ubicacion: 'Demo terminal, stage times, status screen and daily error series', primaria: true };
const pushDocs = { url: 'https://git-scm.com/docs/git-push', titulo: 'Git · git push', ubicacion: 'Description' };

const before = [14, 11, 9, 12], after = [6, 4, 3, 2];
const total = times => times.reduce((sum, t) => sum + t, 0);
const stages = ['build', 'test', 'scan', 'ship'], labels = ['Build', 'Test', 'Scan', 'Deploy'];
const icons = ['package', 'check', 'shield', 'rocket'], colors = ['teal', 'info', 'ok', 'accent'];
const route = ['a1', 'a2', 'a3', 'a4'];

Motion.scene({
  detalle: 'medio', investigacion: 1, grafica: 'extra rico', permitirNoVerificado: false,
  title: 'From git push to production',
  subtitle: 'Where did the 31 minutes go? Follow the same four jobs through two simulated runs.',
  theme: 'hud',
  backdrop: 'grid',
  elements: [
    { id: 'dust', type: 'particles', x: 800, y: 450, w: 1600, h: 900, n: 70, mode: 'drift', alpha: .55 },
    { id: 'hero', type: 'title', x: 170, y: 410, kicker: 'Simulated release', text: 'From git push to production', size: 84, maxw: 1100 },

    { id: 'term', type: 'frame', kind: 'terminal', x: 560, y: 330, w: 760, h: 300, title: 'zsh  ~/app', typed: 0,
      lines: ['$ git push origin main', 'Enumerating objects: 42, done.', 'To github.com:team/app.git', '   9f2c1a0..7d4e3b2  main -> main', '$ '] },
    { id: 'repo', type: 'box', x: 1250, y: 330, w: 220, h: 120, icon: 'git-branch', label: 'Repository', tone: 'accent' },
    { id: 'push', type: 'arrow', from: 'term', to: 'repo', label: 'push', glow: true },

    ...stages.map((id, i) => ({ id, type: 'box', x: 260 + i * 360, y: 669, w: 250, h: 152,
      icon: icons[i], label: labels[i], sub: before[i] + ' min', size: 29, subSize: 21, tone: colors[i] })),
    ...route.map((id, i) => ({ id, type: 'arrow', from: i ? stages[i - 1] : 'repo', to: stages[i], glow: i === 3 })),
    { id: 'counter', type: 'text', x: 922, y: 305, size: 56, weight: 750,
      text: 'First run  ·  ' + total(before) + ' minutes', tone: 'fg' },
    { id: 'times', type: 'chart', kind: 'bar', x: 800, y: 262, w: 1050, h: 274, data: before,
      labels, fmt: '{} min', max: 16 },
    { id: 'saved', type: 'text', x: 800, y: 484, size: 40, tone: 'fg', markTone: 'ok',
      text: total(before) + ' → ' + total(after) + ' minutes   ·   ' + (total(before) - total(after)) + ' saved' },

    { id: 'site', type: 'frame', kind: 'browser', x: 800, y: 330, w: 720, h: 380, title: 'status.example.com' },
    { id: 'okicon', type: 'icon', name: 'shield-check', x: 800, y: 270, size: 72, tone: 'ok', fx: 'bounce' },
    { id: 'oktext', type: 'text', x: 800, y: 390, text: 'All systems operational', size: 36, fx: 'type', markTone: 'ok' },

    { id: 'errs', type: 'chart', kind: 'line', x: 800, y: 300, w: 760, h: 280, data: [9, 7, 8, 4, 3, 1, .5],
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], tone: 'ok', values: true, decimals: 1, fmt: '{}%' },
    { id: 'done', type: 'title', x: 800, y: 650, align: 'middle', kicker: 'Status', text: 'Shipped.', size: 72, fx: 'scramble', tone: 'ok' },
    { id: 'pop', type: 'particles', x: 800, y: 650, w: 700, h: 320, n: 48, mode: 'burst', tone: 'ok', size: 3 },
  ],
  steps: [
    { title: 'A release in six steps',
      estado: 'verificado', fuente: demo,
      say: 'A **simulated release** takes 46 minutes. The next run takes 15. Which stage saves the most time?',
      do: [{ show: 'dust', dur: 1.2 }, { show: 'hero', with: true }] },

    { title: 'Push',
      estado: 'verificado', fuente: [demo, pushDocs],
      say: 'It starts in the terminal. **git push** sends the commit to the shared repository.',
      do: [{ hide: 'hero' }, { show: 'term' }, { set: 'term', typed: 1, dur: 2.6, ease: 'linear' },
           { show: 'repo', fx: 'zoom' }, { show: 'push' }, { flow: 'push' }] },

    { title: 'Four jobs in sequence',
      estado: 'inferido', fuente: demo, motivo: 'The four jobs run in series. The first run takes 14 + 11 + 9 + 12 = 46 minutes.',
      say: 'The pipeline builds, tests, scans and deploys. Each job waits for the last one to finish. Their times add up to **46 minutes**.',
      do: [{ hide: ['term', 'push'] }, { move: 'repo', x: 260, y: 305 }, { show: stages, stagger: .14 },
           { show: route, stagger: .12 }, { flow: route }, { show: 'counter' }] },

    { title: 'Where the time went',
      estado: 'inferido', fuente: demo,
      motivo: 'The second run takes 6 + 4 + 3 + 2 = 15 minutes. The four savings are 8, 7, 6 and 10 minutes, or 31 in total.',
      say: 'The same four jobs now finish in **15 minutes**. Deploy saves the most, dropping from twelve minutes to two. The chart tells us where time changed. It cannot tell us why.',
      do: [{ hide: ['repo', 'a1', 'counter'] }, { show: 'times' },
           { set: 'times', data: after, dur: 1.4, ease: 'smooth', at: 2 },
           ...stages.map((id, i) => ({ set: id, sub: before[i] + ' → ' + after[i] + ' min', with: true, dur: 1.4 })),
           { show: 'saved', fx: 'words' }, { set: 'saved', mark: 1, dur: .8 }, { pulse: 'ship', tone: 'accent' }] },

    { title: 'Check the release',
      estado: 'verificado', fuente: demo,
      say: 'Our example status page reports that all systems are operational. That is a snapshot. What happens over the next seven days?',
      do: [{ hide: ['times', 'saved'] }, { show: 'site' }, { show: 'okicon' }, { show: 'oktext' }, { set: 'oktext', mark: 1 }] },

    { title: 'Shipped',
      estado: 'verificado', fuente: demo,
      say: 'In this example, the error rate rose on Wednesday but ended the week lower, at 0.5%.',
      do: [{ hide: ['site', 'okicon', 'oktext', ...stages, ...route.slice(1)] }, { show: 'errs' },
           { show: 'done' }, { show: 'pop', with: true, dur: 1.4 }] },
  ],
});
