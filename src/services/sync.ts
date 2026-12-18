import type { StageStateSnapshot, SyncMessage } from '../types/domain';

const CHANNEL_NAME = 'undian_live_stage_v1';
const STORAGE_SNAPSHOT_KEY = 'undian_stage_snapshot_lite';

/**
 * Dual-channel cross-window bridge designed specifically to work reliably on:
 * 1. Direct offline `file://` execution (using `window.open` reference + `postMessage('*', ...)`)
 * 2. Localhost / HTTP execution (`BroadcastChannel` + `postMessage`)
 */
class StageSyncBridge {
  private displayWindow: Window | null = null;
  private channel: BroadcastChannel | null = null;
  private latestState: StageStateSnapshot | null = null;
  private connectionListeners = new Set<(connected: boolean) => void>();
  private stateListeners = new Set<(state: StageStateSnapshot) => void>();
  private watchTimer: number | null = null;

  constructor() {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (ev) => this.handleIncomingMessage(ev.data, null);
      }
    } catch {
      this.channel = null;
    }

    window.addEventListener('message', (ev) => {
      this.handleIncomingMessage(ev.data, ev.source as Window | null);
    });

    window.addEventListener('storage', (ev) => {
      if (ev.key === STORAGE_SNAPSHOT_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as SyncMessage;
          this.handleIncomingMessage(parsed, null);
        } catch {
          // Ignore malformed payloads
        }
      }
    });
  }

  private handleIncomingMessage(raw: unknown, sourceWindow: Window | null): void {
    if (!raw || typeof raw !== 'object' || !('type' in raw)) return;
    const msg = raw as SyncMessage;

    if (msg.type === 'DISPLAY_READY') {
      if (sourceWindow && sourceWindow !== window) {
        this.displayWindow = sourceWindow;
        this.startWatchingDisplayWindow();
        this.notifyConnection(true);
      }
      if (this.latestState) {
        this.broadcastStageState(this.latestState);
      }
      return;
    }

    if (msg.type === 'STAGE_STATE' && msg.payload) {
      this.stateListeners.forEach((cb) => cb(msg.payload));
    }
  }

  openDisplayWindow(): boolean {
    const baseUrl = window.location.href.split('#')[0];
    const targetUrl = `${baseUrl}#display`;

    if (this.displayWindow && !this.displayWindow.closed) {
      this.displayWindow.focus();
      if (this.latestState) {
        this.broadcastStageState(this.latestState);
      }
      this.notifyConnection(true);
      return true;
    }

    const win = window.open(
      targetUrl,
      'UndianStageDisplayWindow',
      'popup=yes,width=1280,height=720,menubar=no,toolbar=no,location=no,status=no'
    );

    if (!win) {
      return false;
    }

    this.displayWindow = win;
    this.notifyConnection(true);
    this.startWatchingDisplayWindow();

    // Send initial snapshot pulses while the new window finishes mounting
    [150, 450, 900].forEach((delay) => {
      window.setTimeout(() => {
        if (this.latestState && this.displayWindow && !this.displayWindow.closed) {
          this.displayWindow.postMessage(
            { type: 'STAGE_STATE', payload: this.latestState } satisfies SyncMessage,
            '*'
          );
        }
      }, delay);
    });

    return true;
  }

  private startWatchingDisplayWindow(): void {
    if (this.watchTimer !== null) {
      window.clearInterval(this.watchTimer);
    }
    this.watchTimer = window.setInterval(() => {
      const alive = Boolean(this.displayWindow && !this.displayWindow.closed);
      if (!alive) {
        this.displayWindow = null;
        this.notifyConnection(false);
        if (this.watchTimer !== null) {
          window.clearInterval(this.watchTimer);
          this.watchTimer = null;
        }
      }
    }, 1000);
  }

  isDisplayConnected(): boolean {
    return Boolean(this.displayWindow && !this.displayWindow.closed);
  }

  onConnectionChange(listener: (connected: boolean) => void): () => void {
    this.connectionListeners.add(listener);
    listener(this.isDisplayConnected());
    return () => {
      this.connectionListeners.delete(listener);
    };
  }

  private notifyConnection(connected: boolean): void {
    this.connectionListeners.forEach((cb) => cb(connected));
  }

  broadcastStageState(snapshot: StageStateSnapshot): void {
    this.latestState = snapshot;
    const message: SyncMessage = { type: 'STAGE_STATE', payload: snapshot };

    if (this.displayWindow && !this.displayWindow.closed) {
      try {
        this.displayWindow.postMessage(message, '*');
      } catch {
        // Ignore cross-window transient errors
      }
    }

    if (this.channel) {
      try {
        this.channel.postMessage(message);
      } catch {
        // Ignore BroadcastChannel errors on opaque origins
      }
    }
  }

  announceDisplayReady(): void {
    const readyMsg: SyncMessage = { type: 'DISPLAY_READY' };
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage(readyMsg, '*');
      } catch {
        // Ignore
      }
    }
    if (this.channel) {
      try {
        this.channel.postMessage(readyMsg);
      } catch {
        // Ignore
      }
    }
  }

  subscribeStageState(listener: (state: StageStateSnapshot) => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }
}

export const stageSync = new StageSyncBridge();
