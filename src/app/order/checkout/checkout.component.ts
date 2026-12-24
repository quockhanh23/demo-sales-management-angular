import {Component, OnInit} from '@angular/core';
import {OrderService} from "../../services/order.service";
import {environment} from "../../../environments/environment";
import {ShoppingCartDetailDTO} from "../../models/ShoppingCartDetailDTO";
import {ShoppingCartDTO} from "../../models/ShoppingCartDTO";
import {Address} from "../../models/address";
import {AddressService} from "../../services/address.service";
import {OrderPaymentService} from "../../services/order-payment.service";
import {switchMap} from "rxjs";
import {FormControl} from "@angular/forms";

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {

  idUser?: any
  orderProductDetailDTOS?: ShoppingCartDetailDTO[]
  shoppingCartDTO?: ShoppingCartDTO
  idOrderProduct?: any
  count = 0
  addressInUse?: Address
  messageError?: string
  orderSuccess = false
  noteControl = new FormControl('', {nonNullable: true})
  isSubmitting = false

  constructor(private orderService: OrderService,
              private addressService: AddressService,
              private orderPaymentService: OrderPaymentService) {
    this.idUser = localStorage.getItem("id")
    environment.previousUrl = window.location.pathname;
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == '') return;
    this.getAllOrderByUser();
    this.getAllProductsInCartByUser();
    this.getAddressInUse();
  }

  /** Giỏ có sản phẩm ngừng bán thì không đặt hàng được, phải xóa sản phẩm đó trước */
  get hasUnavailableProduct(): boolean {
    return this.orderProductDetailDTOS?.some(item => item.available === false) ?? false;
  }

  getAddressInUse() {
    this.addressService.getAddressInUse(this.idUser).subscribe(rs => {
      this.addressInUse = rs
    })
  }

  getAllOrderByUser() {
    this.orderService.getDetailOrder(this.idUser).subscribe(rs => {
      this.shoppingCartDTO = rs
      this.orderProductDetailDTOS = rs.shoppingCartDetailDTOList
      if (this.orderProductDetailDTOS != null && this.orderProductDetailDTOS.length > 0) {
        this.idOrderProduct = this.orderProductDetailDTOS[0]?.idOrderProduct
      }
    })
  }

  getAllProductsInCartByUser() {
    this.orderService.getAllProductsInCartByUser(this.idUser).subscribe(rs => {
      this.count = rs
    }, error => {
      console.log("Lỗi getAllProductsInCartByUser: " + JSON.stringify(error))
    })
  }

  updateStatus() {
    if (this.isSubmitting || this.hasUnavailableProduct || this.count == 0 || this.addressInUse == null || this.idOrderProduct == null) return;
    this.isSubmitting = true;
    this.messageError = undefined;
    const noteValue = this.noteControl.value.trim();
    let payment = {
      idUser: this.idUser,
      idShoppingCart: this.idOrderProduct,
      idAddress: this.addressInUse?.id,
      note: noteValue,
      totalOrderAmount: this.shoppingCartDTO?.totalPrice,
      deliveryMethod: 'COD',
    }
    // Chạy tuần tự: đổi trạng thái giỏ hàng xong mới tạo thanh toán (giữ thứ tự gọi như cũ)
    this.orderService.changeStatus(this.idOrderProduct, this.idUser, "BOUGHT").pipe(
      switchMap(() => this.orderPaymentService.createPayment(payment))
    ).subscribe(() => {
      this.isSubmitting = false;
      this.orderSuccess = true;
    }, error => {
      this.isSubmitting = false;
      this.messageError = error?.error?.message ?? 'Đặt hàng thất bại, vui lòng thử lại.'
      console.log("Lỗi đặt hàng: " + JSON.stringify(error))
    })
  }

  removeFromCart(idOrderProductDetail: any) {
    this.orderService.removeFromCart(this.idUser, idOrderProductDetail).subscribe(() => {
      this.getAllOrderByUser();
      this.getAllProductsInCartByUser();
    })
  }
}
