import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';

import { WAKE_LOCK_CONFIG } from './wake-lock.token';
import { WakeLockConfig } from './wake-lock.type';


/**
 * Configures the wake lock. Optional: without it, the defaults apply.
 */
export function provideWakeLock(config: WakeLockConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: WAKE_LOCK_CONFIG, useValue: { reacquireOnVisible: true, ...config } }
  ]);
}
