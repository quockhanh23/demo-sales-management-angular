import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {Router} from "@angular/router";
import {ProductService} from "../../services/product.service";
import {UploadFileService} from "../../services/upload-file.service";
import {FileDetails} from "../../models/file-details";
import {CategoryService} from "../../services/category.service";
import {Category} from "../../models/category";
import {
  IMAGE_TOO_LARGE_MESSAGE, MAX_IMAGE_SIZE, PRICE_MAX_DIGITS, quantityValidators, whitespaceValidator
} from "../../shared/validators";
import {getErrorMessage, getUploadedImagePath} from "../../shared/utils";
import {AuthService} from "../../services/auth.service";

@Component({
  selector: 'app-product-create',
  templateUrl: './product-create.component.html',
  styleUrls: ['./product-create.component.css']
})
export class ProductCreateComponent implements OnInit, OnDestroy {

  categories?: Category[]
  categoryLoadError?: string
  fileDetail?: FileDetails
  created = false
  isSubmitting = false
  uploadSuccess = false
  uploading = false
  uploadError?: string
  file?: File;
  fileUrl?: any
  idUser?: any
  messageCreateError?: string
  private destroyed = false

  productForm: FormGroup = this.formBuilder.group({
    productName: new FormControl('', [Validators.required, whitespaceValidator()]),
    price: new FormControl('', [Validators.required, whitespaceValidator()]),
    quantity: new FormControl('', quantityValidators(1)),
    description: new FormControl('', [Validators.required, whitespaceValidator()]),
    idCategory: new FormControl('', [Validators.required,])
  });

  constructor(private productService: ProductService,
              private uploadFileService: UploadFileService,
              private categoryService: CategoryService,
              private router: Router,
              private formBuilder: FormBuilder,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
  }

  ngOnInit(): void {
    this.uploadSuccess = false;
    this.getAllCategory();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  getAllCategory() {
    // Luôn lấy từ server để thấy cả danh mục vừa được thêm
    this.categoryService.getAllCategory().subscribe(rs => {
      this.categories = rs;
      this.categoryLoadError = undefined;
    }, error => {
      this.categoryLoadError = getErrorMessage(error, "Không thể tải danh sách thể loại");
    })
  }

  createProduct() {
    if (this.isSubmitting || this.created) return;
    this.isSubmitting = true;
    this.messageCreateError = undefined
    let price = String(this.productForm.value.price ?? '').replace(/,/g, '');
    let product = {
      productName: this.productForm.value.productName,
      price: price,
      quantity: this.productForm.value.quantity,
      description: this.productForm.value.description,
      image: getUploadedImagePath(this.fileDetail),
      idCategory: this.productForm.value.idCategory,
    }
    this.productService.createProduct(product, this.idUser).subscribe(() => {
      this.isSubmitting = false;
      this.created = true
      this.file = undefined;
      this.fileDetail = undefined;
      setTimeout(() => {
        // Đã sang trang khác trong lúc chờ thì không kéo người dùng về trang chủ
        if (!this.destroyed) this.router.navigate(["/"]).then()
      }, 200)
    }, error => {
      this.isSubmitting = false;
      // Giữ ảnh đã upload để người dùng sửa thông tin rồi bấm tạo lại được
      this.messageCreateError = getErrorMessage(error, "Tạo sản phẩm thất bại, vui lòng thử lại")
    })
  }

  selectFile(event: any) {
    const file: File | null = event.target.files.item(0);
    // Reset để chọn lại đúng file đó (ví dụ sau khi upload lỗi) vẫn kích hoạt sự kiện change
    event.target.value = '';
    if (file == null) return;
    if (file.size > MAX_IMAGE_SIZE) {
      this.file = undefined;
      this.fileDetail = undefined;
      this.uploading = false;
      this.uploadSuccess = false;
      this.uploadError = IMAGE_TOO_LARGE_MESSAGE;
      return;
    }
    this.file = file;
    const reader = new FileReader();
    reader.onload = (e: ProgressEvent<FileReader>) => {
      this.fileUrl = e.target?.result;
    };
    reader.readAsDataURL(file);
    this.uploadFile(file);
  }

  /** Chỉ báo thành công (và cho bấm "Thêm mới") khi server đã lưu ảnh xong */
  uploadFile(file: File) {
    this.uploading = true;
    this.uploadSuccess = false;
    this.uploadError = undefined;
    this.fileDetail = undefined;
    this.uploadFileService.upload(file).subscribe(rs => {
      if (file !== this.file) return; // người dùng đã chọn ảnh khác trong lúc chờ
      this.fileDetail = rs;
      this.uploading = false;
      this.uploadSuccess = true;
    }, error => {
      if (file !== this.file) return;
      this.uploading = false;
      this.uploadError = getErrorMessage(error, "Upload ảnh thất bại, vui lòng chọn lại ảnh");
    })
  }

  /** Định dạng giá khi gõ: chỉ giữ chữ số, thêm dấu phẩy ngăn cách hàng nghìn */
  formatPrice(event?: Event) {
    const input = event?.target as HTMLInputElement | undefined;
    const beforeCaret = input?.value.slice(0, input.selectionStart ?? undefined) ?? '';
    const control = this.productForm.get('price');
    const digits = String(control?.value ?? '').replace(/\D/g, '').slice(0, PRICE_MAX_DIGITS);
    const formatted = digits ? Number(digits).toLocaleString('en-US') : '';
    control?.setValue(formatted, {emitEvent: false});
    if (!input) return;
    // Gán lại giá trị làm con trỏ nhảy về cuối ô: đặt lại ngay sau chữ số vừa gõ (bỏ các số 0 ở đầu đã bị cắt)
    const removedZeros = digits.length - formatted.replace(/,/g, '').length;
    let digitsLeft = beforeCaret.replace(/\D/g, '').length - removedZeros;
    let caret = 0;
    while (digitsLeft > 0 && caret < formatted.length) {
      if (formatted[caret++] != ',') digitsLeft--;
    }
    input.setSelectionRange(caret, caret);
  }
}
