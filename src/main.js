import { AudioEngine } from './audio/AudioEngine.js';
import { AudioLifecycle } from './audio/AudioLifecycle.js';
import { state } from './appState.js';
import { createLivingSystem } from './persistence/LivingField.js';
import { configureStorage, StorageQuotaError, VersionedStorage } from './persistence/Storage.js';
import { setupLanguageController } from './sensors/LanguageController.js';
import { showMessagePanel } from './ui/MessagePanel.js';
import { createStudioUI } from './ui/StudioUI.js';
import { uiSound } from './ui/feedback.js';

const storage = new VersionedStorage(window.localStorage, (error) => {
  console.error('Browser storage operation failed.', error);
  const title = error instanceof StorageQuotaError ? 'Browser storage is full' : 'Browser storage issue';
  showMessagePanel(title, error.message || 'The browser could not access saved data.');
});
configureStorage(storage);

const audio = new AudioEngine();
const livingSystem = createLivingSystem({ state, storage, uiSound });

setupLanguageController({
  living: livingSystem.living,
  showMessagePanel,
  uiSound
});

const studio = createStudioUI({
  audio,
  storage,
  showMessagePanel,
  onVisualReady: livingSystem.attach
});

const audioLifecycle = new AudioLifecycle({
  audio,
  isActive: () => state.playing || state.micRecording || state.recorder?.state === 'recording',
  onBackground: studio.pauseAudioScheduling,
  onForeground: studio.resumeAudioScheduling,
  onError: (error) => {
    console.error('Audio context lifecycle operation failed.', error);
    showMessagePanel('Audio needs attention', error.message || 'Audio could not be resumed.');
  }
});
audioLifecycle.start();
