import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {getLastPageIfOutOfRange, isOverdue, isReturnRequested, parsePage, trackById} from "../../shared/utils";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {environment} from "../../../environments/environment";

/** Bộ lọc riêng, không phải trạng thái đơn: đơn đã giao đang chờ duyệt trả hàng */
const RETURN_REQUESTED = 'RETURN_REQUESTED';

@Component({
  selector: 'app-admin-control-order',
  templateUrl: './admin-control-order.component.html',
  styleUrls: ['./admin-control-order.component.css']
})
export class AdminControlOrderComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;
  readonly isOverdue = isOverdue;
  readonly isReturnRequested = isReturnRequested;

  orderPayments?: OrderPayment[]
  idUser: any
  selectedStatus = ''
  messageLoadError?: string
  currentPage = 0
  totalPages = 0
  totalOrders = 0
  private loadStarted = false
  private lastRequest = 0
  readonly statusFilters = [
    {value: '', label: 'Tất cả'},
    {value: 'ORDER_SUCCESSFUL', label: 'Chờ xác nhận'},
    {value: 'ORDER_CONFIRM', label: 'Đang giao hàng'},
    {value: 'DELIVERY_SUCCESSFUL', label: 'Đã giao hàng'},
    {value: RETURN_REQUESTED, label: 'Chờ duyệt trả hàng'},
    {value: 'ORDER_CANCELLED', label: 'Đã hủy'},
    {value: 'ORDER_RETURN', label: 'Đã trả hàng'},
  ]
  constructor(private orderPaymentService: OrderPaymentService,
              private router: Router,
              private activatedRoute: ActivatedRoute) {
    this.idUser = localStorage.getItem("id")
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    // Bộ lọc và số trang nằm trên URL: xem chi tiết đơn rồi quay lại vẫn giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      const value = params.get('status') ?? '';
      const status = this.statusFilters.some(f => f.value == value) ? value : '';
      const page = parsePage(params.get('page'));
      if (this.loadStarted && status == this.selectedStatus && page == this.currentPage) return;
      this.loadOrders(status, page);
    });
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại danh sách
    this.lastRequest++;
  }

  getAllOrderPayment(status: string, page = 0) {
    this.loadOrders(status, page);
    this.router.navigate([], {
      relativeTo: this.activatedRoute, queryParams: this.urlParams, replaceUrl: true,
    }).then();
  }

  /** Giá trị mặc định để null cho URL gọn; số trang trên URL tính từ 1 */
  private get urlParams() {
    return {
      status: this.selectedStatus || null,
      page: this.currentPage > 0 ? this.currentPage + 1 : null,
    };
  }

  private loadOrders(status: string, page: number) {
    const request = ++this.lastRequest;
    this.loadStarted = true;
    this.selectedStatus = status;
    this.currentPage = page;
    environment.previousUrl = this.router
      .createUrlTree(['/managementOrder'], {queryParams: this.urlParams}).toString();
    const orders = status == RETURN_REQUESTED
      ? this.orderPaymentService.getAllReturnRequested(this.idUser, page)
      : this.orderPaymentService.getAllOrderPaymentByOrderPaymentStatus(this.idUser, status, page);
    orders.subscribe(result => {
      if (request !== this.lastRequest) return; // đã chuyển bộ lọc / trang khác trong lúc chờ
      const lastPage = getLastPageIfOutOfRange(page, result.page.totalPages);
      if (lastPage !== undefined) {
        this.getAllOrderPayment(status, lastPage);
        return;
      }
      this.messageLoadError = undefined;
      this.orderPayments = result.content;
      this.totalPages = result.page.totalPages;
      this.totalOrders = result.page.totalElements;
    }, error => {
      if (request !== this.lastRequest) return;
      this.orderPayments = undefined;
      this.messageLoadError = error?.error?.message ?? "Không thể tải danh sách đơn hàng, vui lòng thử lại";
    })
  }
}
