import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Maybe } from '@ashetm/types';


/**
 * Lets a file input work with `formControl`, `formControlName` and `ngModel`.
 * The value is the selected files (`File[]`), empty without a file.
 * The browser can't set files from code: writing a value (`setValue`, `reset`) only clears the input.
 */
@Directive({
  selector: 'input[type=file][ashetmFileInput]',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FileInputDirective), multi: true }]
})
export class FileInputDirective implements ControlValueAccessor {

  private readonly _elementRef: ElementRef<HTMLInputElement> = inject(ElementRef);

  private _onChange: (files: File[]) => void = () => undefined;
  private _onTouched: () => void = () => undefined;

  @HostListener('change')
  onFilesChange(): void {
    this._onChange(Array.from(this._elementRef.nativeElement.files ?? []));
  }

  @HostListener('blur')
  onBlur(): void {
    this._onTouched();
  }

  writeValue(files: Maybe<File[]>): void {
    if (!files?.length) {
      this._elementRef.nativeElement.value = '';
    }
  }

  registerOnChange(fn: (files: File[]) => void): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this._elementRef.nativeElement.disabled = disabled;
  }

}
