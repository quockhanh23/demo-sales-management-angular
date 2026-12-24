import {Component, OnInit} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators
} from "@angular/forms";
import {Category} from "../../models/category";
import {CategoryService} from "../../services/category.service";
import {ToastService} from "../../services/toast.service";

@Component({
  selector: 'app-category-create',
  templateUrl: './category-create.component.html',
  styleUrls: ['./category-create.component.css']
})
export class CategoryCreateComponent implements OnInit {

  categories?: Category[]
  sizeOfList = false;
  categoryForm: FormGroup = this.formBuilder.group({
    content: new FormControl('', [Validators.required, whitespaceValidator()]),
  });

  constructor(private formBuilder: FormBuilder,
              private categoryService: CategoryService,
              private toast: ToastService) {
  }

  ngOnInit(): void {
    this.getAllCategory();
  }

  createCategory() {
    let category = {
      content: this.categoryForm.value.content,
    }
    this.categoryService.createCategory(category, localStorage.getItem("id")).subscribe(() => {
      this.categoryForm.reset({content: ''});
      this.toast.show("Thêm loại sản phẩm thành công")
      this.getAllCategory();
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể thêm loại sản phẩm")
    })
  };

  getAllCategory() {
    this.categoryService.getAllCategory().subscribe(rs => {
      this.sizeOfList = rs.length < 5;
      this.categories = rs
      localStorage.setItem("categories", JSON.stringify(this.categories));
    })
  }
}

export function whitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const isWhitespace = String(control.value ?? '').trim().length === 0;
    return isWhitespace ? {'whitespace': true} : null;
  };
}

