import {ComponentFixture, TestBed} from '@angular/core/testing';

import {UserDetailComponent} from './user-detail.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('UserDetailComponent', () => {
  let component: UserDetailComponent;
  let fixture: ComponentFixture<UserDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ignore orders of an older selection', () => {
    const http = TestBed.inject(HttpTestingController);
    component.getAllOrderPayment('ORDER_CONFIRM');
    component.getAllOrderPayment('DELIVERY_SUCCESSFUL');
    http.expectOne(r => r.url.endsWith('=DELIVERY_SUCCESSFUL')).flush({content: [{id: '2'}], page: {size: 10, number: 0, totalElements: 1, totalPages: 1}});
    http.expectOne(r => r.url.endsWith('=ORDER_CONFIRM')).flush({content: [{id: '1'}], page: {size: 10, number: 0, totalElements: 1, totalPages: 1}});
    expect(component.orderPayments).toEqual([{id: '2'}]);
  });

  it('should clear the address and password forms after saving', () => {
    const http = TestBed.inject(HttpTestingController);
    component.newAddress = true;
    component.responseDataProvince = [{code: 1, name: 'P'}] as any;
    component.responseDataDistrict = [{code: 2, name: 'D'}] as any;
    component.responseDataWards = [{code: 3, name: 'W'}] as any;
    component.selectedProvince = '1';
    component.selectedDistrict = '2';
    component.selectedWard = '3';
    component.specificAddress = 'Số 1';
    component.receiverName = 'An';
    component.receiverPhone = '0123456789';
    component.saveAddress();
    http.expectOne(r => r.url.includes('/create-address')).flush(null);
    expect(component.newAddress).toBeFalse();
    expect(component.specificAddress).toBe('');
    expect(component.selectedProvince).toBe('');

    component.idUser = '1';
    component.changePasswordForm.setValue({oldPassword: '123456', newPassword: '1234567', newPasswordConfirm: '1234567'});
    component.toChangePassword();
    http.expectOne(r => r.url.includes('/change-password')).flush(null);
    expect(component.changePasswordForm.value.newPassword).toBeNull();
  });

  it('should send only one change password request on double click', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.changePasswordForm.setValue({oldPassword: '123456', newPassword: '1234567', newPasswordConfirm: '1234567'});
    component.toChangePassword();
    component.toChangePassword();
    http.expectOne(r => r.url.includes('/change-password')).flush({message: 'Sai'}, {status: 400, statusText: 'Bad Request'});
    expect(component.isChangingPassword).toBeFalse();
    component.tab = 'password';
    component.changeTab('profile');
    expect(component.messageErrorChangePassword).toBeUndefined();
  });

  it('should prefill the profile form and send only changed fields', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.user = {fullName: 'An', phone: '0123456789'} as any;
    component.openUpdateUser();
    expect(component.userUpdateForm.value).toEqual({fullName: 'An', phone: '0123456789', dateOfBirth: ''});
    component.userUpdateForm.patchValue({phone: ''});
    component.toUpdateUser();
    expect(component.messageErrorUpdateUser).toBeDefined();
    component.openUpdateUser();
    expect(component.messageErrorUpdateUser).toBeUndefined();
    component.userUpdateForm.patchValue({fullName: 'Bình'});
    component.toUpdateUser();
    const req = http.expectOne(r => r.url.includes('/update-information'));
    expect(req.request.body).toEqual({fullName: 'Bình', phone: ''});
  });

  it('should prefill and send the date of birth only when it changes', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.user = {fullName: 'An', phone: '0123456789', dateOfBirth: '1990-05-20T00:00:00.000+00:00'} as any;
    component.openUpdateUser();
    expect(component.userUpdateForm.value.dateOfBirth).toBe('1990-05-20');
    component.toUpdateUser();
    http.expectNone(r => r.url.includes('/update-information'));
    component.openUpdateUser();
    component.userUpdateForm.patchValue({dateOfBirth: '1991-01-02'});
    component.toUpdateUser();
    const req = http.expectOne(r => r.url.includes('/update-information'));
    expect(req.request.body).toEqual({fullName: '', phone: '', dateOfBirth: '1991-01-02'});
  });

  it('should show an error in the order tab when loading fails and recover on retry', () => {
    const http = TestBed.inject(HttpTestingController);
    component.changeTab('order');
    http.expectOne(r => r.url.includes('/get-all-order-payment')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách đơn hàng');
    component.getAllOrderPayment('');
    http.expectOne(r => r.url.includes('/get-all-order-payment')).flush({content: [], page: {size: 10, number: 0, totalElements: 0, totalPages: 0}});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Không thể tải danh sách đơn hàng');
    expect(fixture.nativeElement.textContent).toContain('Bạn chưa có đơn hàng nào');
  });

  it('should not pull the user back when the password is changed after leaving the page', () => {
    const http = TestBed.inject(HttpTestingController);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component.idUser = '1';
    component.tab = 'password';
    component.changePasswordForm.setValue({oldPassword: '123456', newPassword: '1234567', newPasswordConfirm: '1234567'});
    component.toChangePassword();
    fixture.destroy();
    http.expectOne(r => r.url.includes('/change-password')).flush(null);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should list districts and wards of the selection and offer a retry when loading fails', () => {
    const http = TestBed.inject(HttpTestingController);
    component.tab = 'address';
    component.openNewAddress();
    http.expectOne('assets/data/provinces.json').error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách tỉnh/thành phố');
    fixture.nativeElement.querySelector('.new-address-form .link-app').click();
    http.expectOne('assets/data/provinces.json').flush([
      {code: 1, name: 'P1', districts: [{code: 10, name: 'D1', wards: [{code: 100, name: 'W1'}]}]},
      {code: 2, name: 'P2', districts: [{code: 20, name: 'D2', wards: []}]},
    ]);
    fixture.detectChanges();
    const select = (id: string, value: string) => {
      const el: HTMLSelectElement = fixture.nativeElement.querySelector(id);
      el.value = value;
      el.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const options = (id: string) => Array.from<HTMLOptionElement>(fixture.nativeElement.querySelectorAll(id + ' option'))
      .slice(1).map(o => o.textContent);
    select('#province', '1');
    expect(options('#district')).toEqual(['D1']);
    select('#district', '10');
    expect(options('#ward')).toEqual(['W1']);
    select('#ward', '100');
    expect(component.selectedWard).toBe('100');
    select('#province', '2');
    expect(options('#district')).toEqual(['D2']);
    expect(options('#ward')).toEqual([]);
    expect(component.selectedDistrict + component.selectedWard).toBe('');
  });

  it('should accept an island district without wards but still require a ward elsewhere', () => {
    const http = TestBed.inject(HttpTestingController);
    component.responseDataProvince = [{code: 1, name: 'P', districts: [
      {code: 10, name: 'Huyện Lý Sơn', wards: []}, {code: 11, name: 'D', wards: [{code: 100, name: 'W'}]}]}];
    component.selectedProvince = '1';
    component.onProvinceChange('1');
    component.specificAddress = 'Số 1';
    component.receiverName = 'An';
    component.receiverPhone = '0123456789';
    component.selectedDistrict = '11';
    component.onDistrictChange('11');
    component.saveAddress();
    http.expectNone(r => r.url.includes('/create-address'));
    expect(component.messageErrorAddress).toBeDefined();
    component.selectedDistrict = '10';
    component.onDistrictChange('10');
    component.saveAddress();
    const req = http.expectOne(r => r.url.includes('/create-address'));
    expect(req.request.body.district).toBe('Huyện Lý Sơn');
    expect(req.request.body.ward).toBeUndefined();
    expect(component.formatRegion({id: '1', province: 'P', district: 'Huyện Lý Sơn'})).toBe('P, Huyện Lý Sơn');
  });

  it('should send one delete address request on double click', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.address = [{id: '1'}, {id: '2'}];
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    component.deleteAddress('1');
    http.expectNone(r => r.url.includes('/delete-address'));
    confirmSpy.and.returnValue(true);
    component.deleteAddress('1');
    component.deleteAddress('1');
    http.expectOne(r => r.url.includes('/delete-address')).flush(null);
    expect(component.address?.map(a => a.id)).toEqual(['2']);
    expect(component.isDeletingAddress).toBeFalse();
  });

  it('should open the tab and order filter given by the URL', async () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.ngOnInit();
    http.match(() => true);
    await TestBed.inject(Router).navigateByUrl('/?tab=order&status=ORDER_CONFIRM&page=2');
    expect(component.tab).toBe('order');
    http.expectOne(r => r.url.includes('page=1&') && r.url.endsWith('=ORDER_CONFIRM'))
      .flush({content: [{id: '1'}], page: {size: 10, number: 1, totalElements: 11, totalPages: 2}});
    expect(component.orderTotalPages).toBe(2);
    component.changeTab('address');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?tab=address');
  });

  it('should show an error with a retry when the profile or addresses cannot be loaded', () => {
    const http = TestBed.inject(HttpTestingController);
    component.getInformation('1');
    http.expectOne(r => r.url.includes('/getInformation')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải thông tin tài khoản');
    component.getInformation('1');
    http.expectOne(r => r.url.includes('/getInformation')).flush({username: 'an'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Không thể tải');
    component.tab = 'address';
    component.getAllAddressByUser('1');
    http.expectOne(r => r.url.includes('/get-all-address-by-user')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách địa chỉ');
  });

  it('should edit an address with its region selected and not mix it into a new one', () => {
    const http = TestBed.inject(HttpTestingController);
    component.user = {fullName: 'An', phone: '0123456789'} as any;
    const old = {id: '5', province: 'P', district: 'D', ward: 'W', address: 'Số 1'};
    component.address = [old];
    component.openEditAddress(old);
    http.expectOne('assets/data/provinces.json').flush([
      {code: 1, name: 'P', districts: [{code: 10, name: 'D', wards: [{code: 100, name: 'W'}]}]}]);
    expect([component.selectedProvince, component.selectedDistrict, component.selectedWard]).toEqual(['1', '10', '100']);
    // Địa chỉ cũ chưa có người nhận: gợi ý theo tài khoản
    expect(component.receiverName + component.receiverPhone).toBe('An0123456789');
    component.receiverPhone = '123';
    component.saveAddress();
    http.expectNone(r => r.url.includes('/update-address'));
    expect(component.messageErrorAddress).toContain('10 chữ số');
    component.receiverPhone = '0987654321';
    component.saveAddress();
    const req = http.expectOne(r => r.url.includes('/update-address') && r.url.endsWith('idAddress=5'));
    expect(req.request.body.receiverPhone).toBe('0987654321');
    req.flush(null);
    expect(component.newAddress).toBeFalse();

    component.openEditAddress(old);
    component.closeNewAddress();
    component.openNewAddress();
    expect(component.editingAddress).toBeUndefined();
    expect(component.selectedProvince + component.specificAddress).toBe('');
  });

  it('should suggest the receiver when the account loads after the address form was opened', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getInformation('1');
    component.openNewAddress();
    http.expectOne(r => r.url.includes('/getInformation')).flush({fullName: 'An', phone: '0123456789'});
    expect(component.receiverName + component.receiverPhone).toBe('An0123456789');
    // Đã gõ thì không ghi đè
    component.receiverName = 'Bình';
    component.getInformation('1');
    http.expectOne(r => r.url.includes('/getInformation')).flush({fullName: 'An', phone: '0123456789'});
    expect(component.receiverName).toBe('Bình');
  });

  it('should keep the address form open while saving so the result stays in the same form', () => {
    const http = TestBed.inject(HttpTestingController);
    const confirm = spyOn(window, 'confirm').and.returnValue(true);
    component.idUser = '1';
    component.responseDataProvince = [{code: 1, name: 'P', districts: [{code: 10, name: 'D', wards: [{code: 100, name: 'W'}]}]}];
    component.openEditAddress({id: '5', province: 'P', district: 'D', ward: 'W', address: 'x', receiverName: 'A', receiverPhone: '0123456789'});
    component.saveAddress();
    component.closeNewAddress();
    component.deleteAddress('5');
    expect(confirm).not.toHaveBeenCalled();
    expect(component.newAddress).toBeTrue();
    http.expectOne(r => r.url.includes('/update-address')).flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    expect(component.messageErrorAddress).toBe('x');
    component.closeNewAddress();
    component.openNewAddress();
    expect(component.messageErrorAddress).toBeUndefined();
  });

  it('should offer a way back to checkout only when opened from it, and keep it when changing tab', async () => {
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    component.idUser = '1';
    component.ngOnInit();
    http.match(r => r.url.includes('/get-all-address-by-user')).forEach(r => r.flush([]));
    const links = () => {
      fixture.detectChanges();
      return Array.from(fixture.nativeElement.querySelectorAll('main a[href="/checkout"]')).length;
    };
    await fixture.ngZone!.run(() => router.navigate([], {queryParams: {tab: 'address'}}));
    expect(links()).toBe(0);
    await fixture.ngZone!.run(() => router.navigate([], {queryParams: {tab: 'address', from: 'checkout'}}));
    expect(links()).toBe(2); // nút ← và nút Quay lại đặt hàng
    expect(fixture.nativeElement.textContent).toContain('Thêm địa chỉ để tiếp tục đặt hàng');
    component.changeTab('password');
    await fixture.whenStable();
    expect(router.url).toBe('/?tab=password&from=checkout');
    expect(links()).toBe(1);
  });

  it('should not leave for checkout while saving, nor ask for an address before the list is loaded', () => {
    component.tab = 'address';
    component.fromCheckout = true;
    const text = () => { fixture.detectChanges(); return fixture.nativeElement.querySelector('.checkout-hint').textContent; };
    const links = () => fixture.nativeElement.querySelectorAll('main a[href="/checkout"]').length;
    component.address = undefined;
    expect(text()).not.toContain('Thêm địa chỉ');
    component.address = [];
    expect(text()).toContain('Thêm địa chỉ để tiếp tục');
    expect(links()).toBe(2);
    component.isSavingAddress = true;
    fixture.detectChanges();
    expect(links()).toBe(0);
  });
});
