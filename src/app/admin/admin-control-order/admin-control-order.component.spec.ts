import {ComponentFixture, TestBed} from '@angular/core/testing';

import {AdminControlOrderComponent} from './admin-control-order.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {getPreviousQueryParams, getPreviousUrl} from '../../shared/utils';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('AdminControlOrderComponent', () => {
  let component: AdminControlOrderComponent;
  let fixture: ComponentFixture<AdminControlOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminControlOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load return requests from their own API', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderPayment('RETURN_REQUESTED');
    http.expectNone(r => r.url.includes('/get-all-payment'));
    http.expectOne(r => r.url.includes('/get-return-requested')).flush({
      content: [{id: '1', orderPaymentStatus: 'DELIVERY_SUCCESSFUL', returnRequestedAt: '2026-01-01T00:00:00Z'}],
      page: {size: 10, number: 0, totalElements: 1, totalPages: 1}
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('Chờ duyệt trả hàng');
  });

  it('should mark only undelivered orders as overdue', () => {
    component.orderPayments = [
      {id: '1', orderPaymentStatus: 'ORDER_CONFIRM', estimatedOverdue: true},
      {id: '2', orderPaymentStatus: 'DELIVERY_SUCCESSFUL', estimatedOverdue: true},
      {id: '3', orderPaymentStatus: 'ORDER_CONFIRM', estimatedOverdue: false},
    ];
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.split('Quá hạn giao').length - 1).toBe(1);
  });

  it('should keep the page in the URL and fall back to the last page when it no longer exists', async () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderPayment('ORDER_CONFIRM', 4);
    await fixture.whenStable();
    expect(getPreviousQueryParams()).toEqual({status: 'ORDER_CONFIRM', page: '5'});
    http.expectOne(r => r.url.includes('page=4&'))
      .flush({content: [], page: {size: 10, number: 4, totalElements: 12, totalPages: 2}});
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?status=ORDER_CONFIRM&page=2');
    http.expectOne(r => r.url.includes('page=1&'))
      .flush({content: [{id: '1'}], page: {size: 10, number: 1, totalElements: 12, totalPages: 2}});
    expect(component.totalOrders).toBe(12);
    expect(component.orderPayments?.length).toBe(1);
  });

  it('should keep the status filter in the URL and offer a retry when loading fails', async () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.ngOnInit();
    http.match(() => true);
    component.getAllOrderPayment('ORDER_CONFIRM');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?status=ORDER_CONFIRM');
    expect(getPreviousUrl()).toBe('/managementOrder');
    expect(getPreviousQueryParams()).toEqual({status: 'ORDER_CONFIRM'});
    http.expectOne(r => r.url.includes('/get-all-payment')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Thử lại');
  });
});
