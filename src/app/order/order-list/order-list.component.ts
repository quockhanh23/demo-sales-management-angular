import {Component, OnInit} from '@angular/core';
import {getErrorMessage, getOverStockMessage, isOverStock, setPreviousUrl, trackById} from "../../shared/utils";
import {OrderService} from "../../services/order.service";
import {ShoppingCartDetailDTO} from "../../models/ShoppingCartDetailDTO";
import {ErrorObject} from "../../models/error-object";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";

@Component({
  selector: 'app-order-list',
  templateUrl: './order-list.component.html',
  styleUrls: ['./order-list.component.css']
})
export class OrderListComponent implements OnInit {

  readonly trackById = trackById;
  readonly isOverStock = isOverStock;
  readonly getOverStockMessage = getOverStockMessage;

  idUser: any
  orderProductDetailDTOS?: ShoppingCartDetailDTO[]
  idOrderProduct: any
  isLoading: boolean = true;
  messageLoadError?: string
  errorObject?: ErrorObject
  private lastRequest = 0;

  constructor(private orderService: OrderService,
              private toast: ToastService,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
    setPreviousUrl(window.location.pathname);
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == '') return;
    this.getAllOrderByUser();
  }

  /** Số sản phẩm trong giỏ = số dòng của giỏ, không cần gọi thêm API count-order */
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

  removeFromCart(idOrderProductDetail: any) {
    this.orderService.removeFromCart(this.idUser, idOrderProductDetail).subscribe(() => {
      this.getAllOrderByUser()
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể xóa sản phẩm khỏi giỏ hàng"))
      this.reloadAfterError(error);
    })
  }

  getAllOrderByUser() {
    // Bấm +/- nhanh: chỉ dùng kết quả của lần tải mới nhất, bỏ kết quả cũ về muộn
    const request = ++this.lastRequest;
    this.orderService.getDetailOrder(this.idUser).subscribe(rs => {
      if (request !== this.lastRequest) return;
      this.orderProductDetailDTOS = rs?.shoppingCartDetailDTOList ?? []
      if (this.orderProductDetailDTOS.length > 0) {
        this.idOrderProduct = this.orderProductDetailDTOS[0].idOrderProduct
      }
      this.messageLoadError = undefined;
      this.isLoading = false;
    }, error => {
      if (request !== this.lastRequest) return;
      this.isLoading = false;
      const message = getErrorMessage(error, "Không thể tải giỏ hàng, vui lòng thử lại");
      // Đã có danh sách thì giữ lại và báo ngắn; chưa có thì hiện lỗi thay cho "giỏ hàng trống"
      if (this.count > 0) this.toast.error(message);
      else this.messageLoadError = message;
    })
  }

  /** Server từ chối: giỏ, tồn kho hoặc giá có thể đã đổi ở nơi khác nên tải lại (mất mạng thì giữ nguyên) */
  private reloadAfterError(error: any) {
    if (error?.status) this.getAllOrderByUser();
  }

  increaseProduct(idProduct: any) {
    this.orderService.increaseProduct(this.idUser, idProduct).subscribe(() => {
      this.errorObject = undefined
      this.getAllOrderByUser()
    }, er => {
      this.errorObject = {
        idProduct: idProduct,
        messageError: getErrorMessage(er, "Không thể tăng số lượng"),
      };
      this.reloadAfterError(er);
    })
  }

  decreaseProduct(idProduct: any) {
    this.orderService.decreaseProduct(this.idUser, idProduct).subscribe(() => {
      this.getAllOrderByUser()
      this.errorObject = undefined
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể giảm số lượng"))
      this.reloadAfterError(error);
    })
  }
}
