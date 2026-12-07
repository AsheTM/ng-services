import { isBrowser } from '@ashetm/platform';
import { Maybe, Nullable } from '@ashetm/types';
import { Subject } from 'rxjs';


/**
 * The Web Storage to use: `localStorage` or `sessionStorage`
 */
export type StorageType = 'local' | 'session';

/**
 * One change in a storage
 */
export interface StorageChange {
  /** The changed key, `null` when the storage was cleared */
  key: Nullable<string>;
  /** The previous value, parsed JSON (`null` if missing or invalid) */
  oldValue: unknown;
  /** The new value, parsed JSON (`null` when removed, missing or invalid) */
  newValue: unknown;
  type: StorageType;
  /** `app`: written by this app (this tab); `other-tab`: written by another tab */
  source: 'app' | 'other-tab';
}

/**
 * @internal Changes made by this app, in this tab (the browser's `storage` event only reports other tabs)
 */
export const ɵstorageChanges: Subject<StorageChange> = new Subject<StorageChange>();

/**
 * @internal The storage, or `null` on the server or when it's blocked
 */
export function ɵgetStorage(type: StorageType): Nullable<Storage> {
  try {
    return isBrowser() ? (type === 'local' ? localStorage : sessionStorage) : null;
  } catch {
    // Storage blocked (e.g. by the browser's privacy settings)
    return null;
  }
}

/**
 * @internal Parses a saved value: `null` if missing or not JSON
 */
export function ɵparse<T>(saved: Maybe<string>): Nullable<T> {
  try {
    return saved === null || saved === undefined ? null : JSON.parse(saved);
  } catch {
    return null;
  }
}

/**
 * @internal The value of `key`, parsed JSON (`null` if missing, invalid or no storage)
 */
export function ɵreadStorage<T>(type: StorageType, key: string): Nullable<T> {
  try {
    return ɵparse<T>(ɵgetStorage(type)?.getItem(key));
  } catch {
    return null;
  }
}

/**
 * @internal Saves `value` as JSON and notifies this tab; never throws.
 * `undefined` removes the key. Returns `false` when it couldn't be saved.
 */
export function ɵwriteStorage<T>(type: StorageType, key: string, value: T): boolean {
  const storage: Nullable<Storage> = ɵgetStorage(type);

  if (!storage) {
    return false;
  }

  try {
    const oldValue: unknown = ɵparse(storage.getItem(key));

    if (value === undefined) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, JSON.stringify(value));
    }
    ɵstorageChanges.next({ key, oldValue, newValue: value ?? null, type, source: 'app' });

    return true;
  } catch {
    // Storage full or blocked, or a value JSON can't save
    return false;
  }
}
