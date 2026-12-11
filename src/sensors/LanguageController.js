import { EventWatcher } from './EventWatcher.js';

export function setupLanguageController({ living, showMessagePanel, uiSound }) {
  const eventWatcher = new EventWatcher(() => living.forms);
  eventWatcher.start();
  document.addEventListener('pointerdown', () => eventWatcher.notifyTouch(), { passive: true });

  window.showOrganismDictionary = (formId) => {
    const form = living.forms.find((candidate) => candidate.id === formId) || living.forms.at(-1);
    if (!form) {
      showMessagePanel('No living form yet', 'Add a shape first, then open its private-language hints.');
      return;
    }

    form.initLanguage();
    const entries = form.getDictionary();
    if (!entries.length) {
      showMessagePanel(
        'Private language · hints',
        'This organism has not invented any signals yet.\n\nInteract with the world — change light, plug in the charger, lay the phone flat or face-down, make sound, touch the canvas, or simply leave and return.\n\nThe first time it experiences each event it will invent a private signal. After that it will always use the same signal for that event.'
      );
      return;
    }

    const dictionary = entries.map((entry) =>
      `${entry.meaning}\n→ ${entry.signal}\n[${entry.modalities || 'visual'}] · seen ${entry.timesSeen}× · since ${entry.invented}`
    ).join('\n\n');
    showMessagePanel(
      'Private language · hints',
      `Only you share this history.\n\n${dictionary}\n\nSignals were invented at the moment of first shared experience and remain stable.`
    );
  };

  const toolbox = document.getElementById('toolbox');
  if (toolbox && !document.getElementById('btn-language')) {
    const section = document.createElement('div');
    section.className = 'panel-section compact';
    section.innerHTML = '<button id="btn-language" class="ghost full" title="View this organism’s private language">LANGUAGE / HINTS</button>';
    toolbox.appendChild(section);
    document.getElementById('btn-language').onclick = () => {
      window.showOrganismDictionary();
      uiSound.tick();
    };
  }

  return eventWatcher;
}
