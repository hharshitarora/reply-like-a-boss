export function isSlack(): boolean {
  return location.host.endsWith('slack.com');
}

export function getActiveEditor(): HTMLElement | null {
  // Slack web editor may be contenteditable inside a div within an iframe or main DOM
  const selectorCandidates = [
    '[data-qa="message_input"] [contenteditable="true"]',
    '[data-qa="message_input"] div[role="textbox"]',
    'div.p-message_input_field [contenteditable="true"]'
  ];
  for (const sel of selectorCandidates) {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) return el;
  }
  return null;
}


