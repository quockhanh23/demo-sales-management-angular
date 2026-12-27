import {Component, OnInit} from '@angular/core';
import {getErrorMessage, trackById} from "../../shared/utils";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {whitespaceValidator} from "../../shared/validators";
import {Category} from "../../models/category";
import {CategoryService} from "../../services/category.service";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";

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

  /** Loại đang sửa ngay trong bảng */
  editingId?: string
  editContent = new FormControl('', [Validators.required, whitespaceValidator()]);
  /** Đang lưu hoặc xóa một loại */
  isChanging = false;

  constructor(private formBuilder: FormBuilder,
              private categoryService: CategoryService,
              private toast: ToastService,
              private auth: AuthService) {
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
    this.categoryService.createCategory(category, this.auth.idUser).subscribe(() => {
      this.isSubmitting = false;
      this.categoryForm.reset({content: ''});
      this.toast.show("Thêm loại sản phẩm thành công")
      this.getAllCategory();
    }, error => {
      this.isSubmitting = false;
      this.toast.error(getErrorMessage(error, "Không thể thêm loại sản phẩm"))
    })
  };

  startEdit(category: Category) {
    this.editingId = category.id;
    this.editContent.setValue(category.content ?? '');
  }

  cancelEdit() {
    this.editingId = undefined;
  }

  updateCategory() {
    if (this.isChanging || this.editContent.invalid) return;
    this.isChanging = true;
    this.categoryService.updateCategory(this.editingId, {content: this.editContent.value ?? ''}, this.auth.idUser).subscribe(() => {
      this.isChanging = false;
      this.cancelEdit();
      this.toast.show("Cập nhật loại sản phẩm thành công")
      this.getAllCategory();
    }, error => {
      this.isChanging = false;
      this.toast.error(getErrorMessage(error, "Không thể cập nhật loại sản phẩm"))
    })
  }

  deleteCategory(category: Category) {
    if (this.isChanging || !confirm(`Xóa loại sản phẩm "${category.content}"?`)) return;
    this.isChanging = true;
    this.categoryService.deleteCategory(category.id, this.auth.idUser).subscribe(() => {
      this.isChanging = false;
      this.toast.show("Đã xóa loại sản phẩm")
      this.getAllCategory();
    }, error => {
      // Ví dụ: loại này vẫn còn sản phẩm
      this.isChanging = false;
      this.toast.error(getErrorMessage(error, "Không thể xóa loại sản phẩm"))
    })
  }

  getAllCategory() {
    this.categoryService.getAllCategory().subscribe(rs => {
      this.sizeOfList = rs.length < 5;
      this.categories = rs
      this.messageLoadError = undefined;
    }, error => {
      this.messageLoadError = getErrorMessage(error, "Không thể tải danh sách loại sản phẩm, vui lòng thử lại");
    })
  }
}
