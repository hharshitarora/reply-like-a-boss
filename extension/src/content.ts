import { injectFab } from './fab';
import { detectEditors } from './detectEditors';

function main() {
  // Initialize client caps counters
  const todayKey = `bd-day-${new Date().toISOString().slice(0,10)}`;
  if (!localStorage.getItem('bd-session-count')) localStorage.setItem('bd-session-count', '0');
  if (!localStorage.getItem(todayKey)) localStorage.setItem(todayKey, '0');

  const teardown = detectEditors({
    onFocus: (el) => injectFab(el),
  });

  // Hot-reload friendly teardown if needed
  (window as any).__bossDialTeardown = teardown;
}

main();


