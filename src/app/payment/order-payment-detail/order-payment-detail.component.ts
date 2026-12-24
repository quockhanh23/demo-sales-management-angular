import {Component, OnInit} from '@angular/core';
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {UserService} from "../../services/user.service";
import {ActivatedRoute} from "@angular/router";
import {OrderPaymentHistory} from "../../models/order-payment-history";
import {ShoppingCartDetailDTO} from "../../models/ShoppingCartDetailDTO";
import {OrderService} from "../../services/order.service";
import {AddressService} from "../../services/address.service";
import {Address} from "../../models/address";
import {User} from "../../models/user";
import {ToastService} from "../../services/toast.service";
import {environment} from "../../../environments/environment";

@Component({
  selector: 'app-order-payment-detail',
  templateUrl: './order-payment-detail.component.html',
  styleUrls: ['./order-payment-detail.component.css']
})
export class OrderPaymentDetailComponent implements OnInit {

  orderPayment?: OrderPayment
  orderPaymentHistories?: OrderPaymentHistory[]
  orderProductDetailDTOS?: ShoppingCartDetailDTO[]
  deliveryAddress?: Address
  userOrder?: User
  idUserLogin?: any
  role?: any
  idOrderPayment?: any

  constructor(private orderPaymentService: OrderPaymentService,
              private userService: UserService,
              private addressService: AddressService,
              private orderService: OrderService,
              private activatedRoute: ActivatedRoute,
              private toast: ToastService) {
    this.idUserLogin = localStorage.getItem("id")
    this.role = localStorage.getItem("role")
  }

  ngOnInit(): void {
    if (this.idUserLogin == null || this.idUserLogin == '') return;
    this.activatedRoute.paramMap.subscribe(rs => {
      const idOrderPayment = rs.get('id')
      this.idOrderPayment = idOrderPayment
      this.getDetailOrderPayment(idOrderPayment);
      this.getAllHistoryOfOrderPayment(idOrderPayment);
    })
  }

  checkDelivery(): boolean {
    return this.role != 'ROLE_ADMIN'
      && this.orderPayment?.orderPaymentStatus == 'ORDER_CONFIRM'
      && this.orderPayment?.estimatedOverdue == true;
  }

  canCancel(): boolean {
    return this.orderPayment?.orderPaymentStatus == 'ORDER_SUCCESSFUL'
      || this.orderPayment?.orderPaymentStatus == 'ORDER_CONFIRM';
  }

  canReturn(): boolean {
    return this.orderPayment?.orderPaymentStatus == 'DELIVERY_SUCCESSFUL';
  }

  cancelOrder() {
    if (confirm("Bạn có chắc muốn hủy đơn hàng này?")) this.updateStatusPayment('ORDER_CANCELLED');
  }

  returnOrder() {
    if (confirm("Bạn có chắc muốn trả đơn hàng này?")) this.updateStatusPayment('ORDER_RETURN');
  }

  updateStatusPayment(status: any) {
    console.log("this.idOrderPayment: " + this.idOrderPayment)
    if (this.idOrderPayment == null) return;
    this.orderPaymentService.updateStatusPayment(this.idUserLogin, this.idOrderPayment, status).subscribe(() => {
      this.getDetailOrderPayment(this.idOrderPayment);
      this.getAllHistoryOfOrderPayment(this.idOrderPayment);
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể cập nhật trạng thái đơn hàng")
      console.log("Lỗi updateStatusPayment: " + JSON.stringify(error))
    })
  }

  getDetailOrderPayment(idOrderPayment: any) {
    this.orderPaymentService.getDetailOrderPayment(this.idUserLogin, idOrderPayment).subscribe(rs => {
      this.orderPayment = rs;
      this.userService.getInformation(this.orderPayment.idUser).subscribe(rs => {
        this.userOrder = rs
      })
      // Địa chỉ đã chọn lúc đặt hàng, không phải địa chỉ mặc định hiện tại
      this.addressService.getDetailAddress(this.idUserLogin, this.orderPayment.idAddress).subscribe(rs => {
        this.deliveryAddress = rs
      })
      this.getDetailShoppingCartById(this.orderPayment?.idShoppingCart);
    })
  }

  getAllHistoryOfOrderPayment(idOrderPayment: any) {
    this.orderPaymentService.getAllHistoryOfOrderPayment(this.idUserLogin, idOrderPayment).subscribe(rs => {
      this.orderPaymentHistories = rs;
    })
  }

  getDetailShoppingCartById(idShoppingCart: any) {
    this.orderService.getDetailShoppingCartById(this.idUserLogin, idShoppingCart).subscribe(rs => {
      this.orderProductDetailDTOS = rs.shoppingCartDetailDTOList
    })
  }

  getPreviousUrl() {
    if (environment.previousUrl == '') {
      return "/"
    } else {
      return environment.previousUrl
    }
  }
}
