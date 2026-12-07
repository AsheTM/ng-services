import { isBrowser } from '@ashetm/platform';
import { Nullable } from '@ashetm/types';
import { EMPTY, Observable, defer, filter, fromEvent, map, merge, of, startWith } from 'rxjs';

import { StorageChange, StorageType, ɵgetStorage, ɵparse, ɵreadStorage, ɵstorageChanges } from './storage.core';


/**
 * Every change in the storage, any key, from this app or another tab.
 * On the server, or when the storage is blocked, it completes at once.
 */
export function fromStorageChanges(options: { type?: StorageType } = {}): Observable<StorageChange> {
  const type: StorageType = options.type ?? 'local';

  return defer(() => {
    const storage: Nullable<Storage> = ɵgetStorage(type);

    if (!isBrowser() || !storage) {
      return EMPTY;
    }

    return merge(
      ɵstorageChanges.pipe(filter((change: StorageChange) => change.type === type)),
      fromEvent<StorageEvent>(window, 'storage').pipe(
        filter((event: StorageEvent) => event.storageArea === storage),
        map((event: StorageEvent): StorageChange => ({
          key: event.key,
          oldValue: ɵparse(event.oldValue),
          newValue: ɵparse(event.newValue),
          type,
          source: 'other-tab'
        }))
      )
    );
  });
}

/**
 * The value of `key`: the current value, then each change (from this app or another tab).
 * Parsed JSON, `null` if missing or invalid. On the server, it emits `null` and completes.
 */
export function fromStorage<T>(key: string, options: { type?: StorageType } = {}): Observable<Nullable<T>> {
  const type: StorageType = options.type ?? 'local';

  return defer(() => isBrowser()
    ? fromStorageChanges({ type }).pipe(
      // `key: null`: the storage was cleared
      filter((change: StorageChange) => change.key === key || change.key === null),
      map(() => ɵreadStorage<T>(type, key)),
      startWith(ɵreadStorage<T>(type, key))
    )
    : of(null));
}
