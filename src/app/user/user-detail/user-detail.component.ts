import {Component, OnInit} from '@angular/core';
import {trackById} from "../../shared/utils";
import {User} from "../../models/user";
import {UserService} from "../../services/user.service";
import {AddressService} from "../../services/address.service";
import {Address} from "../../models/address";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {whitespaceValidator} from "../../shared/validators";
import {environment} from "../../../environments/environment";
import {Province} from "../../models/province";
import {District} from "../../models/district";
import {Ward} from "../../models/Ward";
import {ToastService} from "../../services/toast.service";

@Component({
  selector: 'app-user-detail',
  templateUrl: './user-detail.component.html',
  styleUrls: ['./user-detail.component.css']
})
export class UserDetailComponent implements OnInit {

  readonly trackById = trackById;

  user?: User
  address?: Address[]
  orderPayments?: OrderPayment[]
  idUser: any
  // Tab đang mở: profile | order | password | address
  tab = 'profile';
  newAddress = false;
  responseDataProvince?: Province[]
  responseDataDistrict?: District[]
  responseDataWards?: Ward[]
  selectedProvince?: string
  selectedDistrict?: string
  selectedWard?: string
  specificAddress = ''
  messageErrorChangePassword?: string
  messageErrorUpdateUser?: string
  messageErrorAddress?: string
  role?: any
  updateUser = false;
  successMessage = ""

  changePasswordForm: FormGroup = this.formBuilder.group({
    oldPassword: new FormControl('', [Validators.required, whitespaceValidator()]),
    newPassword: new FormControl('', [Validators.required, whitespaceValidator()]),
    newPasswordConfirm: new FormControl('', [Validators.required, whitespaceValidator()]),
  });

  userUpdateForm: FormGroup = this.formBuilder.group({
    fullName: new FormControl('',),
    phone: new FormControl('',),
  });

  constructor(private userService: UserService,
              private addressService: AddressService,
              private orderPaymentService: OrderPaymentService,
              private formBuilder: FormBuilder,
              private toast: ToastService) {
    environment.previousUrl = window.location.pathname;
    this.idUser = localStorage.getItem("id")
    this.role = localStorage.getItem("role")
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    this.getInformation(this.idUser)
    this.getAllAddressByUser(this.idUser)
    // Danh sách tỉnh và đơn hàng chỉ tải khi mở form địa chỉ / tab đơn hàng
  }

  getAllOrderPayment(status: string) {
    this.orderPaymentService.getAllOrderPaymentByIdUserAndOrderPaymentStatus
    (this.idUser, status).subscribe(rs => {
      this.orderPayments = rs;
    })
  }

  toChangePassword() {
    this.messageErrorChangePassword = undefined
    if (this.changePasswordForm.value.newPassword !== this.changePasswordForm.value.newPasswordConfirm) {
      this.messageErrorChangePassword = "Mật khẩu xác nhận không khớp"
      return
    }
    if (this.idUser == null || this.idUser == "") return
    let changePasswordObject = {
      oldPassword: this.changePasswordForm.value.oldPassword,
      newPassword: this.changePasswordForm.value.newPassword,
      confirmPassword: this.changePasswordForm.value.newPasswordConfirm,
    }
    this.userService.changePassword(changePasswordObject, this.idUser).subscribe(() => {
      this.successMessage = "Đổi mật khẩu thành công !"
      this.toast.show(this.successMessage);
      this.changeTab('profile');
    }, error => {
      this.messageErrorChangePassword = error?.error?.message ?? "Có lỗi xảy ra, vui lòng thử lại"
    })
  }

  toUpdateUser() {
    this.messageErrorUpdateUser = undefined
    if (this.userUpdateForm.value.fullName == '' && this.userUpdateForm.value.phone == '') return;
    if (this.idUser == null || this.idUser == "") return
    let updateUser = {
      fullName: this.userUpdateForm.value.fullName,
      phone: this.userUpdateForm.value.phone,
    }
    this.userService.updateInformation(updateUser, this.idUser).subscribe(rs => {
      this.successMessage = "Cập nhật thông tin thành công !"
      this.toast.show(this.successMessage);
      this.changeTab('profile');
      this.updateUser = false;
      this.user = rs
    }, error => {
      this.messageErrorUpdateUser = error?.error?.message ?? "Có lỗi xảy ra, vui lòng thử lại"
    })
  }

  selectAddress(idAddress: any) {
    this.addressService.selectAddress(this.idUser, idAddress).subscribe(() => {
      this.getAllAddressByUser(this.idUser)
    })
  }

  deleteAddress(idAddress: any) {
    if (this.idUser == null || this.idUser == "") return
    this.addressService.deleteAddress(this.idUser, idAddress).subscribe(() => {
      this.getAllAddressByUser(this.idUser)
    })
  }

  getInformation(idUser: any) {
    this.userService.getInformation(idUser).subscribe(rs => {
      this.user = rs
    })
  }

  getAllAddressByUser(idUser: any) {
    this.addressService.getAllAddressByUser(idUser).subscribe(rs => {
      this.address = rs
    })
  }

  getAllProvince() {
    this.addressService.getAllProvince().subscribe(rs => {
      this.responseDataProvince = rs;
    })
  }

  getAllDistrictByIdProvince(provinceId: string | undefined = this.selectedProvince) {
    this.responseDataWards = undefined;
    this.responseDataDistrict = undefined;
    this.selectedDistrict = undefined;
    this.selectedWard = undefined;
    const id = provinceId;
    if (!id) return;
    this.addressService.getAllDistrictByIdProvince(id).subscribe(rs => {
      this.responseDataDistrict = rs.districts;
    })
  }

  getAllWardsByIdDistrict(districtId: string | undefined = this.selectedDistrict) {
    this.responseDataWards = undefined;
    this.selectedWard = undefined;
    const id = districtId;
    if (!id) return;
    this.addressService.getAllWardsByIdDistrict(id).subscribe(rs => {
      this.responseDataWards = rs.wards;
    })
  }

  createAddress() {
    this.messageErrorAddress = undefined;
    const provinceId = this.selectedProvince;
    const districtId = this.selectedDistrict;
    const wardsId = this.selectedWard;
    const address = this.specificAddress.trim();
    const province = this.responseDataProvince?.find(p => p.code === Number(provinceId))?.name;
    const district = this.responseDataDistrict?.find(d => d.code === Number(districtId))?.name;
    const wards = this.responseDataWards?.find(w => w.code === Number(wardsId))?.name;

    if (!province || !district || !wards || !address) {
      this.messageErrorAddress = "Vui lòng chọn đầy đủ Tỉnh/Thành phố, Quận/Huyện, Phường/Xã và nhập địa chỉ cụ thể";
      return;
    }

    let addressRequest: Address = {
      id: '',
      address: address,
      province: province,
      district: district,
      ward: wards,
      idUser: this.idUser
    };

    this.addressService.createAddress(this.idUser, addressRequest).subscribe(() => {
      this.getAllAddressByUser(this.idUser)
    }, error => {
      this.messageErrorAddress = error?.error?.message ?? "Có lỗi xảy ra, vui lòng thử lại"
    })
  }

  changeTab(tab: string) {
    this.tab = tab;
    // Lần đầu mở tab đơn hàng mới tải danh sách đơn
    if (tab == 'order' && this.orderPayments == null) this.getAllOrderPayment('');
  }

  openNewAddress() {
    this.newAddress = true;
    // Lần đầu mở form thêm địa chỉ mới tải danh sách tỉnh (API bên ngoài)
    if (this.responseDataProvince == null) this.getAllProvince();
  }

  closeNewAddress() {
    this.newAddress = false;
  }

  openUpdateUser() {
    this.updateUser = true;
  }

  closeUpdateUser() {
    this.updateUser = false;
  }
}


