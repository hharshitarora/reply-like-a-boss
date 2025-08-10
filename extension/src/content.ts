import { injectFab } from './fab';
import { detectEditors } from './detectEditors';

function main() {
  const teardown = detectEditors({
    onFocus: (el) => injectFab(el),
  });

  // Hot-reload friendly teardown if needed
  (window as any).__bossDialTeardown = teardown;
}

main();


