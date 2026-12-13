import { ElementRef } from '@angular/core';

import { PasteData, fromDrop, fromPaste } from './clipboard.rxjs';


describe('fromPaste / fromDrop', () => {
  let element: HTMLDivElement;

  beforeEach(() => {
    element = document.createElement('div');
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  function files(...names: string[]): DataTransfer {
    const data = new DataTransfer();

    names.forEach((name: string) => data.items.add(new File(['x'], name)));

    return data;
  }

  it('fromPaste should emit the text and files of a paste', () => {
    // GIVEN
    const values: PasteData[] = [];
    const data = files('a.png');
    data.setData('text/plain', 'hello');
    const subscription = fromPaste(new ElementRef(element)).subscribe((value: PasteData) => values.push(value));

    // WHEN
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }));
    subscription.unsubscribe();

    // THEN
    expect(values.length).toBe(1);
    expect(values[0].text).toBe('hello');
    expect(values[0].files.map((file: File) => file.name)).toEqual(['a.png']);
  });

  it('fromPaste should listen to the document by default', () => {
    // GIVEN
    let count = 0;
    const subscription = fromPaste().subscribe(() => count++);

    // WHEN
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true }));
    subscription.unsubscribe();
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true }));

    // THEN
    expect(count).toBe(1);
  });

  it('fromDrop should emit the dropped files and cancel dragover and drop', () => {
    // GIVEN
    const values: File[][] = [];
    const subscription = fromDrop(element).subscribe((value: File[]) => values.push(value));
    const dragover = new DragEvent('dragover', { cancelable: true });
    const drop = new DragEvent('drop', { cancelable: true, dataTransfer: files('a.txt', 'b.txt') });

    // WHEN
    element.dispatchEvent(dragover);
    element.dispatchEvent(drop);
    subscription.unsubscribe();

    // THEN
    expect(dragover.defaultPrevented).toBeTrue();
    expect(drop.defaultPrevented).toBeTrue();
    expect(values.map((list: File[]) => list.map((file: File) => file.name))).toEqual([['a.txt', 'b.txt']]);
  });
});
