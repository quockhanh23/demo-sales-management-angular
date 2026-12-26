import {Component, OnInit} from '@angular/core';
import {trackById} from "../../shared/utils";
import {ProductService} from "../../services/product.service";
import {ProductDTO} from "../../models/product-dto";
import {OrderService} from "../../services/order.service";
import {environment} from "../../../environments/environment";
import {PageImpl} from "../../models/page-impl";
import {FormBuilder, FormControl, FormGroup} from "@angular/forms";
import {ToastService} from "../../services/toast.service";

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.css']
})
export class ProductListComponent implements OnInit {

  readonly trackById = trackById;

  productDTOPage?: PageImpl
  products?: ProductDTO[]
  idUser: any
  countProductOfUser = 0
  currentPage: number = 0;
  readonly pageSize = 8;
  isLoading: boolean = true;
  messageLoadError?: string;
  /** Số thứ tự lần tải gần nhất, để bỏ qua kết quả về chậm của lần tải trước */
  private lastRequest = 0;

  searchForm: FormGroup = this.formBuilder.group({
    productName: new FormControl(''),
    stock: new FormControl('1'),
  });

  constructor(private productService: ProductService,
              private orderService: OrderService,
              private formBuilder: FormBuilder,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
    environment.previousUrl = window.location.pathname;
  }

  ngOnInit(): void {
    this.getAllProduct(this.currentPage, this.pageSize);
    this.getAllProductsInCartByUser()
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
    this.goToPage(0);
  }

  getAllProduct(page: any, size: any) {
    const request = ++this.lastRequest;
    const stock = this.searchForm.value.stock ?? '1';
    const productName = this.searchForm.value.productName ?? '';
    this.productService.getAllProduct(productName, stock, page, size).subscribe(rs => {
      if (request !== this.lastRequest) return;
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
  private goToPage(page: number) {
    this.currentPage = page;
    this.getAllProduct(page, this.pageSize);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

}
