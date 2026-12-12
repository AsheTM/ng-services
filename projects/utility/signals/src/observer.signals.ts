import { Injector, Signal, effect, isSignal, signal } from '@angular/core';
import { ElementTarget, PasteData, fromDrop, fromIntersection, fromPaste, fromResize } from '@ashetm/ng-utility/rxjs';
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

/**
 * The last paste in the element (the whole document by default). Before the first paste, and on the server, it's `null`.
 */
export function pasteSignal(element?: ElementSource, options: SignalOptions = {}): Signal<Nullable<PasteData>> {
  return observerSignal<Nullable<PasteData>, ElementTarget | Document>(pasteSignal, element ?? globalThis.document, null, options, fromPaste);
}

/**
 * The files of the last drop on the element. Stops the browser from opening them. Before the first drop, and on the server, it's `[]`.
 */
export function dropSignal(element: ElementSource, options: SignalOptions = {}): Signal<File[]> {
  return observerSignal<File[]>(dropSignal, element, [], options, fromDrop);
}

function observerSignal<T, E = ElementTarget>(
  helper: (...args: any[]) => unknown,
  element: E | Signal<Maybe<E>>,
  initial: T,
  options: SignalOptions,
  source: (target: E) => Observable<T>
): Signal<T> {
  const injector: Injector = resolveInjector(helper, options);
  const value = signal<T>(initial);

  if (!isBrowser()) {
    return value.asReadonly();
  }

  // Follows the element (a `viewChild()` can change), stops with the injector
  effect((onCleanup) => {
    const target: Maybe<E> = isSignal(element) ? element() : element;

    if (target) {
      const subscription = source(target).subscribe((next: T) => value.set(next));

      onCleanup(() => subscription.unsubscribe());
    }
  }, { injector });

  return value.asReadonly();
}
