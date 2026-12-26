import {Component, OnInit} from '@angular/core';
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
  readonly statusFilters = [
    {value: '', label: 'Tất cả'},
    {value: 'ORDER_SUCCESSFUL', label: 'Chờ xác nhận'},
    {value: 'ORDER_CONFIRM', label: 'Đang giao hàng'},
    {value: 'DELIVERY_SUCCESSFUL', label: 'Đã giao hàng'},
    {value: 'ORDER_CANCELLED', label: 'Đã hủy'},
    {value: 'ORDER_RETURN', label: 'Đã trả hàng'},
  ]
  constructor(private orderPaymentService: OrderPaymentService,) {
    this.idUser = localStorage.getItem("id")
    environment.previousUrl = window.location.pathname;
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    this.getAllOrderPayment('');
  }

  getAllOrderPayment(status: string) {
    this.selectedStatus = status;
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
