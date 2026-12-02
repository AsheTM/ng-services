/**
 * Options of `provideWakeLock()`
 */
export interface WakeLockConfig {
  /**
   * Request the lock again when the page becomes visible again, if it's still requested
   * (the browser releases it when the page is hidden). Default `true`.
   */
  reacquireOnVisible?: boolean;
}

/**
 * - `unsupported`: no Screen Wake Lock API (old browser, insecure context, server-side rendering)
 * - `released`: no lock held
 * - `pending`: a lock request is in progress
 * - `locked`: the screen stays on
 */
export type WakeLockStatus = 'unsupported' | 'released' | 'pending' | 'locked';
