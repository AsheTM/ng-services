import { ElementRef } from '@angular/core';

import { fromIntersection, fromMutation, fromResize } from './observers.rxjs';


describe('observer sources', () => {
  let element: HTMLDivElement;

  beforeEach(() => {
    element = document.createElement('div');
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  it('fromIntersection should emit the visibility of the element', async () => {
    // GIVEN
    const entries: IntersectionObserverEntry[] = [];

    // WHEN
    const subscription = fromIntersection(new ElementRef(element)).subscribe((entry: IntersectionObserverEntry) => entries.push(entry));
    await new Promise((resolve) => setTimeout(resolve, 100));

    // THEN
    expect(entries.length).toBe(1);
    expect(entries[0].target).toBe(element);
    subscription.unsubscribe();
  });

  it('fromResize should emit the size of the element', async () => {
    // GIVEN
    const widths: number[] = [];
    const subscription = fromResize(element).subscribe((entry: ResizeObserverEntry) => widths.push(entry.contentRect.width));
    await new Promise((resolve) => setTimeout(resolve, 100));

    // WHEN
    element.style.width = '42px';
    await new Promise((resolve) => setTimeout(resolve, 100));

    // THEN
    expect(widths[widths.length - 1]).toBe(42);
    subscription.unsubscribe();
  });

  it('fromMutation should emit the DOM changes, and stop after unsubscribe', async () => {
    // GIVEN
    const batches: MutationRecord[][] = [];
    const subscription = fromMutation(element).subscribe((records: MutationRecord[]) => batches.push(records));

    // WHEN
    element.appendChild(document.createElement('span'));
    await new Promise((resolve) => setTimeout(resolve));
    subscription.unsubscribe();
    element.setAttribute('title', 'ignored');
    await new Promise((resolve) => setTimeout(resolve));

    // THEN
    expect(batches.length).toBe(1);
    expect(batches[0][0].type).toBe('childList');
  });
});
