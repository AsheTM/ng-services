import { Injector, Signal, effect, isSignal, signal } from '@angular/core';
import { ElementTarget, fromIntersection, fromResize } from '@ashetm/ng-utility/rxjs';
import { isBrowser } from '@ashetm/platform';
import { Maybe, Nullable } from '@ashetm/types';
import { Observable, map } from 'rxjs';

import { SignalOptions, resolveInjector } from './signal-options';


/**
 * The element to observe: an element, its `ElementRef`, or a signal of them (e.g. `viewChild()`)
 */
export type ElementSource = ElementTarget | Signal<Maybe<ElementTarget>>;

/**
 * `true` while the element is visible (`IntersectionObserver`). On the server, it's `false`.
 */
export function intersectionSignal(element: ElementSource, options: IntersectionObserverInit & SignalOptions = {}): Signal<boolean> {
  const { injector, ...init } = options;

  return observerSignal(intersectionSignal, element, false, { injector },
    (target: ElementTarget) => fromIntersection(target, init).pipe(map((entry: IntersectionObserverEntry) => entry.isIntersecting)));
}

/**
 * The size of the element's content box (`ResizeObserver`). On the server, it's `null`.
 */
export function resizeSignal(element: ElementSource, options: ResizeObserverOptions & SignalOptions = {}): Signal<Nullable<{ width: number, height: number }>> {
  const { injector, ...init } = options;

  return observerSignal<Nullable<{ width: number, height: number }>>(resizeSignal, element, null, { injector },
    (target: ElementTarget) => fromResize(target, init).pipe(map(({ contentRect }: ResizeObserverEntry) => ({ width: contentRect.width, height: contentRect.height }))));
}

function observerSignal<T>(
  helper: (...args: any[]) => unknown,
  element: ElementSource,
  initial: T,
  options: SignalOptions,
  source: (target: ElementTarget) => Observable<T>
): Signal<T> {
  const injector: Injector = resolveInjector(helper, options);
  const value = signal<T>(initial);

  if (!isBrowser()) {
    return value.asReadonly();
  }

  // Follows the element (a `viewChild()` can change), stops with the injector
  effect((onCleanup) => {
    const target: Maybe<ElementTarget> = isSignal(element) ? element() : element;

    if (target) {
      const subscription = source(target).subscribe((next: T) => value.set(next));

      onCleanup(() => subscription.unsubscribe());
    }
  }, { injector });

  return value.asReadonly();
}
