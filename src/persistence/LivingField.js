import { LivingForm } from '../visual/LivingForm.js';

export function findSelectedLivingForm(forms, shapes, selectedShapeId) {
  const selectedLivingId = shapes.find((entry) => entry.id === selectedShapeId)?.livingId;
  return forms.find((form) => form.id === selectedLivingId) || null;
}

export function createLivingSystem({ state, storage, uiSound }) {
  const living = {
    forms: [],
    cultivate: false,
    lastCultivateSave: 0
  };
  let cultivateInterval = null;

  function addLivingForm(entry, type = entry.type) {
    if (!entry?.mesh || entry.livingId) return;
    const form = new LivingForm({
      type,
      color1: state.primaryColor,
      color2: state.secondaryColor,
      mesh: entry.mesh
    });
    form.baseScale = entry.baseScale || entry.mesh.scale.x;
    living.forms.push(form);
    entry.livingId = form.id;
  }

  function attach(visualEngine) {
    if (!visualEngine) return;
    visualEngine.onShapeAdded = (entry) => addLivingForm(entry);
    visualEngine.onShapeRemoved = (entry) => {
      const index = living.forms.findIndex((form) => form.id === entry.livingId);
      if (index >= 0) living.forms.splice(index, 1);
    };
    visualEngine.onFrame = (dt, bands) => {
      living.forms.forEach((form) => form.tick(dt, bands, state.pulse));
    };
    visualEngine.shapes.forEach((entry) => addLivingForm(entry));
    window.__living = living;

    try {
      const raw = storage.getItem('artflow-living-field');
      if (raw) {
        const data = JSON.parse(raw);
        console.info('[Living] Saved field contains', data.forms?.length || 0, 'organisms');
      }
    } catch (error) {
      console.error('Could not inspect the saved living field.', error);
    }
  }

  function saveLivingField() {
    const data = {
      schema: 'artflow-organism-field-v1',
      savedAt: new Date().toISOString(),
      forms: living.forms.map((form) => form.toJSON())
    };
    try {
      storage.setItem('artflow-living-field', JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Could not save the living field.', error);
      return false;
    }
  }

  function exportOrganism(id) {
    const form = living.forms.find((candidate) => candidate.id === id);
    if (!form) return;
    const blob = new Blob([JSON.stringify(form.toJSON(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `organism-${form.type}-${form.id.slice(-6)}.organism.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  function toggleCultivate() {
    living.cultivate = !living.cultivate;
    const button = document.getElementById('btn-cultivate');
    if (button) {
      button.textContent = living.cultivate ? '● CULTIVATING' : 'CULTIVATE';
      button.classList.toggle('primary', living.cultivate);
    }
    if (!living.cultivate) {
      clearInterval(cultivateInterval);
      cultivateInterval = null;
      return;
    }

    uiSound.whoosh();
    if (!cultivateInterval) {
      cultivateInterval = setInterval(() => {
        if (!living.cultivate) return;
        const bands = {
          bass: 0.1 + Math.random() * 0.15,
          mid: 0.1 + Math.random() * 0.1,
          high: Math.random() * 0.08
        };
        living.forms.forEach((form) => form.tick(0.25, bands, state.pulse));
        if (Date.now() - living.lastCultivateSave > 30000) {
          if (saveLivingField()) living.lastCultivateSave = Date.now();
        }
      }, 250);
    }
  }

  const toolbox = document.getElementById('toolbox');
  if (toolbox && !document.getElementById('btn-cultivate')) {
    const section = document.createElement('div');
    section.className = 'panel-section compact';
    section.innerHTML = `
      <button id="btn-cultivate" class="ghost full" title="Let the forms evolve autonomously">CULTIVATE</button>
      <button id="btn-export-organism" class="ghost full" title="Export selected living form">EXPORT .ORGANISM</button>
    `;
    toolbox.appendChild(section);
    document.getElementById('btn-cultivate').onclick = toggleCultivate;
    document.getElementById('btn-export-organism').onclick = () => {
      const selectedForm = findSelectedLivingForm(living.forms, state.shapes, state.selectedId);
      if (selectedForm) {
        exportOrganism(selectedForm.id);
        uiSound.click();
      }
    };
  }

  return { living, attach, saveLivingField };
}
