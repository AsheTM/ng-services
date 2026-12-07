import { fromStorage } from '@ashetm/ng-utility/rxjs';
import { Nullable } from '@ashetm/types';
import { of } from 'rxjs';

import { persistToStorage } from './persist-to-storage.operator';


describe('persistToStorage', () => {
  const key: string = 'ashetm-persist-to-storage-test';

  afterEach(() => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  it('should save each value and pass it on', () => {
    // GIVEN
    const values: { page: number }[] = [];

    // WHEN
    of({ page: 1 }, { page: 2 }).pipe(persistToStorage(key)).subscribe((value: { page: number }) => values.push(value));

    // THEN
    expect(values).toEqual([{ page: 1 }, { page: 2 }]);
    expect(localStorage.getItem(key)).toBe('{"page":2}');
  });

  it('should save in sessionStorage when asked', () => {
    // GIVEN
    // WHEN
    of('dark').pipe(persistToStorage(key, { type: 'session' })).subscribe();

    // THEN
    expect(sessionStorage.getItem(key)).toBe('"dark"');
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('should be seen by fromStorage in the same tab', () => {
    // GIVEN
    const values: Nullable<string>[] = [];
    const subscription = fromStorage<string>(key).subscribe((value: Nullable<string>) => values.push(value));

    // WHEN
    of('dark').pipe(persistToStorage(key)).subscribe();

    // THEN
    expect(values).toEqual([null, 'dark']);
    subscription.unsubscribe();
  });

  it('should pass the value on when the storage is full', () => {
    // GIVEN
    spyOn(Storage.prototype, 'setItem').and.throwError('QuotaExceededError');
    const values: string[] = [];

    // WHEN
    of('dark').pipe(persistToStorage(key)).subscribe((value: string) => values.push(value));

    // THEN
    expect(values).toEqual(['dark']);
  });
});
