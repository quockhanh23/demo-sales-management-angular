import {Component, OnInit} from '@angular/core';
import {getErrorMessage, setPreviousUrl, trackById} from "../../shared/utils";
import {AdminService} from "../../services/admin.service";
import {AuthService} from "../../services/auth.service";
import {Dashboard} from "../../models/dashboard";

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {

  readonly trackById = trackById;

  dashboard?: Dashboard
  messageLoadError?: string
  /** Doanh thu cao nhất trong 7 ngày, là chiều cao tối đa của biểu đồ */
  maxRevenue = 0
  /** Việc cần xử lý; bấm vào thì mở danh sách đã lọc sẵn */
  tasks: { label: string, icon: string, count: number, link: string, queryParams: Record<string, string> }[] = []

  constructor(private adminService: AdminService,
              private auth: AuthService) {
    setPreviousUrl('/dashboard');
  }

  ngOnInit(): void {
    this.getDashboard();
  }

  getDashboard() {
    this.adminService.getDashboard(this.auth.idUser).subscribe(rs => {
      this.messageLoadError = undefined;
      this.dashboard = rs;
      this.maxRevenue = Math.max(0, ...rs.dailyRevenues.map(day => day.revenue));
      const orders = '/managementOrder';
      const from = 'dashboard'; // để nút quay lại ở trang đó về đây
      this.tasks = [
        {label: 'Đơn chờ xác nhận', icon: 'pending_actions', count: rs.waitingConfirmOrders, link: orders, queryParams: {status: 'ORDER_SUCCESSFUL', from}},
        {label: 'Chờ duyệt trả hàng', icon: 'assignment_return', count: rs.returnRequestedOrders, link: orders, queryParams: {status: 'RETURN_REQUESTED', from}},
        {label: 'Đơn quá hạn giao', icon: 'schedule', count: rs.overdueOrders, link: orders, queryParams: {status: 'OVERDUE', from}},
        {label: 'Sản phẩm sắp hết', icon: 'inventory_2', count: rs.lowStockProducts, link: '/managementProduct', queryParams: {filter: 'LOW_STOCK', from}},
      ];
    }, error => {
      this.dashboard = undefined;
      this.messageLoadError = getErrorMessage(error, "Không thể tải số liệu tổng quan, vui lòng thử lại");
    })
  }
}
