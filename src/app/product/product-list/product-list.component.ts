import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {getErrorMessage, parsePage, setPreviousUrl, trackById} from "../../shared/utils";
import {ProductService} from "../../services/product.service";
import {ProductDTO} from "../../models/product-dto";
import {OrderService} from "../../services/order.service";
import {PageImpl} from "../../models/page-impl";
import {FormBuilder} from "@angular/forms";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";
import {CategoryService} from "../../services/category.service";
import {Category} from "../../models/category";
import {ProductSearch, ProductSort} from "../../models/product-search";
import {PRICE_MAX_DIGITS} from "../../shared/validators";

const NO_FILTER = {
  productName: '', stock: '1', idCategory: '', minPrice: '', maxPrice: '', sort: 'NEWEST' as ProductSort
};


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
  /** Các sản phẩm đang chờ thêm vào giỏ, để bấm đúp không thêm 2 lần */
  readonly addingIds = new Set<ProductDTO['id']>();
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
  private filter: Required<ProductSearch> = NO_FILTER;
  categories?: Category[]
  readonly sorts: { value: ProductSort, label: string }[] = [
    {value: 'NEWEST', label: 'Mới nhất'},
    {value: 'PRICE_ASC', label: 'Giá thấp đến cao'},
    {value: 'PRICE_DESC', label: 'Giá cao đến thấp'},
  ];

  searchForm = this.formBuilder.nonNullable.group(NO_FILTER);

  constructor(private productService: ProductService,
              private orderService: OrderService,
              private categoryService: CategoryService,
              private formBuilder: FormBuilder,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private toast: ToastService,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
  }

  ngOnInit(): void {
    // Trang, từ khoá và bộ lọc nằm trên URL: mở lại, tải lại trang hay bấm Back đều giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      this.currentPage = parsePage(params.get('page'));
      const filter: Required<ProductSearch> = {
        productName: params.get('productName') ?? '',
        stock: params.get('stock') == '0' ? '0' : '1',
        idCategory: /^\d{1,18}$/.test(params.get('category') ?? '') ? params.get('category')! : '',
        minPrice: this.parsePrice(params.get('minPrice')) ?? '',
        maxPrice: this.parsePrice(params.get('maxPrice')) ?? '',
        sort: this.sorts.find(s => s.value == params.get('sort'))?.value ?? 'NEWEST',
      };
      if (this.shownParams === JSON.stringify(this.toQueryParams(this.currentPage, filter))) return;
      this.searchForm.setValue(filter);
      this.filter = filter;
      this.getAllProduct(this.currentPage, this.pageSize);
    });
    this.getAllProductsInCartByUser()
    // Không tải được danh mục thì chỉ mất ô lọc theo danh mục, danh sách sản phẩm vẫn xem bình thường
    this.categoryService.getAllCategory().subscribe({next: rs => this.categories = rs, error: () => {}});
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại danh sách
    this.lastRequest++;
  }

  /** Giá trị mặc định để null cho URL gọn; số trang trên URL tính từ 1 */
  private toQueryParams(page: number, filter: Required<ProductSearch>) {
    return {
      page: page > 0 ? page + 1 : null,
      productName: filter.productName || null,
      stock: filter.stock == '0' ? '0' : null,
      category: filter.idCategory || null,
      minPrice: filter.minPrice || null,
      maxPrice: filter.maxPrice || null,
      sort: filter.sort == 'NEWEST' ? null : filter.sort,
    };
  }

  /** Giá trong ô nhập hoặc trên URL; để trống thì trả về '', không hợp lệ thì trả về undefined */
  private parsePrice(value: unknown): string | undefined {
    const price = String(value ?? '').trim();
    return price == '' || (/^\d+$/.test(price) && price.length <= PRICE_MAX_DIGITS) ? price : undefined;
  }

  get isFiltered(): boolean {
    return Object.values(this.toQueryParams(0, this.filter)).some(value => value != null);
  }

  clearFilter() {
    this.searchForm.setValue(NO_FILTER);
    this.search();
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
    const form = this.searchForm.getRawValue();
    const minPrice = this.parsePrice(form.minPrice);
    const maxPrice = this.parsePrice(form.maxPrice);
    if (minPrice === undefined || maxPrice === undefined) {
      this.toast.error(`Giá phải là số nguyên không âm, tối đa ${PRICE_MAX_DIGITS} chữ số`);
      return;
    }
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      this.toast.error("Giá từ không được lớn hơn giá đến");
      return;
    }
    this.filter = {...form, productName: form.productName.trim(), minPrice, maxPrice};
    this.goToPage(0);
  }

  getAllProduct(page: any, size: any) {
    const request = ++this.lastRequest;
    const queryParams = this.toQueryParams(page, this.filter);
    this.shownParams = JSON.stringify(queryParams);
    this.currentUrl = this.router.createUrlTree(['/'], {queryParams}).toString();
    setPreviousUrl(this.currentUrl);
    this.productService.getAllProduct(this.filter, page, size).subscribe(rs => {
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
      this.messageLoadError = getErrorMessage(error, "Không thể tải danh sách sản phẩm, vui lòng thử lại");
      this.isLoading = false;
    })
  }

  addToCart(product: ProductDTO) {
    if (this.addingIds.has(product.id)) return;
    this.addingIds.add(product.id);
    this.orderService.addToCart(this.idUser, product).subscribe(() => {
      this.addingIds.delete(product.id);
      this.toast.show("Thêm sản phẩm vào giỏ hàng thành công")
      this.getAllProductsInCartByUser()
    }, error => {
      this.addingIds.delete(product.id);
      // Ví dụ: sản phẩm vừa hết hàng, ngừng bán hoặc đã đủ số lượng trong giỏ
      this.toast.error(getErrorMessage(error, "Không thể thêm sản phẩm vào giỏ hàng"))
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
