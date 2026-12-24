import {Component, OnInit} from '@angular/core';
import {User} from "../../models/user";
import {UserService} from "../../services/user.service";
import {AddressService} from "../../services/address.service";
import {Address} from "../../models/address";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {whitespaceValidator} from "../../category/category-create/category-create.component";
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

  user?: User
  address?: Address[]
  orderPayments?: OrderPayment[]
  idUser: any
  checkProfile = true;
  checkOrder = false;
  changePassword = false;
  checkAddress = false;
  newAddress = false;
  responseDataProvince?: Province[]
  responseProvince?: Province
  responseDataDistrict?: District[]
  responseDistrict?: District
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
    this.getAllProvince();
    this.getAllOrderPayment('');
  }

  getAllOrderPayment(status: string) {
    this.orderPaymentService.getAllOrderPaymentByIdUserAndOrderPaymentStatus
    (this.idUser, status).subscribe(rs => {
      this.orderPayments = rs;
    })
  }

  toChangePassword() {
    this.messageErrorChangePassword = undefined
    if (this.idUser == null || this.idUser == "") return
    let changePasswordObject = {
      oldPassword: this.changePasswordForm.value.oldPassword,
      newPassword: this.changePasswordForm.value.newPassword,
      confirmPassword: this.changePasswordForm.value.newPasswordConfirm,
    }
    this.userService.changePassword(changePasswordObject, this.idUser).subscribe(() => {
      this.successMessage = "Đổi mật khẩu thành công !"
      this.toast.show(this.successMessage);
      this.changeToProfile();
    }, error => {
      this.messageErrorChangePassword = error.error.message
      console.log("Lỗi toChangePassword: ", JSON.stringify(error))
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
      this.changeToProfile();
      this.updateUser = false;
      this.user = rs
    }, error => {
      this.messageErrorUpdateUser = error.error.message
      console.log("Lỗi toUpdateUser: ", JSON.stringify(error))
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
      this.responseProvince = rs;
      this.responseDataDistrict = this.responseProvince.districts;
    })
  }

  getAllWardsByIdDistrict(districtId: string | undefined = this.selectedDistrict) {
    this.responseDataWards = undefined;
    this.selectedWard = undefined;
    const id = districtId;
    if (!id) return;
    this.addressService.getAllWardsByIdDistrict(id).subscribe(rs => {
      this.responseDistrict = rs;
      this.responseDataWards = this.responseDistrict.wards;
    })
  }

  createAddress() {
    this.messageErrorAddress = undefined;
    const provinceId = this.selectedProvince;
    const districtId = this.selectedDistrict;
    const wardsId = this.selectedWard;
    const address = this.specificAddress.trim();
    let province;
    let district;
    let wards;
    if (this.responseDataProvince != null) {
      for (let i = 0; i < this.responseDataProvince?.length; i++) {
        if (this.responseDataProvince[i].code === Number(provinceId)) {
          province = this.responseDataProvince[i].name;
          break;
        }
      }
    }
    if (this.responseDataDistrict != null) {
      for (let i = 0; i < this.responseDataDistrict?.length; i++) {
        if (this.responseDataDistrict[i].code === Number(districtId)) {
          district = this.responseDataDistrict[i].name
          break
        }
      }
    }
    if (this.responseDataWards != null) {
      for (let i = 0; i < this.responseDataWards?.length; i++) {
        if (this.responseDataWards[i].code === Number(wardsId)) {
          wards = this.responseDataWards[i].name
          break
        }
      }
    }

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
      this.messageErrorAddress = error.error.message
    })
  }

  changeToProfile() {
    this.checkProfile = true;
    this.checkOrder = false;
    this.changePassword = false;
    this.checkAddress = false;
  }

  changeToOrder() {
    this.checkProfile = false;
    this.checkOrder = true;
    this.changePassword = false;
    this.checkAddress = false;
  }

  changeToPassword() {
    this.checkProfile = false;
    this.checkOrder = false;
    this.changePassword = true;
    this.checkAddress = false;
  }

  changeToAddress() {
    this.checkProfile = false;
    this.checkOrder = false;
    this.changePassword = false;
    this.checkAddress = true;
  }

  openNewAddress() {
    this.newAddress = true;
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


