import {Component, OnInit} from '@angular/core';
import {getErrorMessage, setPreviousUrl, trackById} from "../../shared/utils";
import {ProductDTO} from "../../models/product-dto";
import {ProductService} from "../../services/product.service";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";

/** Sản phẩm đã ẩn (ngừng bán): không có trong danh sách sản phẩm, admin mở bán lại hoặc xóa ở đây */
@Component({
  selector: 'app-admin-inactive-product',
  templateUrl: './admin-inactive-product.component.html',
})
export class AdminInactiveProductComponent implements OnInit {

  readonly trackById = trackById;

  products?: ProductDTO[]
  messageLoadError?: string
  isChanging = false
  private readonly idUser = this.auth.idUser

  constructor(private productService: ProductService,
              private toast: ToastService,
              private auth: AuthService) {
    setPreviousUrl('/managementInactiveProduct');
  }

  ngOnInit(): void {
    this.getAllInactiveProduct();
  }

  getAllInactiveProduct() {
    this.productService.getAllInactiveProduct(this.idUser).subscribe(rs => {
      this.products = rs;
      this.messageLoadError = undefined;
    }, error => {
      this.products = undefined;
      this.messageLoadError = getErrorMessage(error, "Không thể tải danh sách sản phẩm đã ẩn, vui lòng thử lại");
    })
  }

  reopen(product: ProductDTO) {
    if (this.isChanging) return;
    this.isChanging = true;
    this.productService.updateStatusProduct(product.id, this.idUser, 'ACTIVE').subscribe(
      () => this.onChanged("Đã mở bán lại sản phẩm"),
      error => this.onError(error, "Không thể mở bán lại sản phẩm"))
  }

  deleteProduct(product: ProductDTO) {
    if (this.isChanging || !confirm(`Xóa sản phẩm "${product.productName}"? Sản phẩm đã xóa không khôi phục được.`)) return;
    this.isChanging = true;
    this.productService.deleteProduct(product.id, this.idUser).subscribe(
      () => this.onChanged("Đã xóa sản phẩm"),
      error => this.onError(error, "Không thể xóa sản phẩm"))
  }

  private onChanged(message: string) {
    this.isChanging = false;
    this.toast.show(message);
    this.getAllInactiveProduct();
  }

  private onError(error: any, message: string) {
    this.isChanging = false;
    this.toast.error(getErrorMessage(error, message));
    // Server từ chối: sản phẩm có thể đã bị xóa ở nơi khác (mất mạng thì giữ nguyên)
    if (error?.status) this.getAllInactiveProduct();
  }
}
