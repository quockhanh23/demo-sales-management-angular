import {Component, OnInit} from '@angular/core';
import {formatRegion, getErrorMessage, getOverStockMessage, isOverStock, setPreviousUrl, trackById} from "../../shared/utils";
import {OrderService} from "../../services/order.service";
import {ShoppingCartDetailDTO} from "../../models/ShoppingCartDetailDTO";
import {ShoppingCartDTO} from "../../models/ShoppingCartDTO";
import {Address} from "../../models/address";
import {AddressService} from "../../services/address.service";
import {OrderPaymentService} from "../../services/order-payment.service";
import {FormControl} from "@angular/forms";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";

/** Ghi chú đang gõ, lưu theo mã giỏ: {idCart, note} */
const NOTE_KEY = 'checkoutNote';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {

  readonly trackById = trackById;
  readonly formatRegion = formatRegion;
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
  /** Đơn đã được tạo hoặc có thể đã được tạo: hiện link để khách kiểm tra */
  showOrdersLink = false
  /** Admin không có tab Đơn mua trong trang cá nhân */
  readonly ordersLink = this.auth.isAdmin
    ? {path: '/managementOrder', queryParams: {}} : {path: '/detailUser', queryParams: {tab: 'order'}};
  orderSuccess = false
  noteControl = new FormControl('', {nonNullable: true})
  isSubmitting = false
  private lastRequest = 0;

  constructor(private orderService: OrderService,
              private addressService: AddressService,
              private orderPaymentService: OrderPaymentService,
              private toast: ToastService,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
    setPreviousUrl(window.location.pathname);
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == '') return;
    this.noteControl.valueChanges.subscribe(() => this.saveNote());
    this.getAllOrderByUser();
    this.getAddressInUse();
  }

  /** Giữ ghi chú khi khách rời trang (ví dụ đi thêm địa chỉ) rồi quay lại, trong cùng tab trình duyệt */
  private saveNote() {
    if (this.idOrderProduct == null || this.orderSuccess) return;
    sessionStorage.setItem(NOTE_KEY, JSON.stringify({idCart: this.idOrderProduct, note: this.noteControl.value}));
  }

  /** Chỉ lấy lại ghi chú của đúng giỏ này, không lẫn sang đơn sau hoặc tài khoản khác */
  private restoreNote() {
    if (this.noteControl.value) {
      this.saveNote(); // đã gõ trước khi giỏ tải xong
      return;
    }
    const saved = JSON.parse(sessionStorage.getItem(NOTE_KEY) ?? 'null');
    if (saved?.idCart == this.idOrderProduct) this.noteControl.setValue(saved?.note ?? '', {emitEvent: false});
  }

  get count(): number {
    return this.orderProductDetailDTOS?.length ?? 0;
  }

  /** Đã tải xong và không có sản phẩm nào, ví dụ quay lại trang này sau khi đã đặt hàng */
  get isCartEmpty(): boolean {
    return this.shoppingCartDTO != null && this.count == 0;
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
      this.addressLoadError = getErrorMessage(error, "Không thể tải địa chỉ giao hàng, vui lòng thử lại");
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
        const isFirstLoad = this.idOrderProduct == null;
        this.idOrderProduct = this.orderProductDetailDTOS[0]?.idOrderProduct
        if (isFirstLoad) this.restoreNote();
      }
    }, error => {
      if (request !== this.lastRequest) return;
      this.cartLoadError = getErrorMessage(error, "Không thể tải giỏ hàng, vui lòng thử lại");
    })
  }

  updateStatus() {
    if (this.isSubmitting || this.hasUnavailableProduct || this.hasOverStockProduct || this.count == 0 || this.addressInUse == null || this.idOrderProduct == null) return;
    this.isSubmitting = true;
    this.messageError = undefined;
    this.showOrdersLink = false;
    const noteValue = this.noteControl.value.trim();
    let payment = {
      idUser: this.idUser,
      idShoppingCart: this.idOrderProduct,
      idAddress: this.addressInUse?.id,
      note: noteValue,
      totalOrderAmount: this.shoppingCartDTO?.totalPrice,
      deliveryMethod: 'COD',
    }
    // Server tự kiểm tra giỏ, trừ kho và tạo đơn trong cùng 1 lần gọi
    this.orderPaymentService.createPayment(payment).subscribe(() => {
      this.isSubmitting = false;
      this.orderSuccess = true;
      sessionStorage.removeItem(NOTE_KEY);
    }, error => {
      this.isSubmitting = false;
      // Mất kết nối (status 0): không biết server đã tạo đơn hay chưa. 409: giỏ này đã có đơn từ trước
      this.showOrdersLink = !error?.status || error.status == 409;
      this.messageError = !error?.status
        ? 'Mất kết nối khi đặt hàng, đơn có thể đã được tạo. Vui lòng kiểm tra trước khi đặt lại.'
        : getErrorMessage(error, 'Đặt hàng thất bại, vui lòng thử lại.')
      // Giá / tồn kho / địa chỉ có thể vừa đổi: tải lại để khách thấy thông tin mới nhất
      this.getAllOrderByUser();
      this.getAddressInUse();
    })
  }

  removeFromCart(idOrderProductDetail: any) {
    this.orderService.removeFromCart(this.idUser, idOrderProductDetail).subscribe(() => {
      // Giỏ đã đổi: lỗi của lần đặt trước không còn đúng
      this.messageError = undefined;
      this.showOrdersLink = false;
      this.getAllOrderByUser();
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể xóa sản phẩm khỏi giỏ hàng"))
    })
  }
}
