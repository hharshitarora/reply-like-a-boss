import { injectFab } from './fab';
import { detectEditors } from './detectEditors';
import { initUsageStorage } from './usage';

function main() {
  // Initialize client caps counters (soft enforcement only)
  initUsageStorage();

  const teardown = detectEditors({
    onFocus: (el) => injectFab(el),
  });

  // Hot-reload friendly teardown if needed
  (window as any).__bossDialTeardown = teardown;
}

main();


