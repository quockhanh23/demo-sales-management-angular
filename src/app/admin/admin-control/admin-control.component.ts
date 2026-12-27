import {Component, OnInit} from '@angular/core';
import {getLastPageIfOutOfRange, PAGE_SIZE, trackById} from "../../shared/utils";
import {AdminService} from "../../services/admin.service";
import {ToastService} from "../../services/toast.service";
import {UserDTO} from "../../models/user-dto";

@Component({
  selector: 'app-admin-control',
  templateUrl: './admin-control.component.html',
  styleUrls: ['./admin-control.component.css']
})
export class AdminControlComponent implements OnInit {

  readonly trackById = trackById;

  userDTOS?: UserDTO[]
  idUser: any
  messageLoadError?: string
  readonly pageSize = PAGE_SIZE;
  currentPage = 0;
  totalPages = 0;
  totalUsers = 0;
  private lastRequest = 0;
  constructor(private adminService: AdminService,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    this.getAllUser();
  }

  getAllUser(page = this.currentPage) {
    const request = ++this.lastRequest;
    this.currentPage = page;
    this.adminService.getAllUser(this.idUser, page).subscribe(result => {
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
      this.messageLoadError = error?.error?.message ?? "Không thể tải danh sách người dùng, vui lòng thử lại";
    })
  }

  /** type: 'BANED' để khóa, 'ACTIVE' để mở khóa */
  changeUserStatus(user: UserDTO, type: 'ACTIVE' | 'BANED') {
    this.adminService.userAction(this.idUser, user.id, type).subscribe(() => {
      this.toast.show(type == 'BANED' ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản")
      this.getAllUser();
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể cập nhật trạng thái tài khoản")
    })
  }
}
