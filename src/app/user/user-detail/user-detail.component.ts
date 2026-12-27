import {Component, OnDestroy, OnInit} from '@angular/core';
import {Observable} from "rxjs";
import {ActivatedRoute, Router} from "@angular/router";
import {formatRegion, getErrorMessage, getLastPageIfOutOfRange, parsePage, setPreviousUrl, toDateInput, trackById} from "../../shared/utils";
import {User} from "../../models/user";
import {UserService} from "../../services/user.service";
import {AddressService} from "../../services/address.service";
import {Address} from "../../models/address";
import {FormBuilder, FormControl, FormGroup, Validators} from "@angular/forms";
import {OrderPayment} from "../../models/order-payment";
import {OrderPaymentService} from "../../services/order-payment.service";
import {whitespaceValidator} from "../../shared/validators";
import {Province} from "../../models/province";
import {District} from "../../models/district";
import {Ward} from "../../models/Ward";
import {ToastService} from "../../services/toast.service";
import {AuthService} from "../../services/auth.service";

@Component({
  selector: 'app-user-detail',
  templateUrl: './user-detail.component.html',
  styleUrls: ['./user-detail.component.css']
})
export class UserDetailComponent implements OnInit, OnDestroy {

  readonly trackById = trackById;
  readonly formatRegion = formatRegion;

  user?: User
  address?: Address[]
  orderPayments?: OrderPayment[]
  selectedOrderStatus = ''
  orderPage = 0
  orderTotalPages = 0
  private lastOrderRequest = 0
  private destroyed = false
  readonly orderFilters = [
    {value: '', label: 'Tất cả'},
    {value: 'ORDER_SUCCESSFUL', label: 'Chờ xác nhận'},
    {value: 'ORDER_CONFIRM', label: 'Đang giao hàng'},
    {value: 'DELIVERY_SUCCESSFUL', label: 'Đã giao hàng'},
    {value: 'ORDER_CANCELLED', label: 'Đã hủy'},
    {value: 'ORDER_RETURN', label: 'Đã trả hàng'},
  ]
  messageOrdersError?: string
  messageUserError?: string
  messageAddressesError?: string
  idUser: any
  // Tab đang mở: profile | order | password | address
  tab = 'profile';
  /** Mở từ trang đặt hàng (?from=checkout) để thêm / sửa địa chỉ: có nút quay lại đặt hàng */
  fromCheckout = false;
  newAddress = false;
  isSavingAddress = false;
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
  receiverName = ''
  receiverPhone = ''
  /** Địa chỉ đang sửa; không có thì form đang thêm địa chỉ mới */
  editingAddress?: Address
  messageErrorChangePassword?: string
  messageErrorUpdateUser?: string
  messageErrorAddress?: string
  provinceLoadError?: string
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
              private toast: ToastService,
              private auth: AuthService) {
    this.idUser = this.auth.idUser
    this.role = this.auth.role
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
      this.fromCheckout = params.get('from') == 'checkout';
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
    this.destroyed = true;
  }

  private get urlParams() {
    return {
      tab: this.tab == 'profile' ? null : this.tab,
      status: this.tab == 'order' ? this.selectedOrderStatus || null : null,
      page: this.tab == 'order' && this.orderPage > 0 ? this.orderPage + 1 : null,
      from: this.fromCheckout ? 'checkout' : null,
    };
  }

  /** null thì liên kết không bấm được: đang lưu địa chỉ mà sang trang đặt hàng thì sẽ thấy địa chỉ cũ */
  get checkoutLink(): string[] | null {
    return this.isSavingAddress ? null : ['/checkout'];
  }

  get checkoutHint(): string {
    if (this.address == null) return 'Bạn đang đặt hàng dở.'; // chưa tải xong hoặc tải lỗi
    return this.address.length > 0 ? 'Đơn hàng sẽ giao đến địa chỉ "Đang dùng".' : 'Thêm địa chỉ để tiếp tục đặt hàng.';
  }

  private rememberUrl() {
    setPreviousUrl(this.router.createUrlTree(['/detailUser'], {queryParams: this.urlParams}).toString());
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
      this.messageOrdersError = getErrorMessage(error, "Không thể tải danh sách đơn hàng, vui lòng thử lại");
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
      // Đã sang tab / trang khác trong lúc chờ thì không kéo người dùng về đây
      if (!this.destroyed && this.tab == 'password') this.changeTab('profile');
    }, error => {
      this.isChangingPassword = false;
      this.messageErrorChangePassword = getErrorMessage(error, "Có lỗi xảy ra, vui lòng thử lại")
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
      this.updateUser = false;
      this.user = rs
    }, error => {
      this.messageErrorUpdateUser = getErrorMessage(error, "Có lỗi xảy ra, vui lòng thử lại")
    })
  }

  selectAddress(idAddress: any) {
    this.addressService.selectAddress(this.idUser, idAddress).subscribe(() => {
      this.getAllAddressByUser(this.idUser)
    }, error => {
      this.toast.error(getErrorMessage(error, "Không thể chọn địa chỉ mặc định"))
      // Địa chỉ có thể đã bị xóa ở nơi khác
      if (error?.status) this.getAllAddressByUser(this.idUser);
    })
  }

  deleteAddress(idAddress: any) {
    if (this.idUser == null || this.idUser == "" || this.isDeletingAddress || this.isSavingAddress) return
    if (!confirm("Xóa địa chỉ này?")) return;
    this.isDeletingAddress = true;
    this.addressService.deleteAddress(this.idUser, idAddress).subscribe(() => {
      this.isDeletingAddress = false;
      // Bỏ ngay khỏi màn hình để không bấm xóa lại được trong lúc tải lại
      this.address = this.address?.filter(a => a.id !== idAddress);
      if (this.editingAddress?.id === idAddress) this.closeNewAddress();
      this.getAllAddressByUser(this.idUser)
    }, error => {
      this.isDeletingAddress = false;
      this.toast.error(getErrorMessage(error, "Không thể xóa địa chỉ"))
      // Địa chỉ có thể đã bị xóa ở nơi khác
      if (error?.status) this.getAllAddressByUser(this.idUser);
    })
  }

  getInformation(idUser: any) {
    this.userService.getInformation(idUser).subscribe(rs => {
      this.messageUserError = undefined;
      this.user = rs
      // Form địa chỉ có thể đã mở trước khi tải xong tài khoản
      if (this.newAddress) this.suggestReceiver();
    }, error => {
      this.messageUserError = getErrorMessage(error, "Không thể tải thông tin tài khoản, vui lòng thử lại");
    })
  }

  getAllAddressByUser(idUser: any) {
    this.addressService.getAllAddressByUser(idUser).subscribe(rs => {
      this.messageAddressesError = undefined;
      this.address = rs
    }, error => {
      this.messageAddressesError = getErrorMessage(error, "Không thể tải danh sách địa chỉ, vui lòng thử lại");
    })
  }

  getAllProvince() {
    this.provinceLoadError = undefined;
    this.addressService.getAllProvince().subscribe(rs => {
      this.responseDataProvince = rs;
      this.selectRegionOfEditingAddress();
    }, () => {
      this.provinceLoadError = "Không thể tải danh sách tỉnh/thành phố";
    })
  }

  /** Địa chỉ lưu tên tỉnh, huyện, xã: tìm lại đúng dòng trong các ô chọn. Tên không còn trong danh sách thì để trống cho chọn lại */
  private selectRegionOfEditingAddress() {
    const {province, district, ward} = this.editingAddress ?? {};
    if (this.selectedProvince != '') return; // người dùng đã chọn
    const codeOf = (list: { code: number, name: string }[] | undefined, name?: string) =>
      String(list?.find(item => item.name == name)?.code ?? '');
    this.selectedProvince = codeOf(this.responseDataProvince, province);
    this.onProvinceChange(this.selectedProvince);
    this.selectedDistrict = codeOf(this.responseDataDistrict, district);
    this.onDistrictChange(this.selectedDistrict);
    this.selectedWard = codeOf(this.responseDataWards, ward);
  }

  onProvinceChange(provinceId: string) {
    this.responseDataDistrict = this.responseDataProvince?.find(p => p.code === Number(provinceId))?.districts;
    this.responseDataWards = undefined;
    this.selectedDistrict = '';
    this.selectedWard = '';
  }

  onDistrictChange(districtId: string) {
    this.responseDataWards = this.responseDataDistrict?.find(d => d.code === Number(districtId))?.wards;
    this.selectedWard = '';
  }

  /** Huyện đảo (Lý Sơn, Côn Đảo...) không có phường/xã nào thì không bắt chọn */
  get districtHasNoWard(): boolean {
    return this.responseDataWards?.length === 0;
  }

  saveAddress() {
    if (this.isSavingAddress || this.isDeletingAddress) return;
    this.messageErrorAddress = undefined;
    const provinceId = this.selectedProvince;
    const districtId = this.selectedDistrict;
    const wardsId = this.selectedWard;
    const address = this.specificAddress.trim();
    const province = this.responseDataProvince?.find(p => p.code === Number(provinceId))?.name;
    const district = this.responseDataDistrict?.find(d => d.code === Number(districtId))?.name;
    const wards = this.responseDataWards?.find(w => w.code === Number(wardsId))?.name;

    if (!province || !district || (!wards && !this.districtHasNoWard) || !address) {
      this.messageErrorAddress = "Vui lòng chọn đầy đủ Tỉnh/Thành phố, Quận/Huyện, Phường/Xã và nhập địa chỉ cụ thể";
      return;
    }

    const receiverName = this.receiverName.trim();
    const receiverPhone = this.receiverPhone.trim();
    if (!receiverName || !/^\d{10}$/.test(receiverPhone)) {
      this.messageErrorAddress = "Vui lòng nhập tên người nhận và số điện thoại gồm đúng 10 chữ số";
      return;
    }

    let addressRequest: Address = {
      id: '',
      receiverName,
      receiverPhone,
      address: address,
      province: province,
      district: district,
      ward: wards,
      idUser: this.idUser
    };

    this.isSavingAddress = true;
    const editing = this.editingAddress;
    const request: Observable<any> = editing
      ? this.addressService.updateAddress(this.idUser, editing.id, addressRequest)
      : this.addressService.createAddress(this.idUser, addressRequest);
    request.subscribe(() => {
      this.isSavingAddress = false;
      this.resetAddressForm();
      this.closeNewAddress();
      this.toast.show(editing ? "Cập nhật địa chỉ thành công" : "Thêm địa chỉ thành công");
      this.getAllAddressByUser(this.idUser)
    }, error => {
      this.isSavingAddress = false;
      this.messageErrorAddress = getErrorMessage(error, "Có lỗi xảy ra, vui lòng thử lại")
      // Địa chỉ đang sửa có thể đã bị xóa ở nơi khác
      if (editing && error?.status) this.getAllAddressByUser(this.idUser);
    })
  }

  private resetAddressForm() {
    this.selectedProvince = '';
    this.selectedDistrict = '';
    this.selectedWard = '';
    this.responseDataDistrict = undefined;
    this.responseDataWards = undefined;
    this.specificAddress = '';
    this.receiverName = '';
    this.receiverPhone = '';
    this.messageErrorAddress = undefined;
    this.editingAddress = undefined;
  }

  changeTab(tab: string) {
    if (tab != this.tab) this.messageErrorChangePassword = undefined;
    this.tab = tab;
    // Lần đầu mở tab đơn hàng mới tải danh sách đơn
    if (tab == 'order' && this.orderPayments == null) this.loadOrders(this.selectedOrderStatus, this.orderPage);
    this.syncUrl();
  }

  openNewAddress() {
    this.openAddressForm();
  }

  openEditAddress(address: Address) {
    if (this.isSavingAddress) return;
    this.resetAddressForm();
    this.editingAddress = address;
    this.specificAddress = address.address ?? '';
    this.receiverName = address.receiverName ?? '';
    this.receiverPhone = address.receiverPhone ?? '';
    this.openAddressForm();
    if (this.responseDataProvince != null) this.selectRegionOfEditingAddress();
  }

  /** Chưa có người nhận thì gợi ý theo thông tin tài khoản */
  private suggestReceiver() {
    if (this.receiverName || this.receiverPhone) return;
    this.receiverName = this.user?.fullName ?? '';
    this.receiverPhone = this.user?.phone ?? '';
  }

  private openAddressForm() {
    this.newAddress = true;
    this.suggestReceiver();
    // Lần đầu mở form địa chỉ mới tải danh sách tỉnh
    if (this.responseDataProvince == null) this.getAllProvince();
  }

  closeNewAddress() {
    // Đang lưu thì giữ form, để kết quả trả về không rơi vào form mở sau đó
    if (this.isSavingAddress) return;
    this.newAddress = false;
    // Đóng form sửa thì bỏ nội dung đang sửa, để lần thêm mới sau không bị lẫn
    if (this.editingAddress) this.resetAddressForm();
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


