import { booleanAttribute, Directive, effect, input, InputSignal, InputSignalWithTransform } from '@angular/core';
import { Maybe } from '@ashetm/types';

import { injectWakeLock, WakeLockRef } from './wake-lock.inject';


/**
 * Keeps the screen on while the element is displayed and the input is `true` (default).
 *
 * ```html
 * <video ashetmWakeLock></video>
 * <section [ashetmWakeLock]="isPlaying()"></section>
 * <video [ashetmWakeLock]="isPlaying()" [ashetmWakeLockAutoRelease]="1800000"></video>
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
   * Releases the lock after this delay (milliseconds), restarted each time the input becomes `true`
   */
  readonly ashetmWakeLockAutoRelease: InputSignal<Maybe<number>> = input<Maybe<number>>(undefined);

  /**
   * The wake lock of this element, released when the element is destroyed
   */
  readonly wakeLock: WakeLockRef = injectWakeLock();

  constructor() {
    effect(() => void (this.ashetmWakeLock() ? this.wakeLock.request({ autoRelease: this.ashetmWakeLockAutoRelease() ?? undefined }) : this.wakeLock.release()));
  }

}
