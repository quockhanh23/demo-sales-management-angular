import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder, Validators} from "@angular/forms";
import {ActivatedRoute, Router} from "@angular/router";
import {getErrorMessage, getLastPageIfOutOfRange, parsePage, setPreviousUrl, trackById} from "../../shared/utils";
import {PRICE_VALIDATORS, quantityValidators} from "../../shared/validators";
import {ProductDTO} from "../../models/product-dto";
import {ProductService} from "../../services/product.service";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";

/** Còn từ 1 đến ngần này thì gắn nhãn "Sắp hết", giống ProductFilter.LOW_STOCK_MAX của backend */
const LOW_STOCK_MAX = 5;

/** Bảng quản lý mọi sản phẩm chưa xóa: tìm, sửa nhanh giá và số lượng, ẩn / mở bán lại, xóa */
@Component({
  selector: 'app-admin-product',
  templateUrl: './admin-product.component.html',
  styleUrls: ['./admin-product.component.css']
})
export class AdminProductComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;
  readonly filters = [
    {value: 'ALL', label: 'Tất cả'},
    {value: 'SELLING', label: 'Đang bán'},
    {value: 'LOW_STOCK', label: 'Sắp hết hàng'},
    {value: 'OUT_OF_STOCK', label: 'Hết hàng'},
    {value: 'HIDDEN', label: 'Đã ẩn'},
  ]

  products?: ProductDTO[]
  messageLoadError?: string
  selectedFilter = 'ALL'
  /** Từ khóa đang áp dụng; chữ mới gõ mà chưa bấm Tìm thì chưa tính */
  keyword = ''
  /** Mở từ trang Tổng quan (?from=dashboard) thì nút quay lại về đó, còn lại về trang chủ */
  fromDashboard = false
  currentPage = 0
  totalPages = 0
  totalProducts = 0
  isChanging = false
  /** Sản phẩm đang sửa giá / số lượng ngay trong bảng */
  editing?: ProductDTO
  readonly keywordControl = this.formBuilder.nonNullable.control('');
  readonly editForm = this.formBuilder.nonNullable.group({
    price: ['', PRICE_VALIDATORS],
    quantity: [0, Validators.compose(quantityValidators(0))],
  });
  private readonly idUser = this.auth.idUser
  private loadStarted = false
  private lastRequest = 0
  private destroyed = false

  constructor(private productService: ProductService,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private formBuilder: FormBuilder,
              private toast: ToastService,
              private auth: AuthService) {
  }

  ngOnInit(): void {
    // Bộ lọc và số trang nằm trên URL: xem chi tiết sản phẩm rồi quay lại vẫn giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      const value = params.get('filter');
      const filter = this.filters.some(f => f.value == value) ? value! : 'ALL';
      const keyword = params.get('keyword') ?? '';
      const page = parsePage(params.get('page'));
      const fromDashboard = params.get('from') == 'dashboard';
      if (this.loadStarted && filter == this.selectedFilter && keyword == this.keyword && page == this.currentPage
        && fromDashboard == this.fromDashboard) return;
      this.fromDashboard = fromDashboard;
      this.loadProducts(filter, keyword, page);
    });
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại danh sách
    this.lastRequest++;
    this.destroyed = true;
  }

  search() {
    this.showProducts(this.selectedFilter, this.keywordControl.value.trim());
  }

  showProducts(filter: string, keyword = this.keyword, page = 0) {
    this.loadProducts(filter, keyword, page);
    this.router.navigate([], {
      relativeTo: this.activatedRoute, queryParams: this.urlParams, replaceUrl: true,
    }).then();
  }

  isLowStock(product: ProductDTO): boolean {
    const quantity = product.quantity ?? 0;
    return quantity > 0 && quantity <= LOW_STOCK_MAX;
  }

  startEdit(product: ProductDTO) {
    this.editing = product;
    // Giá cũ có thể lưu dạng 1,500,000
    this.editForm.setValue({price: String(product.price ?? '').replace(/,/g, ''), quantity: product.quantity ?? 0});
  }

  cancelEdit() {
    this.editing = undefined;
  }

  saveEdit() {
    if (!this.editing || this.isChanging || this.editForm.invalid) return;
    const {price, quantity} = this.editForm.getRawValue();
    this.isChanging = true;
    this.productService.updatePriceAndQuantity(this.editing.id, this.idUser, {
      price, quantity: Number(quantity), originalQuantity: this.editing.quantity,
    }).subscribe(
      () => this.onChanged("Đã cập nhật sản phẩm"),
      error => this.onError(error, "Không thể cập nhật sản phẩm"))
  }

  changeStatus(product: ProductDTO, status: 'ACTIVE' | 'INACTIVE') {
    if (this.isChanging) return;
    this.isChanging = true;
    this.productService.updateStatusProduct(product.id, this.idUser, status).subscribe(
      () => this.onChanged(status == 'ACTIVE' ? "Đã mở bán lại sản phẩm" : "Đã ẩn sản phẩm"),
      error => this.onError(error, "Không thể đổi trạng thái sản phẩm"))
  }

  deleteProduct(product: ProductDTO) {
    if (this.isChanging || !confirm(`Xóa sản phẩm "${product.productName}"? Sản phẩm đã xóa không khôi phục được.`)) return;
    this.isChanging = true;
    this.productService.deleteProduct(product.id, this.idUser).subscribe(
      () => this.onChanged("Đã xóa sản phẩm"),
      error => this.onError(error, "Không thể xóa sản phẩm"))
  }

  reload() {
    this.showProducts(this.selectedFilter, this.keyword, this.currentPage);
  }

  private onChanged(message: string) {
    this.isChanging = false;
    this.toast.show(message);
    this.reloadIfActive();
  }

  private onError(error: any, message: string) {
    this.isChanging = false;
    this.toast.error(getErrorMessage(error, message));
    // Server từ chối: tồn kho hoặc sản phẩm đã đổi ở nơi khác, tải lại để thấy số mới (mất mạng thì giữ nguyên)
    if (error?.status) this.reloadIfActive();
  }

  /** Đã sang trang khác trong lúc chờ thì thôi */
  private reloadIfActive() {
    if (!this.destroyed) this.reload();
  }

  private get urlParams() {
    return {
      filter: this.selectedFilter == 'ALL' ? null : this.selectedFilter,
      keyword: this.keyword || null,
      page: this.currentPage > 0 ? this.currentPage + 1 : null,
      from: this.fromDashboard ? 'dashboard' : null,
    };
  }

  private loadProducts(filter: string, keyword: string, page: number) {
    const request = ++this.lastRequest;
    this.loadStarted = true;
    this.selectedFilter = filter;
    this.keyword = keyword;
    this.currentPage = page;
    this.editing = undefined;
    this.keywordControl.setValue(keyword);
    setPreviousUrl(this.router.createUrlTree(['/managementProduct'], {queryParams: this.urlParams}).toString());
    this.productService.searchForAdmin(this.idUser, keyword, filter, page).subscribe(result => {
      if (request !== this.lastRequest) return; // đã chuyển bộ lọc / trang khác trong lúc chờ
      const lastPage = getLastPageIfOutOfRange(page, result.page.totalPages);
      if (lastPage !== undefined) {
        this.showProducts(filter, keyword, lastPage);
        return;
      }
      this.messageLoadError = undefined;
      this.products = result.content;
      this.totalPages = result.page.totalPages;
      this.totalProducts = result.page.totalElements;
    }, error => {
      if (request !== this.lastRequest) return;
      this.products = undefined;
      this.messageLoadError = getErrorMessage(error, "Không thể tải danh sách sản phẩm, vui lòng thử lại");
    })
  }
}
