import {Component, OnInit} from '@angular/core';
import {trackById} from "../../shared/utils";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {whitespaceValidator} from "../../shared/validators";
import {Category} from "../../models/category";
import {CategoryService} from "../../services/category.service";
import {ToastService} from "../../services/toast.service";

@Component({
  selector: 'app-category-create',
  templateUrl: './category-create.component.html',
  styleUrls: ['./category-create.component.css']
})
export class CategoryCreateComponent implements OnInit {

  readonly trackById = trackById;

  categories?: Category[]
  messageLoadError?: string
  sizeOfList = false;
  isSubmitting = false;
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
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    let category = {
      content: this.categoryForm.value.content,
    }
    this.categoryService.createCategory(category, localStorage.getItem("id")).subscribe(() => {
      this.isSubmitting = false;
      this.categoryForm.reset({content: ''});
      this.toast.show("Thêm loại sản phẩm thành công")
      this.getAllCategory();
    }, error => {
      this.isSubmitting = false;
      this.toast.show(error?.error?.message ?? "Không thể thêm loại sản phẩm")
    })
  };

  getAllCategory() {
    this.categoryService.getAllCategory().subscribe(rs => {
      this.sizeOfList = rs.length < 5;
      this.categories = rs
      this.messageLoadError = undefined;
    }, error => {
      this.messageLoadError = error?.error?.message ?? "Không thể tải danh sách loại sản phẩm, vui lòng thử lại";
    })
  }
}
