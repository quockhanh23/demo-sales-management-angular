import {Component, OnInit} from '@angular/core';
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {Router} from "@angular/router";
import {ProductService} from "../../services/product.service";
import {UploadFileService} from "../../services/upload-file.service";
import {FileDetails} from "../../models/file-details";
import {CategoryService} from "../../services/category.service";
import {Category} from "../../models/category";
import {PRICE_MAX_DIGITS, quantityValidators, whitespaceValidator} from "../../shared/validators";
import {getUploadedImagePath} from "../../shared/utils";

/** Khớp với spring.servlet.multipart.max-file-size của backend */
const MAX_IMAGE_SIZE = 1024 * 1024;

@Component({
  selector: 'app-product-create',
  templateUrl: './product-create.component.html',
  styleUrls: ['./product-create.component.css']
})
export class ProductCreateComponent implements OnInit {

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
              private formBuilder: FormBuilder) {
    this.idUser = localStorage.getItem("id")
  }

  ngOnInit(): void {
    this.uploadSuccess = false;
    this.getAllCategory();
  }

  getAllCategory() {
    // Luôn lấy từ server để thấy cả danh mục vừa được thêm
    this.categoryService.getAllCategory().subscribe(rs => {
      this.categories = rs;
      this.categoryLoadError = undefined;
    }, error => {
      this.categoryLoadError = error?.error?.message ?? "Không thể tải danh sách thể loại";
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
        this.router.navigate(["/"]).then()
      }, 200)
    }, error => {
      this.isSubmitting = false;
      // Giữ ảnh đã upload để người dùng sửa thông tin rồi bấm tạo lại được
      this.messageCreateError = error?.error?.message ?? "Tạo sản phẩm thất bại, vui lòng thử lại"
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
      this.uploadError = "Ảnh vượt quá dung lượng tối đa 1MB, vui lòng chọn ảnh khác";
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
      this.uploadError = error?.error?.message ?? "Upload ảnh thất bại, vui lòng chọn lại ảnh";
    })
  }

  /** Định dạng giá khi gõ: chỉ giữ chữ số, thêm dấu phẩy ngăn cách hàng nghìn */
  formatPrice() {
    const control = this.productForm.get('price');
    const digits = String(control?.value ?? '').replace(/\D/g, '').slice(0, PRICE_MAX_DIGITS);
    control?.setValue(digits ? Number(digits).toLocaleString('en-US') : '', {emitEvent: false});
  }
}
