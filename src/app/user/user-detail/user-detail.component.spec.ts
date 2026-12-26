import {ComponentFixture, TestBed} from '@angular/core/testing';

import {UserDetailComponent} from './user-detail.component';
import {HttpTestingController} from '@angular/common/http/testing';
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
    http.expectOne(r => r.url.endsWith('=DELIVERY_SUCCESSFUL')).flush([{id: '2'}]);
    http.expectOne(r => r.url.endsWith('=ORDER_CONFIRM')).flush([{id: '1'}]);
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
});
