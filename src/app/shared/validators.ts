import {AbstractControl, ValidationErrors, ValidatorFn, Validators} from "@angular/forms";

/** Số lượng: số nguyên từ min trở lên, vừa kiểu int của backend */
export function quantityValidators(min: number): ValidatorFn[] {
  return [Validators.required, Validators.pattern(/^\d+$/), Validators.min(min), Validators.max(2147483647)];
}

// Không cho phép chỉ nhập khoảng trắng
export function whitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const isWhitespace = String(control.value ?? '').trim().length === 0;
    return isWhitespace ? {'whitespace': true} : null;
  };
}
