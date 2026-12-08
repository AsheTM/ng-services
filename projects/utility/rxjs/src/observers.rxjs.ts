import { ElementRef } from '@angular/core';
import { isBrowser } from '@ashetm/platform';
import { EMPTY, Observable } from 'rxjs';


/**
 * An element, or its `ElementRef`
 */
export type ElementTarget = Element | ElementRef<Element>;

/**
 * The element's visibility changes (`IntersectionObserver`). On the server, or without the API, it completes at once.
 */
export function fromIntersection(element: ElementTarget, options?: IntersectionObserverInit): Observable<IntersectionObserverEntry> {
  return observe(element, 'IntersectionObserver', (next: (entry: IntersectionObserverEntry) => void) =>
    new IntersectionObserver((entries: IntersectionObserverEntry[]) => entries.forEach(next), options), undefined);
}

/**
 * The element's size changes (`ResizeObserver`). On the server, or without the API, it completes at once.
 */
export function fromResize(element: ElementTarget, options?: ResizeObserverOptions): Observable<ResizeObserverEntry> {
  return observe(element, 'ResizeObserver', (next: (entry: ResizeObserverEntry) => void) =>
    new ResizeObserver((entries: ResizeObserverEntry[]) => entries.forEach(next)), options);
}

/**
 * Each batch of DOM changes in the element (`MutationObserver`). Without `options`, it watches the children and the attributes.
 * On the server, or without the API, it completes at once.
 */
export function fromMutation(element: ElementTarget, options: MutationObserverInit = { childList: true, attributes: true }): Observable<MutationRecord[]> {
  return observe(element, 'MutationObserver', (next: (records: MutationRecord[]) => void) => new MutationObserver(next), options);
}

interface BrowserObserver<O> {
  observe(target: Element, options?: O): void;
  disconnect(): void;
}

function observe<T, O>(
  element: ElementTarget,
  api: 'IntersectionObserver' | 'ResizeObserver' | 'MutationObserver',
  create: (next: (value: T) => void) => BrowserObserver<O>,
  options: O | undefined
): Observable<T> {
  if (!isBrowser() || typeof globalThis[api] === 'undefined') {
    return EMPTY;
  }

  return new Observable<T>((subscriber) => {
    const observer: BrowserObserver<O> = create((value: T) => subscriber.next(value));

    observer.observe(element instanceof ElementRef ? element.nativeElement : element, options);

    return () => observer.disconnect();
  });
}
