import { booleanAttribute, Directive, effect, input, InputSignalWithTransform } from '@angular/core';

import { injectWakeLock, WakeLockRef } from './wake-lock.inject';


/**
 * Keeps the screen on while the element is displayed and the input is `true` (default).
 *
 * ```html
 * <video ashetmWakeLock></video>
 * <section [ashetmWakeLock]="isPlaying()"></section>
 * ```
 */
@Directive({
  selector: '[ashetmWakeLock]',
  exportAs: 'ashetmWakeLock'
})
export class WakeLockDirective {

  /**
   * `true` keeps the screen on, `false` releases it
   */
  readonly ashetmWakeLock: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(true, { transform: booleanAttribute });

  /**
   * The wake lock of this element, released when the element is destroyed
   */
  readonly wakeLock: WakeLockRef = injectWakeLock();

  constructor() {
    effect(() => void (this.ashetmWakeLock() ? this.wakeLock.request() : this.wakeLock.release()));
  }

}
