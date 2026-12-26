import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {trackById} from "../../shared/utils";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {environment} from "../../../environments/environment";

@Component({
  selector: 'app-admin-control-order',
  templateUrl: './admin-control-order.component.html',
  styleUrls: ['./admin-control-order.component.css']
})
export class AdminControlOrderComponent implements OnInit {

  readonly trackById = trackById;

  orderPayments?: OrderPayment[]
  idUser: any
  selectedStatus = ''
  messageLoadError?: string
  private loadStarted = false
  readonly statusFilters = [
    {value: '', label: 'Tất cả'},
    {value: 'ORDER_SUCCESSFUL', label: 'Chờ xác nhận'},
    {value: 'ORDER_CONFIRM', label: 'Đang giao hàng'},
    {value: 'DELIVERY_SUCCESSFUL', label: 'Đã giao hàng'},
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
    // Bộ lọc nằm trên URL: xem chi tiết đơn rồi quay lại vẫn giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      const value = params.get('status') ?? '';
      const status = this.statusFilters.some(f => f.value == value) ? value : '';
      if (this.loadStarted && status == this.selectedStatus) return;
      this.loadOrders(status);
    });
  }

  getAllOrderPayment(status: string) {
    this.loadOrders(status);
    this.router.navigate([], {
      relativeTo: this.activatedRoute, queryParams: {status: status || null}, replaceUrl: true,
    }).then();
  }

  private loadOrders(status: string) {
    this.loadStarted = true;
    this.selectedStatus = status;
    environment.previousUrl = this.router
      .createUrlTree(['/managementOrder'], {queryParams: {status: status || null}}).toString();
    this.orderPaymentService.getAllOrderPaymentByOrderPaymentStatus
    (this.idUser, status).subscribe(result => {
      if (status !== this.selectedStatus) return; // đã chuyển bộ lọc khác trong lúc chờ
      this.messageLoadError = undefined;
      this.orderPayments = result;
    }, error => {
      if (status !== this.selectedStatus) return;
      this.orderPayments = undefined;
      this.messageLoadError = error?.error?.message ?? "Không thể tải danh sách đơn hàng, vui lòng thử lại";
    })
  }
}
