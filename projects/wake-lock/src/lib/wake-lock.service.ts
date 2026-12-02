import { computed, DestroyRef, DOCUMENT, inject, Injectable, Signal, signal, WritableSignal } from '@angular/core';
import { Nullable } from '@ashetm/types';

import { WAKE_LOCK_API } from './wake-lock.api';
import { WAKE_LOCK_CONFIG } from './wake-lock.token';
import { WakeLockStatus } from './wake-lock.type';


/**
 * Keeps the screen on with the Screen Wake Lock API.
 *
 * One lock for the whole application: each `request()` must be matched by a `release()`,
 * and the screen can turn off again once every request is released.
 * Does nothing during server-side rendering.
 */
@Injectable({ providedIn: 'root' })
export class WakeLockService {

  readonly #api: Nullable<WakeLock> = inject(WAKE_LOCK_API);
  readonly #config = inject(WAKE_LOCK_CONFIG);
  readonly #document: Document = inject(DOCUMENT);

  readonly #status: WritableSignal<WakeLockStatus> = signal<WakeLockStatus>(this.#api ? 'released' : 'unsupported');
  readonly #error: WritableSignal<Nullable<Error>> = signal<Nullable<Error>>(null);

  #requests: number = 0;
  #sentinel: Nullable<WakeLockSentinel> = null;
  #pending: Nullable<Promise<boolean>> = null;

  /**
   * The state of the lock
   */
  readonly status: Signal<WakeLockStatus> = this.#status.asReadonly();

  /**
   * Whether the browser has the Screen Wake Lock API (`false` during server-side rendering)
   */
  readonly isSupported: Signal<boolean> = computed(() => this.#status() !== 'unsupported');

  /**
   * Whether the screen is kept on
   */
  readonly isLocked: Signal<boolean> = computed(() => this.#status() === 'locked');

  /**
   * The error of the last failed request, `null` after a successful one
   */
  readonly error: Signal<Nullable<Error>> = this.#error.asReadonly();

  constructor() {
    if (!this.#api) {
      return;
    }

    const onVisibilityChange: () => void = () => {
      if (this.#document.visibilityState === 'visible' && this.#requests > 0 && this.#config.reacquireOnVisible) {
        void this.#acquire();
      }
    };

    this.#document.addEventListener('visibilitychange', onVisibilityChange);

    inject(DestroyRef).onDestroy(() => {
      this.#document.removeEventListener('visibilitychange', onVisibilityChange);
      this.#requests = 0;
      void this.#releaseSentinel();
    });
  }

  /**
   * Asks to keep the screen on. Never throws: a failure (page hidden, battery saver, permission policy...) is in `error`.
   * The request still counts after a failure: with `reacquireOnVisible`, the lock is tried again when the page becomes visible.
   *
   * @returns whether the screen is now kept on
   */
  request(): Promise<boolean> {
    if (!this.#api) {
      return Promise.resolve(false);
    }

    this.#requests++;

    return this.#acquire();
  }

  /**
   * Releases one `request()`. The lock is released when no request is left.
   */
  async release(): Promise<void> {
    if (this.#requests === 0) {
      return;
    }

    this.#requests--;

    if (this.#requests === 0) {
      await this.#releaseSentinel();
    }
  }

  #acquire(): Promise<boolean> {
    if (this.#sentinel) {
      return Promise.resolve(true);
    }

    return this.#pending ??= this.#lock().finally(() => this.#pending = null);
  }

  async #lock(): Promise<boolean> {
    this.#status.set('pending');

    try {
      const sentinel: WakeLockSentinel = await this.#api!.request('screen');

      if (this.#requests === 0) {
        // released while the request was pending
        await sentinel.release();
        this.#status.set('released');

        return false;
      }

      sentinel.addEventListener('release', () => {
        if (this.#sentinel === sentinel) {
          // released by the browser (page hidden...)
          this.#sentinel = null;
          this.#status.set('released');
        }
      }, { once: true });
      this.#sentinel = sentinel;
      this.#error.set(null);
      this.#status.set('locked');

      return true;
    } catch (error: unknown) {
      this.#error.set(error instanceof Error ? error : new Error(String(error)));
      this.#status.set('released');

      return false;
    }
  }

  async #releaseSentinel(): Promise<void> {
    const sentinel: Nullable<WakeLockSentinel> = this.#sentinel;

    this.#sentinel = null;

    if (this.#status() !== 'unsupported' && this.#status() !== 'pending') {
      this.#status.set('released');
    }

    await sentinel?.release();
  }

}
