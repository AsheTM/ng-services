import { StorageType, ɵwriteStorage } from '@ashetm/ng-utility/rxjs';
import { MonoTypeOperatorFunction, Observable, tap } from 'rxjs';

/**
 * Saves each value in the storage under `key`, as JSON, and passes it on unchanged.
 * `undefined` removes the key. Never throws: on the server, or when the storage is full or blocked, it only passes the value on.
 */
export function persistToStorage<T>(key: string, options: { type?: StorageType } = {}): MonoTypeOperatorFunction<T> {
  return (source$: Observable<T>) => source$.pipe(tap((value: T) => ɵwriteStorage(options.type ?? 'local', key, value)));
}
