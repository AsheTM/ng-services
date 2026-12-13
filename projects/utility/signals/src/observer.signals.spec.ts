import { ElementRef, Signal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Maybe, Nullable } from '@ashetm/types';

import { dropSignal, intersectionSignal, pasteSignal, resizeSignal } from './observer.signals';


describe('observer signals', () => {
  let element: HTMLDivElement;
  const wait = () => new Promise((resolve) => setTimeout(resolve, 100));

  beforeEach(() => {
    element = document.createElement('div');
    element.style.width = '10px';
    element.style.height = '10px';
    document.body.appendChild(element);
  });

  afterEach(() => element.remove());

  it('intersectionSignal should be true while the element is visible', async () => {
    // GIVEN
    const visible: Signal<boolean> = TestBed.runInInjectionContext(() => intersectionSignal(element));

    // WHEN
    TestBed.tick();
    await wait();

    // THEN
    expect(visible()).toBeTrue();
  });

  it('resizeSignal should follow the size of the element', async () => {
    // GIVEN
    const size: Signal<Nullable<{ width: number, height: number }>> = TestBed.runInInjectionContext(() => resizeSignal(new ElementRef(element)));

    // WHEN
    TestBed.tick();
    await wait();
    element.style.width = '42px';
    await wait();

    // THEN
    expect(size()).toEqual({ width: 42, height: 10 });
  });

  it('should wait for a signal element (viewChild)', async () => {
    // GIVEN
    const target = signal<Maybe<HTMLElement>>(undefined);
    const size: Signal<Nullable<{ width: number, height: number }>> = TestBed.runInInjectionContext(() => resizeSignal(target));
    TestBed.tick();
    await wait();

    // THEN
    expect(size()).toBeNull();

    // WHEN
    target.set(element);
    TestBed.tick();
    await wait();

    // THEN
    expect(size()).toEqual({ width: 10, height: 10 });
  });

  it('should throw outside an injection context', () => {
    // GIVEN
    // WHEN
    // THEN
    expect(() => intersectionSignal(element)).toThrowError(/NG0203/);
  });

  it('pasteSignal should hold the last paste of the document', () => {
    // GIVEN
    const paste = TestBed.runInInjectionContext(() => pasteSignal());
    TestBed.tick();
    const data = new DataTransfer();
    data.setData('text/plain', 'hello');

    // THEN
    expect(paste()).toBeNull();

    // WHEN
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }));

    // THEN
    expect(paste()?.text).toBe('hello');
  });

  it('dropSignal should hold the files of the last drop', () => {
    // GIVEN
    const target = signal<Maybe<HTMLElement>>(undefined);
    const dropped = TestBed.runInInjectionContext(() => dropSignal(target));
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'a.txt'));

    // WHEN
    target.set(element);
    TestBed.tick();
    element.dispatchEvent(new DragEvent('drop', { cancelable: true, dataTransfer: data }));

    // THEN
    expect(dropped().map((file: File) => file.name)).toEqual(['a.txt']);
  });

});
