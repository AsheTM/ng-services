import { AfterViewInit, Directive, ElementRef, EventEmitter, Input, NgZone, OnDestroy, Output, inject } from '@angular/core';
import { fromIntersection } from '@ashetm/ng-utility/rxjs';
import { Subscription, distinctUntilChanged, map } from 'rxjs';


/**
 * Emits `true` when the element enters the screen and `false` when it leaves it (`IntersectionObserver`).
 * `ashetmInViewportThreshold` (0 to 1, default 0) is the visible part needed.
 * Does nothing on the server or without `IntersectionObserver`.
 */
@Directive({
  selector: '[ashetmInViewport]',
  standalone: true
})
export class InViewportDirective implements AfterViewInit, OnDestroy {

  @Input() ashetmInViewportThreshold: number = 0;

  @Output() readonly ashetmInViewport: EventEmitter<boolean> = new EventEmitter<boolean>();

  private _subscription?: Subscription;

  private readonly _elementRef: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly _ngZone: NgZone = inject(NgZone);

  ngAfterViewInit(): void {
    this._subscription = fromIntersection(this._elementRef, { threshold: this.ashetmInViewportThreshold }).pipe(
      map((entry: IntersectionObserverEntry) => entry.isIntersecting),
      distinctUntilChanged()
    // IntersectionObserver callbacks run outside Angular
    ).subscribe((visible: boolean) => this._ngZone.run(() => this.ashetmInViewport.emit(visible)));
  }

  ngOnDestroy(): void {
    this._subscription?.unsubscribe();
  }

}
