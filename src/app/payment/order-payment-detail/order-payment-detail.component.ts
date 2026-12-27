import {Component, OnDestroy, OnInit} from '@angular/core';
import {Observable} from "rxjs";
import {formatRegion, getErrorMessage, getPreviousQueryParams, getPreviousUrl, isReturnRequested} from "../../shared/utils";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {UserService} from "../../services/user.service";
import {FormControl, Validators} from "@angular/forms";
import {whitespaceValidator} from "../../shared/validators";
import {ActivatedRoute, Router} from "@angular/router";
import {OrderPaymentHistory} from "../../models/order-payment-history";
import {ShoppingCartDetailDTO} from "../../models/ShoppingCartDetailDTO";
import {OrderService} from "../../services/order.service";
import {AddressService} from "../../services/address.service";
import {Address} from "../../models/address";
import {User} from "../../models/user";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";
import {PageTitleStrategy} from "../../page-title.strategy";

@Component({
  selector: 'app-order-payment-detail',
  templateUrl: './order-payment-detail.component.html',
  styleUrls: ['./order-payment-detail.component.css']
})
export class OrderPaymentDetailComponent implements OnInit, OnDestroy {

  readonly formatRegion = formatRegion;
  readonly isReturnRequested = isReturnRequested;

  orderPayment?: OrderPayment
  orderPaymentHistories?: OrderPaymentHistory[]
  orderProductDetailDTOS?: ShoppingCartDetailDTO[]
  deliveryAddress?: Address
  userOrder?: User
  idUserLogin?: any
  role?: any
  idOrderPayment?: any
  isUpdating = false
  isReordering = false
  private destroyed = false
  messageLoadError?: string
  /** Đang mở ô nhập lý do trả hàng (người mua) hoặc lý do từ chối (admin) */
  showReasonForm = false
  reasonControl = new FormControl('', {nonNullable: true, validators: [Validators.required, whitespaceValidator()]})

  constructor(private orderPaymentService: OrderPaymentService,
              private userService: UserService,
              private addressService: AddressService,
              private orderService: OrderService,
              private activatedRoute: ActivatedRoute,
              private router: Router,
              private toast: ToastService,
              private pageTitle: PageTitleStrategy,
              private auth: AuthService) {
    this.idUserLogin = this.auth.idUser
    this.role = this.auth.role
  }

  ngOnInit(): void {
    if (this.idUserLogin == null || this.idUserLogin == '') return;
    this.activatedRoute.paramMap.subscribe(rs => {
      const idOrderPayment = rs.get('id')
      this.idOrderPayment = idOrderPayment
      this.getDetailOrderPayment(idOrderPayment);
    })
  }

  ngOnDestroy(): void {
    this.destroyed = true;
  }

  /** Đơn đang giao: người mua xác nhận đã nhận hàng, admin xác nhận đã giao (không cần chờ quá hạn) */
  checkDelivery(): boolean {
    return this.orderPayment?.orderPaymentStatus == 'ORDER_CONFIRM';
  }

  canCancel(): boolean {
    return this.orderPayment?.orderPaymentStatus == 'ORDER_SUCCESSFUL'
      || this.orderPayment?.orderPaymentStatus == 'ORDER_CONFIRM';
  }

  /** Đơn đã kết thúc (đã giao, đã hủy, đã trả) thì khách mua lại được */
  canReorder(): boolean {
    return !this.isAdmin
      && ['DELIVERY_SUCCESSFUL', 'ORDER_CANCELLED', 'ORDER_RETURN'].includes(this.orderPayment?.orderPaymentStatus ?? '');
  }

  reorder() {
    if (this.isReordering) return;
    this.isReordering = true;
    this.orderService.reorder(this.idUserLogin, this.orderPayment?.idShoppingCart).subscribe(rs => {
      this.isReordering = false;
      if (rs.addedProducts == 0) {
        this.toast.error("Không thêm được sản phẩm nào: đã ngừng bán, hết hàng hoặc giỏ đã có đủ số còn lại", 6000);
        return;
      }
      const notes = [
        rs.reducedProducts.length ? `Không đủ hàng nên thêm ít hơn: ${rs.reducedProducts.join(', ')}` : '',
        rs.unavailableProducts.length ? `Không thêm được: ${rs.unavailableProducts.join(', ')}` : '',
      ].filter(Boolean);
      this.toast.show(["Đã thêm sản phẩm của đơn vào giỏ hàng", ...notes].join('. '), notes.length ? 6000 : 3000);
      if (this.destroyed) return; // đã sang trang khác trong lúc chờ
      this.router.navigate(['/orderList']).then();
    }, error => {
      this.isReordering = false;
      this.toast.error(getErrorMessage(error, "Không thể mua lại đơn hàng này"))
    })
  }

  get isAdmin(): boolean {
    return this.role == 'ROLE_ADMIN';
  }

  /** Người mua chỉ gửi yêu cầu được 1 lần: đang chờ duyệt hoặc đã bị từ chối thì không gửi thêm */
  canReturn(): boolean {
    return this.orderPayment?.orderPaymentStatus == 'DELIVERY_SUCCESSFUL'
      && (this.isAdmin || (!isReturnRequested(this.orderPayment) && !this.orderPayment.returnRejectedAt));
  }

  canRejectReturn(): boolean {
    return this.isAdmin && isReturnRequested(this.orderPayment);
  }

  get returnLabel(): string {
    if (!this.isAdmin) return 'Yêu cầu trả hàng';
    return isReturnRequested(this.orderPayment) ? 'Đồng ý trả hàng' : 'Trả hàng';
  }

  cancelOrder() {
    if (confirm("Bạn có chắc muốn hủy đơn hàng này?")) this.updateStatusPayment('ORDER_CANCELLED');
  }

  /** Đã giao thì không quay lại hay hủy đơn được nữa nên hỏi trước */
  confirmDelivery() {
    const message = this.isAdmin
      ? "Xác nhận đơn hàng này đã được giao? Sau đó không thể hủy đơn."
      : "Bạn đã nhận được hàng? Sau khi xác nhận sẽ không thể hủy đơn.";
    if (confirm(message)) this.updateStatusPayment('DELIVERY_SUCCESSFUL');
  }

  returnOrder() {
    if (this.isAdmin) {
      if (confirm("Xác nhận đã nhận lại hàng? Tồn kho sẽ được cộng lại.")) this.updateStatusPayment('ORDER_RETURN');
      return;
    }
    this.openReasonForm();
  }

  openReasonForm() {
    this.reasonControl.reset();
    this.showReasonForm = true;
  }

  closeReasonForm() {
    this.showReasonForm = false;
  }

  /** Người mua gửi yêu cầu trả hàng, hoặc admin từ chối yêu cầu đó */
  submitReason() {
    if (this.reasonControl.invalid) return;
    const reason = this.reasonControl.value.trim();
    this.updateOrder(this.isAdmin
      ? this.orderPaymentService.rejectReturn(this.idUserLogin, this.idOrderPayment, reason)
      : this.orderPaymentService.requestReturn(this.idUserLogin, this.idOrderPayment, reason));
  }

  updateStatusPayment(status: any) {
    this.updateOrder(this.orderPaymentService.updateStatusPayment(this.idUserLogin, this.idOrderPayment, status));
  }

  /** Request chỉ được gửi khi subscribe, nên bấm đúp vẫn chỉ gửi 1 lần */
  private updateOrder(request: Observable<OrderPayment>) {
    if (this.idOrderPayment == null || this.isUpdating) return;
    this.isUpdating = true;
    request.subscribe(rs => {
      this.isUpdating = false;
      // API trả về đơn đã cập nhật; người đặt, địa chỉ, sản phẩm giữ nguyên nên không tải lại
      this.orderPayment = rs;
      this.closeReasonForm();
      this.getAllHistoryOfOrderPayment(this.idOrderPayment);
    }, error => {
      this.isUpdating = false;
      this.toast.error(getErrorMessage(error, "Không thể cập nhật trạng thái đơn hàng"))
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
    this.closeReasonForm();
    this.messageLoadError = undefined;
    this.orderPaymentService.getDetailOrderPayment(this.idUserLogin, idOrderPayment).subscribe(rs => {
      this.orderPayment = rs;
      if (!this.destroyed) this.pageTitle.setPageTitle(`Đơn hàng ${rs.idShoppingCart}`);
      this.getAllHistoryOfOrderPayment(idOrderPayment);
      this.userService.getInformation(this.orderPayment.idUser).subscribe(rs => {
        this.userOrder = rs
      }, error => {
        this.toast.error(getErrorMessage(error, "Không thể tải thông tin người đặt"))
      })
      // Địa chỉ đã chọn lúc đặt hàng, không phải địa chỉ mặc định hiện tại
      this.addressService.getDetailAddress(this.idUserLogin, this.orderPayment.idAddress).subscribe(rs => {
        this.deliveryAddress = rs
      }, error => {
        this.toast.error(getErrorMessage(error, "Không thể tải địa chỉ giao hàng"))
      })
      this.getDetailShoppingCartById(this.orderPayment?.idShoppingCart);
    }, error => {
      this.messageLoadError = getErrorMessage(error, "Không thể tải đơn hàng, vui lòng thử lại");
    })
  }

  getAllHistoryOfOrderPayment(idOrderPayment: any) {
    this.orderPaymentService.getAllHistoryOfOrderPayment(this.idUserLogin, idOrderPayment).subscribe(rs => {
      this.orderPaymentHistories = rs;
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể tải lịch sử đơn hàng"))
    })
  }

  getDetailShoppingCartById(idShoppingCart: any) {
    this.orderService.getDetailShoppingCartById(this.idUserLogin, idShoppingCart).subscribe(rs => {
      this.orderProductDetailDTOS = rs.shoppingCartDetailDTOList
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể tải sản phẩm trong đơn"))
    })
  }

  // Quay lại đúng bộ lọc / tab đang xem của trang trước
  readonly backLink = [getPreviousUrl()];
  readonly backQueryParams = getPreviousQueryParams();
}
