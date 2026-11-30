import { Component, input } from '@angular/core';
import { NgModel } from '@angular/forms';

@Component({
  selector: 'app-field-error',
  template: `
    @if (control().dirty || control().touched) {
      <span class="field-error" aria-live="polite">{{ message }}</span>
    }
  `,
})
export class FieldErrorComponent {
  readonly control = input.required<NgModel>();
  readonly requiredMessage = input('Completa este campo.');
  readonly patternMessage = input('Introduce un valor válido.');
  readonly extraMessage = input('');

  get message(): string {
    const errors = this.control().errors;
    if (errors?.['required']) return this.requiredMessage();
    if (errors?.['minlength']) return `Ingresa al menos ${errors['minlength'].requiredLength} caracteres.`;
    if (errors?.['maxlength']) return `Ingresa como máximo ${errors['maxlength'].requiredLength} caracteres.`;
    if (errors?.['min']) return `Ingresa un valor de al menos ${errors['min'].min}.`;
    if (errors?.['max']) return `Ingresa un valor de como máximo ${errors['max'].max}.`;
    if (errors?.['pattern']) return this.patternMessage();
    return this.extraMessage();
  }
}
