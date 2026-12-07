import { Injector, Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Nullable } from '@ashetm/types';

import { StorageRef, injectStorage } from './inject-storage';


describe('injectStorage', () => {
  const key: string = 'ashetm-inject-storage-test';
  let storage: StorageRef;

  beforeEach(() => storage = TestBed.runInInjectionContext(() => injectStorage()));

  afterEach(() => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  it('should set, get and remove a JSON value', () => {
    // GIVEN
    // WHEN
    const saved: boolean = storage.set(key, { theme: 'dark' });

    // THEN
    expect(saved).toBeTrue();
    expect(storage.get(key)).toEqual({ theme: 'dark' });
    expect(storage.keys()).toContain(key);

    // WHEN
    storage.remove(key);

    // THEN
    expect(storage.get(key)).toBeNull();
  });

  it('should use sessionStorage when asked', () => {
    // GIVEN
    const session: StorageRef = injectStorage('session', { injector: TestBed.inject(Injector) });

    // WHEN
    session.set(key, 1);

    // THEN
    expect(sessionStorage.getItem(key)).toBe('1');
    expect(storage.get(key)).toBeNull();
  });

  it('should update the signal on each change, from this app or another tab', () => {
    // GIVEN
    const theme: Signal<Nullable<string>> = TestBed.runInInjectionContext(() => storage.signal<string>(key));

    // WHEN
    storage.set(key, 'dark');

    // THEN
    expect(theme()).toBe('dark');

    // WHEN
    localStorage.setItem(key, '"light"');
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: '"light"', storageArea: localStorage }));

    // THEN
    expect(theme()).toBe('light');
  });

  it('should emit the changes with watch()', () => {
    // GIVEN
    const values: Nullable<number>[] = [];
    const subscription = storage.watch<number>(key).subscribe((value: Nullable<number>) => values.push(value));

    // WHEN
    storage.set(key, 1);
    storage.remove(key);

    // THEN
    expect(values).toEqual([null, 1, null]);
    subscription.unsubscribe();
  });

  it('should not save undefined', () => {
    // GIVEN
    // WHEN
    // THEN
    expect(storage.set(key, undefined)).toBeFalse();
  });

  it('should throw outside an injection context', () => {
    // GIVEN
    // WHEN
    // THEN
    expect(() => injectStorage()).toThrowError(/NG0203/);
  });
});
