import { InjectionToken } from '@angular/core';

import { WakeLockConfig } from './wake-lock.type';


/**
 * The config given to `provideWakeLock()`, with its defaults
 */
export const WAKE_LOCK_CONFIG: InjectionToken<Required<WakeLockConfig>> = new InjectionToken<Required<WakeLockConfig>>('WAKE_LOCK_CONFIG', {
  providedIn: 'root',
  factory: () => ({ reacquireOnVisible: true })
});
