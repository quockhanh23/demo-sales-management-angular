import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {getLastPageIfOutOfRange, isOverdue, isReturnRequested, parsePage, toDateInput, trackById} from "../../shared/utils";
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
export class UserDetailComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;
  readonly isOverdue = isOverdue;
  readonly isReturnRequested = isReturnRequested;

  user?: User
  address?: Address[]
  orderPayments?: OrderPayment[]
  selectedOrderStatus = ''
  orderPage = 0
  orderTotalPages = 0
  private lastOrderRequest = 0
  readonly orderFilters = [
    {value: '', label: 'Tất cả'},
    {value: 'ORDER_SUCCESSFUL', label: 'Chờ xác nhận'},
    {value: 'ORDER_CONFIRM', label: 'Đang giao hàng'},
    {value: 'DELIVERY_SUCCESSFUL', label: 'Hoàn thành'},
    {value: 'ORDER_CANCELLED', label: 'Đã hủy'},
    {value: 'ORDER_RETURN', label: 'Đã trả hàng'},
  ]
  messageOrdersError?: string
  messageUserError?: string
  messageAddressesError?: string
  idUser: any
  // Tab đang mở: profile | order | password | address
  tab = 'profile';
  newAddress = false;
  isCreatingAddress = false;
  isChangingPassword = false;
  isDeletingAddress = false;
  responseDataProvince?: Province[]
  responseDataDistrict?: District[]
  responseDataWards?: Ward[]
  // '' = chưa chọn, khớp với dòng "Chọn ..." của ô select
  selectedProvince = ''
  selectedDistrict = ''
  selectedWard = ''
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
    dateOfBirth: new FormControl('',),
  });

  constructor(private userService: UserService,
              private addressService: AddressService,
              private orderPaymentService: OrderPaymentService,
              private formBuilder: FormBuilder,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private toast: ToastService) {
    this.idUser = localStorage.getItem("id")
    this.role = localStorage.getItem("role")
  }

  ngOnInit(): void {
    if (this.idUser == null || this.idUser == "") return
    this.getInformation(this.idUser)
    this.getAllAddressByUser(this.idUser)
    // Danh sách tỉnh và đơn hàng chỉ tải khi mở form địa chỉ / tab đơn hàng
    // Tab và bộ lọc đơn nằm trên URL: xem chi tiết đơn rồi quay lại vẫn giữ nguyên
    this.activatedRoute.queryParamMap.subscribe(params => {
      const tabs = this.role == 'ROLE_ADMIN' ? ['password', 'address'] : ['order', 'password', 'address'];
      const tab = tabs.find(t => t == params.get('tab')) ?? 'profile';
      const status = this.orderFilters.find(f => f.value == params.get('status'))?.value ?? '';
      const page = parsePage(params.get('page'));
      if (tab != this.tab || (tab == 'order' && (status != this.selectedOrderStatus || page != this.orderPage))) {
        this.tab = tab;
        if (tab == 'order') this.loadOrders(status, page);
      }
      this.rememberUrl();
    });
  }

  ngOnDestroy(): void {
    // Đã rời trang: bỏ kết quả về muộn, để không chuyển hướng người dùng quay lại trang này
    this.lastOrderRequest++;
  }

  private get urlParams() {
    return {
      tab: this.tab == 'profile' ? null : this.tab,
      status: this.tab == 'order' ? this.selectedOrderStatus || null : null,
      page: this.tab == 'order' && this.orderPage > 0 ? this.orderPage + 1 : null,
    };
  }

  private rememberUrl() {
    environment.previousUrl = this.router.createUrlTree(['/detailUser'], {queryParams: this.urlParams}).toString();
  }

  private syncUrl() {
    this.rememberUrl();
    this.router.navigate([], {
      relativeTo: this.activatedRoute, queryParams: this.urlParams, replaceUrl: true,
    }).then();
  }

  getAllOrderPayment(status: string, page = 0) {
    this.loadOrders(status, page);
    this.syncUrl();
  }

  private loadOrders(status: string, page: number) {
    const request = ++this.lastOrderRequest;
    this.selectedOrderStatus = status;
    this.orderPage = page;
    this.orderPaymentService.getAllOrderPaymentByIdUserAndOrderPaymentStatus
    (this.idUser, status, page).subscribe(rs => {
      if (request !== this.lastOrderRequest) return; // đã chuyển bộ lọc / trang khác trong lúc chờ
      const lastPage = getLastPageIfOutOfRange(page, rs.page.totalPages);
      if (lastPage !== undefined) {
        this.getAllOrderPayment(status, lastPage);
        return;
      }
      this.messageOrdersError = undefined;
      this.orderPayments = rs.content;
      this.orderTotalPages = rs.page.totalPages;
    }, error => {
      if (request !== this.lastOrderRequest) return;
      this.orderPayments = undefined;
      this.messageOrdersError = error?.error?.message ?? "Không thể tải danh sách đơn hàng, vui lòng thử lại";
    })
  }

  toChangePassword() {
    // Bấm đúp: request sau sẽ báo "Mật khẩu cũ không đúng" dù đã đổi thành công
    if (this.isChangingPassword) return;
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
    this.isChangingPassword = true;
    this.userService.changePassword(changePasswordObject, this.idUser).subscribe(() => {
      this.isChangingPassword = false;
      this.changePasswordForm.reset();
      this.successMessage = "Đổi mật khẩu thành công !"
      this.toast.show(this.successMessage);
      this.changeTab('profile');
    }, error => {
      this.isChangingPassword = false;
      this.messageErrorChangePassword = error?.error?.message ?? "Có lỗi xảy ra, vui lòng thử lại"
    })
  }

  toUpdateUser() {
    this.messageErrorUpdateUser = undefined
    if (this.idUser == null || this.idUser == "") return
    const fullName = (this.userUpdateForm.value.fullName ?? '').trim();
    const phone = (this.userUpdateForm.value.phone ?? '').trim();
    const dateOfBirth = this.userUpdateForm.value.dateOfBirth ?? '';
    // Backend hiểu giá trị rỗng là "giữ nguyên", nên phải báo ở đây khi người dùng xoá trống ô đã có dữ liệu
    if ((!fullName && this.user?.fullName) || (!phone && this.user?.phone)) {
      this.messageErrorUpdateUser = "Họ tên và số điện thoại không được để trống"
      return;
    }
    if (!dateOfBirth && this.user?.dateOfBirth) {
      this.messageErrorUpdateUser = "Ngày sinh không được để trống"
      return;
    }
    // Chỉ gửi ô có thay đổi
    let updateUser: { fullName: string, phone: string, dateOfBirth?: string } = {
      fullName: fullName == this.user?.fullName ? '' : fullName,
      phone: phone == this.user?.phone ? '' : phone,
    }
    if (dateOfBirth != toDateInput(this.user?.dateOfBirth)) updateUser.dateOfBirth = dateOfBirth;
    if (!updateUser.fullName && !updateUser.phone && !updateUser.dateOfBirth) {
      this.closeUpdateUser();
      return;
    }
    this.userService.updateInformation(updateUser, this.idUser).subscribe(rs => {
      this.userUpdateForm.reset({fullName: '', phone: '', dateOfBirth: ''});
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
    }, error => {
      this.toast.show(error?.error?.message ?? "Không thể chọn địa chỉ mặc định")
      // Địa chỉ có thể đã bị xóa ở nơi khác
      if (error?.status) this.getAllAddressByUser(this.idUser);
    })
  }

  deleteAddress(idAddress: any) {
    if (this.idUser == null || this.idUser == "" || this.isDeletingAddress) return
    this.isDeletingAddress = true;
    this.addressService.deleteAddress(this.idUser, idAddress).subscribe(() => {
      this.isDeletingAddress = false;
      // Bỏ ngay khỏi màn hình để không bấm xóa lại được trong lúc tải lại
      this.address = this.address?.filter(a => a.id !== idAddress);
      this.getAllAddressByUser(this.idUser)
    }, error => {
      this.isDeletingAddress = false;
      this.toast.show(error?.error?.message ?? "Không thể xóa địa chỉ")
      // Địa chỉ có thể đã bị xóa ở nơi khác
      if (error?.status) this.getAllAddressByUser(this.idUser);
    })
  }

  getInformation(idUser: any) {
    this.userService.getInformation(idUser).subscribe(rs => {
      this.messageUserError = undefined;
      this.user = rs
    }, error => {
      this.messageUserError = error?.error?.message ?? "Không thể tải thông tin tài khoản, vui lòng thử lại";
    })
  }

  getAllAddressByUser(idUser: any) {
    this.addressService.getAllAddressByUser(idUser).subscribe(rs => {
      this.messageAddressesError = undefined;
      this.address = rs
    }, error => {
      this.messageAddressesError = error?.error?.message ?? "Không thể tải danh sách địa chỉ, vui lòng thử lại";
    })
  }

  getAllProvince() {
    this.addressService.getAllProvince().subscribe(rs => {
      this.responseDataProvince = rs;
    }, () => {
      this.toast.show("Không thể tải danh sách tỉnh/thành phố")
    })
  }

  getAllDistrictByIdProvince(provinceId: string | undefined = this.selectedProvince) {
    this.responseDataWards = undefined;
    this.responseDataDistrict = undefined;
    this.selectedDistrict = '';
    this.selectedWard = '';
    const id = provinceId;
    if (!id) return;
    this.addressService.getAllDistrictByIdProvince(id).subscribe(rs => {
      if (id !== this.selectedProvince) return; // đã chọn tỉnh khác trong lúc chờ
      this.responseDataDistrict = rs.districts;
    }, () => {
      this.toast.show("Không thể tải danh sách quận/huyện")
    })
  }

  getAllWardsByIdDistrict(districtId: string | undefined = this.selectedDistrict) {
    this.responseDataWards = undefined;
    this.selectedWard = '';
    const id = districtId;
    if (!id) return;
    this.addressService.getAllWardsByIdDistrict(id).subscribe(rs => {
      if (id !== this.selectedDistrict) return; // đã chọn huyện khác trong lúc chờ
      this.responseDataWards = rs.wards;
    }, () => {
      this.toast.show("Không thể tải danh sách phường/xã")
    })
  }

  createAddress() {
    if (this.isCreatingAddress) return;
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

    this.isCreatingAddress = true;
    this.addressService.createAddress(this.idUser, addressRequest).subscribe(() => {
      this.isCreatingAddress = false;
      this.resetAddressForm();
      this.closeNewAddress();
      this.toast.show("Thêm địa chỉ thành công");
      this.getAllAddressByUser(this.idUser)
    }, error => {
      this.isCreatingAddress = false;
      this.messageErrorAddress = error?.error?.message ?? "Có lỗi xảy ra, vui lòng thử lại"
    })
  }

  private resetAddressForm() {
    this.selectedProvince = '';
    this.selectedDistrict = '';
    this.selectedWard = '';
    this.responseDataDistrict = undefined;
    this.responseDataWards = undefined;
    this.specificAddress = '';
  }

  changeTab(tab: string) {
    if (tab != this.tab) this.messageErrorChangePassword = undefined;
    this.tab = tab;
    // Lần đầu mở tab đơn hàng mới tải danh sách đơn
    if (tab == 'order' && this.orderPayments == null) this.loadOrders(this.selectedOrderStatus, this.orderPage);
    this.syncUrl();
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
    // Luôn bắt đầu từ thông tin hiện tại, bỏ nội dung và lỗi của lần mở trước
    this.userUpdateForm.reset({
      fullName: this.user?.fullName ?? '',
      phone: this.user?.phone ?? '',
      dateOfBirth: toDateInput(this.user?.dateOfBirth),
    });
    this.messageErrorUpdateUser = undefined;
    this.updateUser = true;
  }

  closeUpdateUser() {
    this.updateUser = false;
  }
}


