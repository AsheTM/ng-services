import { Nullable } from '@ashetm/types';

import { StorageChange, ɵwriteStorage } from './storage.core';
import { fromStorage, fromStorageChanges } from './storage.rxjs';


describe('fromStorage', () => {
  const key: string = 'ashetm-from-storage-test';

  afterEach(() => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  it('should emit the saved value, then each change from this app', () => {
    // GIVEN
    localStorage.setItem(key, '"light"');
    const values: Nullable<string>[] = [];

    // WHEN
    const subscription = fromStorage<string>(key).subscribe((value: Nullable<string>) => values.push(value));
    ɵwriteStorage('local', key, 'dark');
    ɵwriteStorage('local', 'another-key', 'ignored');
    ɵwriteStorage('local', key, undefined);

    // THEN
    expect(values).toEqual(['light', 'dark', null]);
    subscription.unsubscribe();
  });

  it('should emit a change from another tab', () => {
    // GIVEN
    const values: Nullable<number>[] = [];
    const subscription = fromStorage<number>(key).subscribe((value: Nullable<number>) => values.push(value));

    // WHEN
    localStorage.setItem(key, '2');
    window.dispatchEvent(new StorageEvent('storage', { key, oldValue: null, newValue: '2', storageArea: localStorage }));

    // THEN
    expect(values).toEqual([null, 2]);
    subscription.unsubscribe();
  });

  it('should ignore the other storage type', () => {
    // GIVEN
    const values: Nullable<string>[] = [];
    const subscription = fromStorage<string>(key, { type: 'session' }).subscribe((value: Nullable<string>) => values.push(value));

    // WHEN
    ɵwriteStorage('local', key, 'local');
    ɵwriteStorage('session', key, 'session');

    // THEN
    expect(values).toEqual([null, 'session']);
    subscription.unsubscribe();
  });

  it('should emit null for a value that isn\'t JSON', () => {
    // GIVEN
    localStorage.setItem(key, 'not json');
    const values: Nullable<string>[] = [];

    // WHEN
    fromStorage<string>(key).subscribe((value: Nullable<string>) => values.push(value)).unsubscribe();

    // THEN
    expect(values).toEqual([null]);
  });
});

describe('fromStorageChanges', () => {
  const key: string = 'ashetm-from-storage-changes-test';

  afterEach(() => localStorage.removeItem(key));

  it('should emit the changes of this app and of other tabs', () => {
    // GIVEN
    const changes: StorageChange[] = [];
    const subscription = fromStorageChanges().subscribe((change: StorageChange) => changes.push(change));

    // WHEN
    ɵwriteStorage('local', key, 1);
    window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: localStorage }));

    // THEN
    expect(changes).toEqual([
      { key, oldValue: null, newValue: 1, type: 'local', source: 'app' },
      { key: null, oldValue: null, newValue: null, type: 'local', source: 'other-tab' }
    ]);
    subscription.unsubscribe();
  });
});
