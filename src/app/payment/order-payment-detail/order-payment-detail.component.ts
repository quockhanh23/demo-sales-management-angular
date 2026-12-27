import {Component, OnInit} from '@angular/core';
import {getPreviousQueryParams, getPreviousUrl, isOverdue} from "../../shared/utils";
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

@Component({
  selector: 'app-order-payment-detail',
  templateUrl: './order-payment-detail.component.html',
  styleUrls: ['./order-payment-detail.component.css']
})
export class OrderPaymentDetailComponent implements OnInit {

  readonly isOverdue = isOverdue;

  orderPayment?: OrderPayment
  orderPaymentHistories?: OrderPaymentHistory[]
  orderProductDetailDTOS?: ShoppingCartDetailDTO[]
  deliveryAddress?: Address
  userOrder?: User
  idUserLogin?: any
  role?: any
  idOrderPayment?: any
  isUpdating = false
  messageLoadError?: string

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
    })
  }

  /** Đơn đang giao: người mua xác nhận đã nhận hàng, admin xác nhận đã giao (không cần chờ quá hạn) */
  checkDelivery(): boolean {
    return this.orderPayment?.orderPaymentStatus == 'ORDER_CONFIRM';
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
    if (this.idOrderPayment == null || this.isUpdating) return;
    this.isUpdating = true;
    this.orderPaymentService.updateStatusPayment(this.idUserLogin, this.idOrderPayment, status).subscribe(rs => {
      this.isUpdating = false;
      // API trả về đơn đã cập nhật; người đặt, địa chỉ, sản phẩm giữ nguyên nên không tải lại
      this.orderPayment = rs;
      this.getAllHistoryOfOrderPayment(this.idOrderPayment);
    }, error => {
      this.isUpdating = false;
      this.toast.show(error?.error?.message ?? "Không thể cập nhật trạng thái đơn hàng")
      // Đơn có thể vừa được người khác đổi trạng thái: tải lại để trạng thái và các nút đúng với hiện tại
      this.refreshStatus();
    })
  }

  private refreshStatus() {
    this.orderPaymentService.getDetailOrderPayment(this.idUserLogin, this.idOrderPayment).subscribe(rs => {
      this.orderPayment = rs;
      this.getAllHistoryOfOrderPayment(this.idOrderPayment);
    }, () => {
      // Đã báo lỗi ở bước cập nhật, giữ nguyên nội dung đang hiển thị
    })
  }

  getDetailOrderPayment(idOrderPayment: any) {
    this.orderPayment = undefined;
    this.messageLoadError = undefined;
    this.orderPaymentService.getDetailOrderPayment(this.idUserLogin, idOrderPayment).subscribe(rs => {
      this.orderPayment = rs;
      this.getAllHistoryOfOrderPayment(idOrderPayment);
      this.userService.getInformation(this.orderPayment.idUser).subscribe(rs => {
        this.userOrder = rs
      }, error => {
        this.toast.show(error?.error?.message ?? "Không thể tải thông tin người đặt")
      })
      // Địa chỉ đã chọn lúc đặt hàng, không phải địa chỉ mặc định hiện tại
      this.addressService.getDetailAddress(this.idUserLogin, this.orderPayment.idAddress).subscribe(rs => {
        this.deliveryAddress = rs
      }, error => {
        this.toast.show(error?.error?.message ?? "Không thể tải địa chỉ giao hàng")
      })
      this.getDetailShoppingCartById(this.orderPayment?.idShoppingCart);
    }, error => {
      this.messageLoadError = error?.error?.message ?? "Không thể tải đơn hàng, vui lòng thử lại";
    })
  }

  getAllHistoryOfOrderPayment(idOrderPayment: any) {
    this.orderPaymentService.getAllHistoryOfOrderPayment(this.idUserLogin, idOrderPayment).subscribe(rs => {
      this.orderPaymentHistories = rs;
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể tải lịch sử đơn hàng")
    })
  }

  getDetailShoppingCartById(idShoppingCart: any) {
    this.orderService.getDetailShoppingCartById(this.idUserLogin, idShoppingCart).subscribe(rs => {
      this.orderProductDetailDTOS = rs.shoppingCartDetailDTOList
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể tải sản phẩm trong đơn")
    })
  }

  // Quay lại đúng bộ lọc / tab đang xem của trang trước
  readonly backLink = [getPreviousUrl()];
  readonly backQueryParams = getPreviousQueryParams();
}
