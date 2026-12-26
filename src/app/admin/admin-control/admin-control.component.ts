import {Component, OnInit} from '@angular/core';
import {trackById} from "../../shared/utils";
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
  constructor(private adminService: AdminService,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    this.getAllUser();
  }

  getAllUser() {
    this.adminService.getAllUser(this.idUser).subscribe(result => {
      this.messageLoadError = undefined;
      this.userDTOS = result
    }, error => {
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
