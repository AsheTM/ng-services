import { ElementRef } from '@angular/core';
import { isBrowser } from '@ashetm/platform';
import { EMPTY, Observable, filter, fromEvent, map, merge, tap } from 'rxjs';

import { ElementTarget } from './observers.rxjs';


/**
 * What was pasted
 */
export interface PasteData {
  text: string;
  files: File[];
  event: ClipboardEvent;
}

/**
 * Each paste in `target` (the whole document by default). On the server, it completes at once.
 */
export function fromPaste(target?: ElementTarget | Document): Observable<PasteData> {
  if (!isBrowser()) {
    return EMPTY;
  }

  return fromEvent<ClipboardEvent>(resolve(target ?? document), 'paste').pipe(
    map((event: ClipboardEvent) => ({
      text: event.clipboardData?.getData('text/plain') ?? '',
      files: Array.from(event.clipboardData?.files ?? []),
      event
    }))
  );
}

/**
 * The files of each drop on `target`. Stops the browser from opening them. On the server, it completes at once.
 */
export function fromDrop(target: ElementTarget): Observable<File[]> {
  if (!isBrowser()) {
    return EMPTY;
  }

  const element: Element = resolve(target) as Element;

  // `dragover` must be cancelled, or the browser never fires `drop`
  return merge(fromEvent<DragEvent>(element, 'dragover'), fromEvent<DragEvent>(element, 'drop')).pipe(
    tap((event: DragEvent) => event.preventDefault()),
    filter((event: DragEvent) => event.type === 'drop'),
    map((event: DragEvent) => Array.from(event.dataTransfer?.files ?? []))
  );
}

function resolve(target: ElementTarget | Document): Element | Document {
  return target instanceof ElementRef ? target.nativeElement : target;
}
