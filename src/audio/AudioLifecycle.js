export class AudioLifecycle {
  constructor({
    audio,
    isActive,
    onBackground = () => {},
    onForeground = () => {},
    onError = () => {},
    documentRef = globalThis.document,
    windowRef = globalThis.window
  }) {
    this.audio = audio;
    this.isActive = isActive;
    this.onBackground = onBackground;
    this.onForeground = onForeground;
    this.onError = onError;
    this.document = documentRef;
    this.window = windowRef;
    this.handleVisibility = this.handleVisibility.bind(this);
    this.handlePageHide = this.handlePageHide.bind(this);
    this.handlePageShow = this.handlePageShow.bind(this);
  }

  start() {
    this.document.addEventListener('visibilitychange', this.handleVisibility);
    this.window.addEventListener('pagehide', this.handlePageHide);
    this.window.addEventListener('pageshow', this.handlePageShow);
  }

  stop() {
    this.document.removeEventListener('visibilitychange', this.handleVisibility);
    this.window.removeEventListener('pagehide', this.handlePageHide);
    this.window.removeEventListener('pageshow', this.handlePageShow);
  }

  async handleVisibility() {
    if (this.document.hidden) {
      await this.suspend();
    } else {
      await this.restore();
    }
  }

  async handlePageHide() {
    await this.suspend();
  }

  async handlePageShow() {
    await this.restore();
  }

  async suspend() {
    try {
      await this.audio.suspend();
    } catch (error) {
      this.onError(error);
    } finally {
      this.onBackground();
    }
  }

  async restore() {
    if (!this.isActive()) return;
    try {
      await this.audio.resume();
      this.onForeground();
    } catch (error) {
      this.onError(error);
    }
  }
}
