import { InjectionToken } from '@angular/core';
import { isBrowser } from '@ashetm/platform';
import { Nullable } from '@ashetm/types';


/**
 * The browser's `navigator.wakeLock`, or `null` when it's missing (old browser, insecure context, server-side rendering).
 * Internal: replaced by a fake in the specs.
 */
export const WAKE_LOCK_API: InjectionToken<Nullable<WakeLock>> = new InjectionToken<Nullable<WakeLock>>('WAKE_LOCK_API', {
  providedIn: 'root',
  factory: () => isBrowser() && 'wakeLock' in navigator ? navigator.wakeLock : null
});
