import { Injector, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { StorageType, fromStorage, ɵgetStorage, ɵreadStorage, ɵwriteStorage } from '@ashetm/ng-utility/rxjs';
import { Nullable } from '@ashetm/types';
import { Observable } from 'rxjs';

import { SignalOptions, resolveInjector } from './signal-options';


/**
 * A typed, JSON access to `localStorage` or `sessionStorage`, from `injectStorage()`
 */
export interface StorageRef {
  /** The value of `key`, parsed JSON: `null` if missing or invalid */
  get<T>(key: string): Nullable<T>;
  /** Saves `value` as JSON; `false` when it couldn't be saved (server, storage full or blocked). Never throws. */
  set<T>(key: string, value: T): boolean;
  /** Removes `key` */
  remove(key: string): void;
  /** The saved keys */
  keys(): string[];
  /** The value of `key`, then each change (from this app or another tab): `fromStorage(key)` */
  watch<T>(key: string): Observable<Nullable<T>>;
  /** The value of `key` as a signal, updated on each change (from this app or another tab) */
  signal<T>(key: string): Signal<Nullable<T>>;
}

/**
 * Reads and writes `localStorage` (or `sessionStorage`) as JSON, with signals and Observables.
 * On the server, or when the storage is blocked, it reads `null` and doesn't save.
 */
export function injectStorage(type: StorageType = 'local', options?: SignalOptions): StorageRef {
  const injector: Injector = resolveInjector(injectStorage, options);

  return {
    get: <T>(key: string) => ɵreadStorage<T>(type, key),
    set: <T>(key: string, value: T) => value !== undefined && ɵwriteStorage(type, key, value),
    remove: (key: string) => void ɵwriteStorage(type, key, undefined),
    keys: () => {
      const storage: Nullable<Storage> = ɵgetStorage(type);

      return storage ? Array.from({ length: storage.length }, (_: unknown, index: number) => storage.key(index) as string) : [];
    },
    watch: <T>(key: string) => fromStorage<T>(key, { type }),
    signal: <T>(key: string) => toSignal(fromStorage<T>(key, { type }), { requireSync: true, injector })
  };
}
