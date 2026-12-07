import { StorageChange, ɵreadStorage, ɵstorageChanges, ɵwriteStorage } from './storage.core';


describe('storage core', () => {
  const key: string = 'ashetm-storage-core-test';

  afterEach(() => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  it('should write JSON and notify this tab', () => {
    // GIVEN
    const changes: StorageChange[] = [];
    const subscription = ɵstorageChanges.subscribe((change: StorageChange) => changes.push(change));

    // WHEN
    const saved: boolean = ɵwriteStorage('local', key, { theme: 'dark' });

    // THEN
    expect(saved).toBeTrue();
    expect(localStorage.getItem(key)).toBe('{"theme":"dark"}');
    expect(changes).toEqual([{ key, oldValue: null, newValue: { theme: 'dark' }, type: 'local', source: 'app' }]);
    subscription.unsubscribe();
  });

  it('should remove the key when the value is undefined', () => {
    // GIVEN
    sessionStorage.setItem(key, '1');

    // WHEN
    ɵwriteStorage('session', key, undefined);

    // THEN
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it('should read null for a value that isn\'t JSON', () => {
    // GIVEN
    localStorage.setItem(key, 'not json');

    // WHEN
    // THEN
    expect(ɵreadStorage('local', key)).toBeNull();
  });

  it('should return false and not throw when the storage is full', () => {
    // GIVEN
    spyOn(Storage.prototype, 'setItem').and.throwError('QuotaExceededError');

    // WHEN
    // THEN
    expect(ɵwriteStorage('local', key, 'x')).toBeFalse();
  });
});
