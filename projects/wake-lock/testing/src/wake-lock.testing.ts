import { DestroyRef, EnvironmentProviders, Injectable, inject, makeEnvironmentProviders } from '@angular/core';
import { ɵWAKE_LOCK_API } from '@ashetm/ng-wake-lock';
import { Nullable } from '@ashetm/types';


class FakeSentinel extends EventTarget {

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
 * Controls the fake wake lock of `provideWakeLockTesting()`
 */
@Injectable()
export class WakeLockTestingController {

  #sentinels: FakeSentinel[] = [];
  #error: Nullable<Error> = null;
  #requests: number = 0;

  /** @internal the fake `navigator.wakeLock` */
  readonly api: WakeLock = {
    request: async (): Promise<WakeLockSentinel> => {
      this.#requests++;
      if (this.#error) {
        throw this.#error;
      }

      const sentinel: FakeSentinel = new FakeSentinel();

      this.#sentinels.push(sentinel);

      return sentinel as unknown as WakeLockSentinel;
    }
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      // Restore the real `document.visibilityState`
      delete (document as { visibilityState?: DocumentVisibilityState }).visibilityState;
    });
  }

  /**
   * Whether the fake browser holds a lock
   */
  get active(): boolean {
    return this.#sentinels.some((sentinel: FakeSentinel) => !sentinel.released);
  }

  /**
   * How many lock requests the browser received
   */
  get requests(): number {
    return this.#requests;
  }

  /**
   * The browser releases the lock itself (e.g. battery saver)
   */
  release(): Promise<void> {
    return Promise.all(this.#sentinels.map((sentinel: FakeSentinel) => sentinel.release())).then(() => undefined);
  }

  /**
   * The next requests fail with `error`, until `fail(null)`
   */
  fail(error: Nullable<Error>): void {
    this.#error = error;
  }

  /**
   * The page becomes hidden or visible (`document.visibilityState` and `visibilitychange`)
   */
  setVisibility(state: DocumentVisibilityState): void {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    document.dispatchEvent(new Event('visibilitychange'));
  }

}

/**
 * Replaces the browser's Screen Wake Lock API with a fake, controlled by `WakeLockTestingController`.
 * `supported: false`: a browser without the API. `error`: every request fails with it (see `fail()`).
 */
export function provideWakeLockTesting(options: { supported?: boolean, error?: Error } = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    WakeLockTestingController,
    {
      provide: ɵWAKE_LOCK_API,
      useFactory: () => {
        const controller: WakeLockTestingController = inject(WakeLockTestingController);

        controller.fail(options.error ?? null);

        return options.supported === false ? null : controller.api;
      }
    }
  ]);
}
