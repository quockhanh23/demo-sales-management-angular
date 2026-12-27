import {ComponentFixture, TestBed} from '@angular/core/testing';

import {AdminControlOrderComponent} from './admin-control-order.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {getPreviousQueryParams, getPreviousUrl, setUserListUrl} from '../../shared/utils';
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

  it('should filter return requests and overdue orders', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderPayment('RETURN_REQUESTED');
    http.expectOne(r => r.params.get('returnRequested') == 'true' && !r.params.has('orderPaymentStatus')).flush({
      content: [{id: '1', orderPaymentStatus: 'DELIVERY_SUCCESSFUL', returnRequestedAt: '2026-01-01T00:00:00Z'}],
      page: {size: 10, number: 0, totalElements: 1, totalPages: 1}
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('Chờ duyệt trả hàng');
    component.getAllOrderPayment('OVERDUE');
    http.expectOne(r => r.params.get('overdue') == 'true');
  });

  it('should mark only undelivered orders as overdue', () => {
    component.orderPayments = [
      {id: '1', orderPaymentStatus: 'ORDER_CONFIRM', estimatedOverdue: true},
      {id: '2', orderPaymentStatus: 'DELIVERY_SUCCESSFUL', estimatedOverdue: true},
      {id: '3', orderPaymentStatus: 'ORDER_CONFIRM', estimatedOverdue: false},
    ];
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody').textContent.split('Quá hạn giao').length - 1).toBe(1);
  });

  it('should keep the page in the URL and fall back to the last page when it no longer exists', async () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderPayment('ORDER_CONFIRM', 4);
    await fixture.whenStable();
    expect(getPreviousQueryParams()).toEqual({status: 'ORDER_CONFIRM', page: '5'});
    http.expectOne(r => r.params.get('page') == '4')
      .flush({content: [], page: {size: 10, number: 4, totalElements: 12, totalPages: 2}});
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?status=ORDER_CONFIRM&page=2');
    http.expectOne(r => r.params.get('page') == '1')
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

  it('should search by keyword and date, keep them when changing tab, and clear them', async () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.searchForm.setValue({keyword: ' An ', fromDate: '2026-01-01', toDate: ''});
    component.search();
    component.getAllOrderPayment('ORDER_CONFIRM');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?status=ORDER_CONFIRM&keyword=An&fromDate=2026-01-01');
    const requests = http.match(r => r.url.includes('/get-all-payment'));
    expect(requests.length).toBe(2);
    expect(requests[1].request.params.get('keyword')).toBe('An');
    expect(requests[1].request.params.get('fromDate')).toBe('2026-01-01');
    component.clearSearch();
    http.expectOne(r => r.params.get('keyword') == '' && r.params.get('orderPaymentStatus') == 'ORDER_CONFIRM');
  });

  it('should show whose orders are listed and ignore invalid values in the URL', async () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.ngOnInit();
    http.match(() => true);
    await fixture.ngZone!.run(() => TestBed.inject(Router).navigate([], {queryParams: {idCustomer: '5', fromDate: 'abc', status: 'x'}}));
    http.expectOne(r => r.params.get('idCustomer') == '5' && r.params.get('fromDate') == '' && r.params.get('orderPaymentStatus') == '');
    http.expectOne(r => r.url.includes('/getInformation?idUser=5')).flush({fullName: 'Nguyễn An', username: 'an'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nguyễn An (an)');
    component.customer = {...component.customer!, fullName: null as any};
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.page-subtitle strong').textContent).toBe('an');
  });

  it('should go back to the same page and filter of the user list', () => {
    setUserListUrl('/managementUser?keyword=a%26b&page=3');
    const other = TestBed.createComponent(AdminControlOrderComponent);
    other.componentInstance.filter = {...other.componentInstance.filter, idCustomer: '5'};
    other.detectChanges();
    sessionStorage.removeItem('userListUrl');
    expect(other.nativeElement.querySelector('.btn-back').getAttribute('href')).toBe('/managementUser?keyword=a%26b&page=3');
  });

  it('should go back to the dashboard when opened from it, even after changing the filter', async () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.ngOnInit();
    const back = () => {
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.btn-back').getAttribute('href');
    };
    expect(back()).toBe('/');
    await fixture.ngZone!.run(() => TestBed.inject(Router).navigate([], {queryParams: {from: 'dashboard'}}));
    expect(back()).toBe('/dashboard');
    component.getAllOrderPayment('ORDER_CONFIRM');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?status=ORDER_CONFIRM&from=dashboard');
    expect(getPreviousQueryParams()['from']).toBe('dashboard');
    await fixture.ngZone!.run(() => TestBed.inject(Router).navigate([], {queryParams: {}}));
    expect(back()).toBe('/');
    http.match(() => true);
  });
});
