import { FormControl } from '@angular/forms';

import { fileValidators } from './file.validators';


describe('fileValidators', () => {
  const pdf: File = new File(['12345'], 'report.PDF', { type: 'application/pdf' });
  const png: File = new File(['1'], 'photo.png', { type: 'image/png' });

  it('maxSize should name the first file that is too big', () => {
    // GIVEN
    const control: FormControl<File[]> = new FormControl<File[]>([png, pdf], { nonNullable: true, validators: fileValidators.maxSize(3) });

    // WHEN
    // THEN
    expect(control.errors).toEqual({ fileMaxSize: { max: 3, actual: 5, file: pdf } });
  });

  it('minSize should fail for a file that is too small', () => {
    // GIVEN
    const control: FormControl<File[]> = new FormControl<File[]>([png], { nonNullable: true, validators: fileValidators.minSize(2) });

    // WHEN
    // THEN
    expect(control.errors).toEqual({ fileMinSize: { min: 2, actual: 1, file: png } });
  });

  it('accept should match MIME types, wildcards and extensions', () => {
    // GIVEN
    // WHEN
    // THEN
    expect(fileValidators.accept(['image/*', '.pdf'])(new FormControl([png, pdf]))).toBeNull();
    expect(fileValidators.accept(['application/pdf'])(new FormControl([pdf]))).toBeNull();
    expect(fileValidators.accept(['.pdf'])(new FormControl([pdf, png]))).toEqual({ fileAccept: { accept: ['.pdf'], file: png } });
  });

  it('maxFiles should fail with too many files', () => {
    // GIVEN
    // WHEN
    // THEN
    expect(fileValidators.maxFiles(1)(new FormControl([png, pdf]))).toEqual({ fileMaxFiles: { max: 1, actual: 2 } });
    expect(fileValidators.maxFiles(2)(new FormControl([png, pdf]))).toBeNull();
  });

  it('should accept an empty or null value', () => {
    // GIVEN
    // WHEN
    // THEN
    expect(fileValidators.maxSize(0)(new FormControl(null))).toBeNull();
    expect(fileValidators.accept(['.pdf'])(new FormControl([]))).toBeNull();
  });
});
