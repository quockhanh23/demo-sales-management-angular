import {AbstractControl, ValidationErrors, ValidatorFn} from "@angular/forms";

// Không cho phép chỉ nhập khoảng trắng
export function whitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const isWhitespace = String(control.value ?? '').trim().length === 0;
    return isWhitespace ? {'whitespace': true} : null;
  };
}
