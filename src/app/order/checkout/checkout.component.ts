import {Component, OnInit} from '@angular/core';
import {getOverStockMessage, isOverStock, trackById} from "../../shared/utils";
import {OrderService} from "../../services/order.service";
import {environment} from "../../../environments/environment";
import {ShoppingCartDetailDTO} from "../../models/ShoppingCartDetailDTO";
import {ShoppingCartDTO} from "../../models/ShoppingCartDTO";
import {Address} from "../../models/address";
import {AddressService} from "../../services/address.service";
import {OrderPaymentService} from "../../services/order-payment.service";
import {switchMap} from "rxjs";
import {FormControl} from "@angular/forms";
import {ToastService} from "../../services/toast.service";

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {

  readonly trackById = trackById;
  readonly isOverStock = isOverStock;
  readonly getOverStockMessage = getOverStockMessage;

  idUser?: any
  orderProductDetailDTOS?: ShoppingCartDetailDTO[]
  shoppingCartDTO?: ShoppingCartDTO
  idOrderProduct?: any
  addressInUse?: Address
  /** Đã tải xong địa chỉ: chỉ khi đó mới biết khách có địa chỉ hay chưa */
  addressLoaded = false
  addressLoadError?: string
  cartLoadError?: string
  messageError?: string
  orderSuccess = false
  noteControl = new FormControl('', {nonNullable: true})
  isSubmitting = false
  private lastRequest = 0;

  constructor(private orderService: OrderService,
              private addressService: AddressService,
              private orderPaymentService: OrderPaymentService,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
    environment.previousUrl = window.location.pathname;
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == '') return;
    this.getAllOrderByUser();
    this.getAddressInUse();
  }

  get count(): number {
    return this.orderProductDetailDTOS?.length ?? 0;
  }

  /** Giỏ có sản phẩm ngừng bán thì không đặt hàng được, phải xóa sản phẩm đó trước */
  get hasUnavailableProduct(): boolean {
    return this.orderProductDetailDTOS?.some(item => item.available === false) ?? false;
  }

  /** Giỏ có sản phẩm vượt tồn kho thì server cũng sẽ từ chối, nên báo trước khi đặt */
  get hasOverStockProduct(): boolean {
    return this.orderProductDetailDTOS?.some(isOverStock) ?? false;
  }

  getAddressInUse() {
    this.addressLoadError = undefined;
    this.addressService.getAddressInUse(this.idUser).subscribe(rs => {
      // Chưa có địa chỉ thì server có thể trả về null hoặc địa chỉ rỗng (không có id)
      this.addressInUse = rs?.id ? rs : undefined;
      this.addressLoaded = true;
    }, error => {
      this.addressLoadError = error?.error?.message ?? "Không thể tải địa chỉ giao hàng, vui lòng thử lại";
    })
  }

  getAllOrderByUser() {
    // Xóa nhanh nhiều sản phẩm: chỉ dùng kết quả của lần tải mới nhất, bỏ kết quả cũ về muộn
    const request = ++this.lastRequest;
    this.orderService.getDetailOrder(this.idUser).subscribe(rs => {
      if (request !== this.lastRequest) return;
      this.cartLoadError = undefined;
      this.shoppingCartDTO = rs
      this.orderProductDetailDTOS = rs.shoppingCartDetailDTOList
      if (this.orderProductDetailDTOS != null && this.orderProductDetailDTOS.length > 0) {
        this.idOrderProduct = this.orderProductDetailDTOS[0]?.idOrderProduct
      }
    }, error => {
      if (request !== this.lastRequest) return;
      this.cartLoadError = error?.error?.message ?? "Không thể tải giỏ hàng, vui lòng thử lại";
    })
  }

  updateStatus() {
    if (this.isSubmitting || this.hasUnavailableProduct || this.hasOverStockProduct || this.count == 0 || this.addressInUse == null || this.idOrderProduct == null) return;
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
      // Giá / tồn kho / địa chỉ có thể vừa đổi: tải lại để khách thấy thông tin mới nhất
      this.getAllOrderByUser();
      this.getAddressInUse();
    })
  }

  removeFromCart(idOrderProductDetail: any) {
    this.orderService.removeFromCart(this.idUser, idOrderProductDetail).subscribe(() => {
      // Giỏ đã đổi: lỗi của lần đặt trước không còn đúng
      this.messageError = undefined;
      this.getAllOrderByUser();
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể xóa sản phẩm khỏi giỏ hàng")
    })
  }
}
