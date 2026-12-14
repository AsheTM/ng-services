import { Component, inject, signal } from '@angular/core';
import { WakeLockDirective, WakeLockService, injectWakeLock } from '@ashetm/ng-wake-lock';


@Component({
  selector: 'sample-wake-lock-root',
  imports: [WakeLockDirective],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {

  /** Shared state of the lock, for the header */
  readonly service: WakeLockService = inject(WakeLockService);

  /** Card 1: request and release by hand */
  readonly manual = injectWakeLock();

  /** Card 2: locked while "playing" is checked */
  readonly playing = signal(false);
  readonly auto = injectWakeLock({ when: () => this.playing() });

  /** Card 3: the directive, shown on demand */
  readonly showDirective = signal(false);

}
