import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Maybe, Nullable } from '@ashetm/types';


function files(control: AbstractControl<Maybe<File[]>>): File[] {
  return Array.isArray(control.value) ? control.value : [];
}

function everyFile(key: string, invalid: (file: File) => Nullable<object>): ValidatorFn {
  return (control: AbstractControl<Maybe<File[]>>): Nullable<ValidationErrors> => {
    for (const file of files(control)) {
      const error: Nullable<object> = invalid(file);

      if (error) {
        return { [key]: { ...error, file } };
      }
    }

    return null;
  };
}

function matches(file: File, type: string): boolean {
  const accepted: string = type.trim().toLowerCase();

  if (accepted.startsWith('.')) {
    return file.name.toLowerCase().endsWith(accepted);
  }
  if (accepted.endsWith('/*')) {
    return file.type.toLowerCase().startsWith(accepted.slice(0, -1));
  }

  return file.type.toLowerCase() === accepted;
}

/**
 * Validators for a `File[]` value (e.g. from `FileInputDirective`). An empty value is valid: use `Validators.required`.
 * The error names the first invalid file.
 */
export const fileValidators = {
  /** Each file is at most `bytes`: `{ fileMaxSize: { max, actual, file } }` */
  maxSize: (bytes: number): ValidatorFn => everyFile('fileMaxSize', (file: File) => file.size > bytes ? { max: bytes, actual: file.size } : null),
  /** Each file is at least `bytes`: `{ fileMinSize: { min, actual, file } }` */
  minSize: (bytes: number): ValidatorFn => everyFile('fileMinSize', (file: File) => file.size < bytes ? { min: bytes, actual: file.size } : null),
  /** Each file matches one type, like the `accept` attribute (`'image/*'`, `'application/pdf'`, `'.pdf'`): `{ fileAccept: { accept, file } }` */
  accept: (types: string[]): ValidatorFn => everyFile('fileAccept', (file: File) => types.some((type: string) => matches(file, type)) ? null : { accept: types }),
  /** At most `count` files: `{ fileMaxFiles: { max, actual } }` */
  maxFiles: (count: number): ValidatorFn => (control: AbstractControl<Maybe<File[]>>): Nullable<ValidationErrors> =>
    files(control).length > count ? { fileMaxFiles: { max: count, actual: files(control).length } } : null
};
