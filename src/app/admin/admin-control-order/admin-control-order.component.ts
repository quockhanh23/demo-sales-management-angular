import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder} from "@angular/forms";
import {ActivatedRoute, ParamMap, Params, Router} from "@angular/router";
import {
  getErrorMessage, getLastPageIfOutOfRange, getUserListQueryParams, parsePage, setPreviousUrl, trackById
} from "../../shared/utils";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {UserService} from "../../services/user.service";
import {User} from "../../models/user";
import {AuthService} from "../../services/auth.service";

/** Bộ lọc riêng, không phải trạng thái đơn: đơn đã giao đang chờ duyệt trả hàng */
const RETURN_REQUESTED = 'RETURN_REQUESTED';
/** Bộ lọc riêng: đơn chưa giao xong mà đã qua ngày giao dự kiến */
const OVERDUE = 'OVERDUE';

/** Bộ lọc đang áp dụng, tên trường cũng là tên tham số trên URL */
interface OrderFilter {
  status: string;
  keyword: string;
  fromDate: string;
  toDate: string;
  idCustomer: string;
}

const NO_FILTER: OrderFilter = {status: '', keyword: '', fromDate: '', toDate: '', idCustomer: ''};

@Component({
  selector: 'app-admin-control-order',
  templateUrl: './admin-control-order.component.html',
  styleUrls: ['./admin-control-order.component.css']
})
export class AdminControlOrderComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;

  orderPayments?: OrderPayment[]
  idUser: any
  filter: OrderFilter = {...NO_FILTER}
  /** Khách đang được lọc đơn (mở từ trang người dùng) */
  customer?: User
  /** Nút quay lại trang người dùng: về đúng trang và bộ lọc đang xem */
  readonly userListQueryParams = getUserListQueryParams();
  readonly searchForm = this.formBuilder.nonNullable.group({keyword: '', fromDate: '', toDate: ''});
  messageLoadError?: string
  /** Mở từ trang Tổng quan (?from=dashboard) thì nút quay lại về đó, còn lại về trang chủ */
  fromDashboard = false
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
    {value: OVERDUE, label: 'Quá hạn giao'},
    {value: RETURN_REQUESTED, label: 'Chờ duyệt trả hàng'},
    {value: 'ORDER_CANCELLED', label: 'Đã hủy'},
    {value: 'ORDER_RETURN', label: 'Đã trả hàng'},
  ]

  constructor(private orderPaymentService: OrderPaymentService,
              private userService: UserService,
              private formBuilder: FormBuilder,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    // Bộ lọc và số trang nằm trên URL: xem chi tiết đơn rồi quay lại vẫn giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      const filter = this.readFilter(params);
      const page = parsePage(params.get('page'));
      const fromDashboard = params.get('from') == 'dashboard';
      const isSame = JSON.stringify(filter) == JSON.stringify(this.filter) && page == this.currentPage
        && fromDashboard == this.fromDashboard;
      if (this.loadStarted && isSame) return;
      this.fromDashboard = fromDashboard;
      this.loadOrders(filter, page);
    });
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại danh sách
    this.lastRequest++;
  }

  getAllOrderPayment(status: string, page = 0) {
    this.showOrders({...this.filter, status}, page);
  }

  search() {
    const {keyword, fromDate, toDate} = this.searchForm.getRawValue();
    this.showOrders({...this.filter, keyword: keyword.trim(), fromDate, toDate}, 0);
  }

  /** Bỏ từ khóa, ngày và khách đang lọc; giữ tab trạng thái */
  clearSearch() {
    this.showOrders({...NO_FILTER, status: this.filter.status}, 0);
  }

  get customerLabel(): string {
    if (!this.customer) return 'một khách hàng';
    const {fullName, username} = this.customer;
    return fullName ? `${fullName} (${username})` : username;
  }

  get isSearching(): boolean {
    return Object.entries(this.filter).some(([key, value]) => key != 'status' && value != '');
  }

  private showOrders(filter: OrderFilter, page: number) {
    this.loadOrders(filter, page);
    this.router.navigate([], {
      relativeTo: this.activatedRoute, queryParams: this.urlParams, replaceUrl: true,
    }).then();
  }

  /** Giá trị mặc định để null cho URL gọn; số trang trên URL tính từ 1 */
  private get urlParams(): Params {
    const params: Params = {};
    Object.entries(this.filter).forEach(([key, value]) => params[key] = value || null);
    params['page'] = this.currentPage > 0 ? this.currentPage + 1 : null;
    params['from'] = this.fromDashboard ? 'dashboard' : null;
    return params;
  }

  /** Bỏ qua giá trị sai gõ tay trên URL */
  private readFilter(params: ParamMap): OrderFilter {
    const read = (key: string, isValid: (value: string) => boolean) => {
      const value = params.get(key) ?? '';
      return isValid(value) ? value : '';
    };
    const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));
    return {
      status: read('status', value => this.statusFilters.some(f => f.value == value)),
      keyword: read('keyword', () => true),
      fromDate: read('fromDate', isDate),
      toDate: read('toDate', isDate),
      idCustomer: read('idCustomer', value => /^\d{1,18}$/.test(value)),
    };
  }

  private toApiParams({status, ...others}: OrderFilter): Record<string, string> {
    if (status == RETURN_REQUESTED) return {...others, returnRequested: 'true'};
    if (status == OVERDUE) return {...others, overdue: 'true'};
    return {...others, orderPaymentStatus: status};
  }

  private loadCustomer(idCustomer: string) {
    if (this.customer?.id == idCustomer) return;
    this.customer = undefined;
    if (!idCustomer) return;
    this.userService.getInformation(idCustomer).subscribe(user => {
      if (this.filter.idCustomer == idCustomer) this.customer = {...user, id: idCustomer};
    }, () => {
      // Không lấy được tên thì tiêu đề chỉ ghi "một khách hàng", danh sách đơn vẫn dùng được
    });
  }

  private loadOrders(filter: OrderFilter, page: number) {
    const request = ++this.lastRequest;
    this.loadStarted = true;
    this.filter = filter;
    this.currentPage = page;
    this.searchForm.setValue({keyword: filter.keyword, fromDate: filter.fromDate, toDate: filter.toDate});
    this.loadCustomer(filter.idCustomer);
    setPreviousUrl(this.router.createUrlTree(['/managementOrder'], {queryParams: this.urlParams}).toString());
    this.orderPaymentService.searchForAdmin(this.idUser, this.toApiParams(filter), page).subscribe(result => {
      if (request !== this.lastRequest) return; // đã chuyển bộ lọc / trang khác trong lúc chờ
      const lastPage = getLastPageIfOutOfRange(page, result.page.totalPages);
      if (lastPage !== undefined) {
        this.showOrders(filter, lastPage);
        return;
      }
      this.messageLoadError = undefined;
      this.orderPayments = result.content;
      this.totalPages = result.page.totalPages;
      this.totalOrders = result.page.totalElements;
    }, error => {
      if (request !== this.lastRequest) return;
      this.orderPayments = undefined;
      this.messageLoadError = getErrorMessage(error, "Không thể tải danh sách đơn hàng, vui lòng thử lại");
    })
  }
}
