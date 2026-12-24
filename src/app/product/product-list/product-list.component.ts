import {Component, OnInit} from '@angular/core';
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

  productDTOPage?: PageImpl
  products?: ProductDTO[]
  idUser: any
  role?: any
  countAllProduct?: number = 0
  countProductOfUser = 0
  checkUser = false;
  currentPage?: number = 0;
  currentPageAddOne?: number = 1;
  readonly pageSize = 8;
  isLoading: boolean = true;

  searchForm: FormGroup = this.formBuilder.group({
    productName: new FormControl(''),
    stock: new FormControl('1'),
  });

  constructor(private productService: ProductService,
              private orderService: OrderService,
              private formBuilder: FormBuilder,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
    this.role = localStorage.getItem("role")
    environment.previousUrl = window.location.pathname;
    console.log("environment.previousUrl: " + environment.previousUrl)
  }

  ngOnInit(): void {
    this.idUser = localStorage.getItem("id")
    this.checkUser = this.idUser == null || this.idUser == '';
    this.getAllProduct(this.currentPage, this.pageSize);
    this.getAllProductsInCartByUser()
  }

  get totalPages(): number {
    return this.productDTOPage?.page?.totalPages ?? 0;
  }

  get hasPreviousPage(): boolean {
    return (this.currentPage ?? 0) > 0;
  }

  get hasNextPage(): boolean {
    return (this.currentPage ?? 0) + 1 < this.totalPages;
  }

  checkRoleAdmin() {
    if (this.role == null) return false;
    return this.role == "ROLE_ADMIN";
  }

  /** Tìm kiếm / đổi bộ lọc: luôn quay về trang đầu */
  search() {
    this.goToPage(0);
  }

  getAllProduct(page: any, size: any) {
    const stock = this.searchForm.value.stock ?? '1';
    const productName = this.searchForm.value.productName ?? '';
    this.productService.getAllProduct(productName, stock, page, size).subscribe(rs => {
      this.productDTOPage = rs
      this.products = rs.content;
      this.countAllProduct = rs?.content?.length
      this.isLoading = false;
    }, error => {
      this.isLoading = false;
      console.log("Lỗi getAllProduct: ", JSON.stringify(error))
    })
  }

  addToCart(product: ProductDTO) {
    this.orderService.addToCart(this.idUser, product).subscribe(() => {
      this.toast.show("Thêm sản phẩm vào giỏ hàng thành công")
      this.getAllProductsInCartByUser()
      this.ngOnInit()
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
    this.goToPage((this.currentPage ?? 0) - 1);
  }

  nextPage() {
    if (!this.hasNextPage) return;
    this.goToPage((this.currentPage ?? 0) + 1);
  }

  private goToPage(page: number) {
    this.isLoading = true;
    this.currentPage = page;
    this.currentPageAddOne = page + 1;
    this.getAllProduct(page, this.pageSize);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }

}
