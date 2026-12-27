import {Component, Input, OnChanges} from '@angular/core';
import {OrderPayment} from "../../models/order-payment";
import {isOverdue, isReturnRequested} from "../../shared/utils";

interface Badge {
  label: string;
  color: 'info' | 'warning' | 'success' | 'danger';
}

const STATUS_BADGES: Record<string, Badge> = {
  ORDER_SUCCESSFUL: {label: 'Đặt hàng thành công', color: 'info'},
  ORDER_CONFIRM: {label: 'Đang giao hàng', color: 'warning'},
  DELIVERY_SUCCESSFUL: {label: 'Đã giao hàng', color: 'success'},
  ORDER_CANCELLED: {label: 'Đã hủy', color: 'danger'},
  ORDER_RETURN: {label: 'Đã trả hàng', color: 'danger'},
  // Việc chỉ có trong lịch sử đơn, không phải trạng thái đơn
  RETURN_REQUESTED: {label: 'Yêu cầu trả hàng', color: 'warning'},
  RETURN_REJECTED: {label: 'Từ chối trả hàng', color: 'danger'},
};

/**
 * Nhãn trạng thái đơn hàng dùng chung.
 * Truyền [order] để hiện cả nhãn quá hạn / chờ duyệt trả hàng; truyền [status] cho một dòng lịch sử.
 */
@Component({
  selector: 'app-order-status',
  template: `<span *ngFor="let badge of badges" class="app-badge app-badge-{{badge.color}}">{{badge.label}}</span>`,
  // Để các nhãn xếp theo khung bên ngoài như khi viết trực tiếp
  styles: [':host { display: contents; }'],
})
export class OrderStatusComponent implements OnChanges {
  @Input() order?: OrderPayment;
  @Input() status?: string | null;

  badges: Badge[] = [];

  ngOnChanges() {
    const badge = STATUS_BADGES[this.order?.orderPaymentStatus ?? this.status ?? ''];
    this.badges = badge ? [badge] : [];
    if (isOverdue(this.order)) this.badges.push({label: 'Quá hạn giao', color: 'danger'});
    if (isReturnRequested(this.order)) this.badges.push({label: 'Chờ duyệt trả hàng', color: 'warning'});
  }
}
