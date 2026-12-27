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

  it('should ignore districts and orders of an older selection', () => {
    const http = TestBed.inject(HttpTestingController);
    component.selectedProvince = '1';
    component.getAllDistrictByIdProvince('1');
    component.selectedProvince = '2';
    component.getAllDistrictByIdProvince('2');
    http.expectOne(r => r.url.includes('/p/2')).flush({districts: [{code: 20, name: 'D2'}]});
    http.expectOne(r => r.url.includes('/p/1')).flush({districts: [{code: 10, name: 'D1'}]});
    expect(component.responseDataDistrict?.map(d => d.code)).toEqual([20]);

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
    component.createAddress();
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

  it('should send one delete address request on double click', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.address = [{id: '1'}, {id: '2'}];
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
});
