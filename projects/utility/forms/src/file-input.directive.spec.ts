import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { FileInputDirective } from './file-input.directive';


@Component({
  standalone: true,
  imports: [ReactiveFormsModule, FileInputDirective],
  template: `<input type="file" multiple ashetmFileInput [formControl]="files">`
})
class HostComponent {
  files = new FormControl<File[]>([], { nonNullable: true });
}

describe('FileInputDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let input: HTMLInputElement;

  function select(...files: File[]): void {
    const transfer: DataTransfer = new DataTransfer();

    files.forEach((file: File) => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change'));
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    input = fixture.nativeElement.querySelector('input');
  });

  it('should set the selected files as the value', () => {
    // GIVEN
    const a: File = new File(['a'], 'a.txt');
    const b: File = new File(['b'], 'b.txt');

    // WHEN
    select(a, b);

    // THEN
    expect(fixture.componentInstance.files.value).toEqual([a, b]);
  });

  it('should clear the input on reset', () => {
    // GIVEN
    select(new File(['a'], 'a.txt'));

    // WHEN
    fixture.componentInstance.files.reset();

    // THEN
    expect(input.value).toBe('');
    expect(fixture.componentInstance.files.value).toEqual([]);
  });

  it('should mark the control as touched on blur', () => {
    // GIVEN
    // WHEN
    input.dispatchEvent(new Event('blur'));

    // THEN
    expect(fixture.componentInstance.files.touched).toBeTrue();
  });

  it('should disable the input with the control', () => {
    // GIVEN
    // WHEN
    fixture.componentInstance.files.disable();

    // THEN
    expect(input.disabled).toBeTrue();
  });
});
