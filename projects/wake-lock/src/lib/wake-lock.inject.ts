import { assertInInjectionContext, DestroyRef, effect, inject, Injector, Signal } from '@angular/core';
import { Nullable } from '@ashetm/types';

import { WakeLockService } from './wake-lock.service';
import { WakeLockStatus } from './wake-lock.type';


/**
 * The wake lock for one caller (component, directive, service): see `injectWakeLock()`
 */
export interface WakeLockRef {
  readonly isSupported: Signal<boolean>;
  readonly isLocked: Signal<boolean>;
  readonly status: Signal<WakeLockStatus>;
  readonly error: Signal<Nullable<Error>>;
  /**
   * Asks to keep the screen on; calling it again before `release()` counts once, and requests the lock again if it was lost.
   * `autoRelease` (milliseconds): releases this request after the delay; a new `request()` restarts it.
   */
  request(options?: { autoRelease?: number }): Promise<boolean>;
  /**
   * Releases this caller's request
   */
  release(): Promise<void>;
}

/**
 * The wake lock of `WakeLockService`, for one caller: its request is counted once,
 * and released automatically when the caller (or the given injector) is destroyed.
 *
 * With `when`, it requests while `when()` is `true` and releases when it becomes `false` (read in an effect, so a signal works).
 *
 * Must be called in an injection context, unless an `injector` is given.
 */
export function injectWakeLock(options?: { injector?: Injector, when?: () => boolean }): WakeLockRef {
  if (!options?.injector) {
    assertInInjectionContext(injectWakeLock);
  }

  const injector: Injector = options?.injector ?? inject(Injector);
  const service: WakeLockService = injector.get(WakeLockService);
  let requested: boolean = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const release: () => Promise<void> = async () => {
    clearTimeout(timer);
    if (requested) {
      requested = false;
      await service.release();
    }
  };

  injector.get(DestroyRef).onDestroy(() => void release());

  const ref: WakeLockRef = {
    isSupported: service.isSupported,
    isLocked: service.isLocked,
    status: service.status,
    error: service.error,
    request: (requestOptions?: { autoRelease?: number }) => {
      clearTimeout(timer);
      if (requestOptions?.autoRelease !== undefined) {
        timer = setTimeout(() => void release(), requestOptions.autoRelease);
      }
      if (requested) {
        if (!service.isSupported()) {
          return Promise.resolve(false);
        }

        // request again in case the lock was lost, then drop the extra count: this caller stays counted once
        const locked: Promise<boolean> = service.request();

        void service.release();

        return locked;
      }
      requested = true;

      return service.request();
    },
    release
  };

  const when: (() => boolean) | undefined = options?.when;

  if (when) {
    effect(() => void (when() ? ref.request() : ref.release()), { injector });
  }

  return ref;
}
