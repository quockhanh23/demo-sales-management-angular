import {Component, OnDestroy, OnInit} from '@angular/core';
import {FormBuilder} from "@angular/forms";
import {ActivatedRoute, Router} from "@angular/router";
import {getErrorMessage, getLastPageIfOutOfRange, PAGE_SIZE, parsePage, setUserListUrl, trackById} from "../../shared/utils";
import {AdminService} from "../../services/admin.service";
import {ToastService} from "../../services/toast.service";
import {UserDTO} from "../../models/user-dto";
import {AuthService} from "../../services/auth.service";

@Component({
  selector: 'app-admin-control',
  templateUrl: './admin-control.component.html',
  styleUrls: ['./admin-control.component.css']
})
export class AdminControlComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;

  userDTOS?: UserDTO[]
  idUser: any
  messageLoadError?: string
  /** Bộ lọc đang áp dụng; chữ mới gõ mà chưa bấm Tìm thì chưa tính */
  filter = {keyword: '', status: ''}
  readonly searchForm = this.formBuilder.nonNullable.group({keyword: '', status: ''});
  readonly pageSize = PAGE_SIZE;
  currentPage = 0;
  totalPages = 0;
  totalUsers = 0;
  private loadStarted = false;
  private lastRequest = 0;
  private destroyed = false;

  constructor(private adminService: AdminService,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private formBuilder: FormBuilder,
              private toast: ToastService,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    // Từ khóa, bộ lọc và số trang nằm trên URL: xem đơn của khách rồi quay lại vẫn giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      const status = params.get('status') ?? '';
      const filter = {
        keyword: params.get('keyword') ?? '',
        status: status == 'ACTIVE' || status == 'BANED' ? status : '',
      };
      const page = parsePage(params.get('page'));
      const isSame = JSON.stringify(filter) == JSON.stringify(this.filter) && page == this.currentPage;
      if (this.loadStarted && isSame) return;
      this.filter = filter;
      this.loadUsers(page);
    });
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại danh sách
    this.lastRequest++;
    this.destroyed = true;
  }

  search() {
    const {keyword, status} = this.searchForm.getRawValue();
    this.filter = {keyword: keyword.trim(), status};
    this.getAllUser(0);
  }

  getAllUser(page = this.currentPage) {
    this.loadUsers(page);
    this.router.navigate([], {
      relativeTo: this.activatedRoute, queryParams: this.urlParams, replaceUrl: true,
    }).then();
  }

  private get urlParams() {
    return {
      keyword: this.filter.keyword || null,
      status: this.filter.status || null,
      page: this.currentPage > 0 ? this.currentPage + 1 : null,
    };
  }

  private loadUsers(page: number) {
    const request = ++this.lastRequest;
    this.loadStarted = true;
    this.currentPage = page;
    this.searchForm.setValue(this.filter);
    setUserListUrl(this.router.createUrlTree(['/managementUser'], {queryParams: this.urlParams}).toString());
    this.adminService.getAllUser(this.idUser, page, this.filter.keyword, this.filter.status).subscribe(result => {
      if (request !== this.lastRequest) return; // đã chuyển trang khác trong lúc chờ
      const lastPage = getLastPageIfOutOfRange(page, result.page.totalPages);
      if (lastPage !== undefined) {
        this.getAllUser(lastPage);
        return;
      }
      this.messageLoadError = undefined;
      this.userDTOS = result.content;
      this.totalPages = result.page.totalPages;
      this.totalUsers = result.page.totalElements;
    }, error => {
      if (request !== this.lastRequest) return;
      this.userDTOS = undefined;
      this.messageLoadError = getErrorMessage(error, "Không thể tải danh sách người dùng, vui lòng thử lại");
    })
  }

  /** type: 'BANED' để khóa, 'ACTIVE' để mở khóa */
  changeUserStatus(user: UserDTO, type: 'ACTIVE' | 'BANED') {
    if (type == 'BANED' && !confirm(`Khóa tài khoản "${user.username}"? Người này sẽ không đăng nhập và mua hàng được.`)) return;
    this.adminService.userAction(this.idUser, user.id, type).subscribe(() => {
      this.toast.show(type == 'BANED' ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản")
      // Đã sang trang khác trong lúc chờ: tải lại sẽ ghi đè bộ lọc trên URL của trang đó
      if (!this.destroyed) this.getAllUser();
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể cập nhật trạng thái tài khoản"))
    })
  }
}
