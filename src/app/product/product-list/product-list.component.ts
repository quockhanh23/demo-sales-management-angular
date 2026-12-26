import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {trackById} from "../../shared/utils";
import {ProductService} from "../../services/product.service";
import {ProductDTO} from "../../models/product-dto";
import {OrderService} from "../../services/order.service";
import {environment} from "../../../environments/environment";
import {PageImpl} from "../../models/page-impl";
import {FormBuilder, FormControl, FormGroup} from "@angular/forms";
import {ToastService} from "../../services/toast.service";

const MAX_PAGE = 1_000_000;

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.css']
})
export class ProductListComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;

  productDTOPage?: PageImpl
  products?: ProductDTO[]
  idUser: any
  countProductOfUser = 0
  currentPage: number = 0;
  readonly pageSize = 8;
  isLoading: boolean = true;
  messageLoadError?: string;
  /** URL của danh sách đang xem, để đăng nhập xong quay lại đúng chỗ */
  currentUrl = '/';
  /** Số thứ tự lần tải gần nhất, để bỏ qua kết quả về chậm của lần tải trước */
  private lastRequest = 0;
  /** Query params của danh sách đang hiển thị, để biết URL có đổi so với màn hình hay không */
  private shownParams?: string;
  /** Bộ lọc đang áp dụng. Chữ mới gõ mà chưa bấm Tìm thì chưa tính, để chuyển trang không nhảy sang từ khoá khác */
  private filter = {productName: '', stock: '1'};

  searchForm: FormGroup = this.formBuilder.group({
    productName: new FormControl(''),
    stock: new FormControl('1'),
  });

  constructor(private productService: ProductService,
              private orderService: OrderService,
              private formBuilder: FormBuilder,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
  }

  ngOnInit(): void {
    // Trang, từ khoá và bộ lọc nằm trên URL: mở lại, tải lại trang hay bấm Back đều giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      // Chặn số quá lớn gõ trên URL; trang không tồn tại sẽ được đưa về trang cuối
      const page = Math.min(Math.floor(Number(params.get('page'))), MAX_PAGE);
      this.currentPage = page > 1 ? page - 1 : 0;
      const stock = params.get('stock') == '0' ? '0' : '1';
      const productName = params.get('productName') ?? '';
      if (this.shownParams === JSON.stringify(this.toQueryParams(this.currentPage, productName, stock))) return;
      this.searchForm.setValue({productName, stock});
      this.filter = {productName, stock};
      this.getAllProduct(this.currentPage, this.pageSize);
    });
    this.getAllProductsInCartByUser()
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại danh sách
    this.lastRequest++;
  }

  /** Giá trị mặc định để null cho URL gọn; số trang trên URL tính từ 1 */
  private toQueryParams(page: number, productName: string, stock: string) {
    return {
      page: page > 0 ? page + 1 : null,
      productName: productName || null,
      stock: stock == '0' ? '0' : null,
    };
  }

  get totalPages(): number {
    return this.productDTOPage?.page?.totalPages ?? 0;
  }

  get hasPreviousPage(): boolean {
    return this.currentPage > 0;
  }

  get hasNextPage(): boolean {
    return this.currentPage + 1 < this.totalPages;
  }

  /** Tìm kiếm / đổi bộ lọc: luôn quay về trang đầu */
  search() {
    this.filter = {
      productName: (this.searchForm.value.productName ?? '').trim(),
      stock: this.searchForm.value.stock ?? '1',
    };
    this.goToPage(0);
  }

  getAllProduct(page: any, size: any) {
    const request = ++this.lastRequest;
    const {productName, stock} = this.filter;
    const queryParams = this.toQueryParams(page, productName, stock);
    this.shownParams = JSON.stringify(queryParams);
    this.currentUrl = this.router.createUrlTree(['/'], {queryParams}).toString();
    environment.previousUrl = this.currentUrl;
    this.productService.getAllProduct(productName, stock, page, size).subscribe(rs => {
      if (request !== this.lastRequest) return;
      // Trang không còn tồn tại (ví dụ sản phẩm vừa bán hết): về trang cuối
      const totalPages = rs.page?.totalPages ?? 0;
      if (page > 0 && page >= totalPages) {
        // Thay URL hiện tại, nếu không bấm Back sẽ gặp lại trang không tồn tại và bị kẹt
        this.goToPage(Math.max(totalPages - 1, 0), true);
        return;
      }
      this.messageLoadError = undefined;
      this.productDTOPage = rs
      this.products = rs.content;
      this.isLoading = false;
    }, error => {
      if (request !== this.lastRequest) return;
      this.products = undefined;
      this.messageLoadError = error?.error?.message ?? "Không thể tải danh sách sản phẩm, vui lòng thử lại";
      this.isLoading = false;
    })
  }

  addToCart(product: ProductDTO) {
    this.orderService.addToCart(this.idUser, product).subscribe(() => {
      this.toast.show("Thêm sản phẩm vào giỏ hàng thành công")
      this.getAllProductsInCartByUser()
    }, error => {
      // Ví dụ: sản phẩm vừa hết hàng, ngừng bán hoặc đã đủ số lượng trong giỏ
      this.toast.show(error?.error?.message ?? "Không thể thêm sản phẩm vào giỏ hàng")
    })
  }

  getAllProductsInCartByUser() {
    if (this.idUser == null || this.idUser == '') return;
    this.orderService.getAllProductsInCartByUser(this.idUser).subscribe(rs => {
      this.countProductOfUser = rs
    })
  }

  previousPage() {
    if (!this.hasPreviousPage) return;
    this.goToPage(this.currentPage - 1);
  }

  nextPage() {
    if (!this.hasNextPage) return;
    this.goToPage(this.currentPage + 1);
  }

  // Không bật isLoading ở đây: nếu bật thì cả trang (kể cả ô tìm kiếm) bị ẩn rồi tạo lại, ô tìm kiếm mất focus
  private goToPage(page: number, replaceUrl = false) {
    this.currentPage = page;
    this.getAllProduct(page, this.pageSize);
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: JSON.parse(this.shownParams ?? '{}'),
      replaceUrl,
    }).then();
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

}
