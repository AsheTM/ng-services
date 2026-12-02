/**
 * A fake `WakeLockSentinel`, for the specs
 */
export class WakeLockSentinelMock extends EventTarget {

  released: boolean = false;
  readonly type: WakeLockType = 'screen';
  onrelease: null = null;

  async release(): Promise<void> {
    if (!this.released) {
      this.released = true;
      this.dispatchEvent(new Event('release'));
    }
  }

}

/**
 * A fake `navigator.wakeLock`, for the specs
 */
export class WakeLockMock {

  readonly sentinels: WakeLockSentinelMock[] = [];
  error: Error | null = null;

  async request(type: WakeLockType): Promise<WakeLockSentinel> {
    if (type !== 'screen') {
      throw new TypeError(`Unknown wake lock type: ${type}`);
    }
    if (this.error) {
      throw this.error;
    }

    const sentinel = new WakeLockSentinelMock();

    this.sentinels.push(sentinel);

    return sentinel as unknown as WakeLockSentinel;
  }

  get active(): WakeLockSentinelMock[] {
    return this.sentinels.filter((sentinel: WakeLockSentinelMock) => !sentinel.released);
  }

}

/**
 * Sets `document.visibilityState` and fires `visibilitychange`; returns a function that restores the real value
 */
export function setVisibilityMock(state: DocumentVisibilityState): () => void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));

  return () => {
    delete (document as { visibilityState?: DocumentVisibilityState }).visibilityState;
  };
}
