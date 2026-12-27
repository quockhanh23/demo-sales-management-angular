import {ComponentFixture, TestBed} from '@angular/core/testing';

import {OrderPaymentDetailComponent} from './order-payment-detail.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {ToastService} from '../../services/toast.service';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('OrderPaymentDetailComponent', () => {
  let component: OrderPaymentDetailComponent;
  let fixture: ComponentFixture<OrderPaymentDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrderPaymentDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should send one status update on double click and show the returned order', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idOrderPayment = '1';
    component.updateStatusPayment('ORDER_CONFIRM');
    component.updateStatusPayment('ORDER_CONFIRM');
    http.expectOne(r => r.url.includes('/update-status-payment')).flush({id: '1', orderPaymentStatus: 'ORDER_CONFIRM'});
    expect(component.orderPayment?.orderPaymentStatus).toBe('ORDER_CONFIRM');
    expect(component.isUpdating).toBeFalse();
  });

  it('should show an error with a retry button instead of empty fields when loading fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getDetailOrderPayment('9');
    http.expectOne(r => r.url.includes('/get-detail-order-payment'))
      .flush({message: 'Không tìm thấy Đơn hàng'}, {status: 400, statusText: 'Bad Request'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không tìm thấy Đơn hàng');
    expect(fixture.nativeElement.textContent).toContain('Thử lại');
    expect(fixture.nativeElement.textContent).not.toContain('Địa chỉ giao hàng');
    component.getDetailOrderPayment('9');
    http.expectOne(r => r.url.includes('/get-detail-order-payment')).flush({id: '9', idUser: '1', idAddress: '1'});
    fixture.detectChanges();
    expect(component.messageLoadError).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain('Địa chỉ giao hàng');
  });

  it('should let the buyer request a return once and only the admin approve or reject it', () => {
    const http = TestBed.inject(HttpTestingController);
    spyOn(window, 'confirm').and.returnValue(true);
    const buttons = () => {
      fixture.detectChanges();
      return Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).map(b => b.textContent ?? '');
    };
    const has = (label: string) => buttons().some(b => b.includes(label));
    component.idOrderPayment = '1';
    component.role = 'ROLE_BUYER';
    component.orderPayment = {id: '1', orderPaymentStatus: 'DELIVERY_SUCCESSFUL'};
    expect(has('Yêu cầu trả hàng')).toBeTrue();
    component.returnOrder();
    fixture.detectChanges();
    const reason: HTMLTextAreaElement = fixture.nativeElement.querySelector('#reason');
    component.submitReason();
    http.expectNone(r => r.url.includes('/request-return')); // chưa nhập lý do
    reason.value = ' Hàng lỗi ';
    reason.dispatchEvent(new Event('input'));
    component.submitReason();
    component.submitReason();
    const requested = {id: '1', orderPaymentStatus: 'DELIVERY_SUCCESSFUL', returnRequestedAt: '2026-01-01T00:00:00Z'};
    const request = http.expectOne(r => r.url.includes('/request-return'));
    expect(request.request.body).toEqual({reason: 'Hàng lỗi'});
    request.flush(requested);
    http.expectOne(r => r.url.includes('/get-all-history-order-payment'))
      .flush([{id: '1', status: null, event: 'RETURN_REQUESTED', note: 'Hàng lỗi'}]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.timeline').textContent).toContain('Lý do: Hàng lỗi');
    expect(fixture.nativeElement.querySelector('#reason')).toBeNull();
    http.expectNone(r => r.url.includes('/update-status-payment'));
    expect(has('trả hàng')).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Chờ duyệt trả hàng');

    component.role = 'ROLE_ADMIN';
    expect(has('Đồng ý trả hàng')).toBeTrue();
    expect(has('Từ chối trả hàng')).toBeTrue();
    component.openReasonForm();
    component.reasonControl.setValue('Quá hạn');
    component.submitReason();
    http.expectOne(r => r.url.includes('/reject-return'))
      .flush({id: '1', orderPaymentStatus: 'DELIVERY_SUCCESSFUL', returnRejectedAt: '2026-01-02T00:00:00Z'});
    expect(has('Từ chối trả hàng')).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Bị từ chối lúc');
    component.role = 'ROLE_BUYER';
    expect(component.canReturn()).toBeFalse(); // không gửi lại được
    component.role = 'ROLE_ADMIN';
    component.returnOrder();
    http.expectOne(r => r.url.includes('/update-status-payment') && r.url.endsWith('status=ORDER_RETURN'));
  });

  it('should reload the order when its status was changed by someone else', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.idOrderPayment = '1';
    component.orderPayment = {id: '1', orderPaymentStatus: 'ORDER_SUCCESSFUL'} as any;
    component.updateStatusPayment('ORDER_CONFIRM');
    http.expectOne(r => r.url.includes('/update-status-payment')).flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    http.expectOne(r => r.url.includes('/get-detail-order-payment')).flush({id: '1', orderPaymentStatus: 'ORDER_CANCELLED'});
    expect(component.canCancel()).toBeFalse();
  });

  it('should ask before marking the order as delivered', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.idOrderPayment = '1';
    component.orderPayment = {id: '1', orderPaymentStatus: 'ORDER_CONFIRM'};
    fixture.detectChanges();
    const button = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Đã nhận được hàng'))!;
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    button.click();
    http.expectNone(r => r.url.includes('/update-status-payment'));
    confirmSpy.and.returnValue(true);
    button.click();
    http.expectOne(r => r.url.includes('status=DELIVERY_SUCCESSFUL'));
  });

  it('should let only the buyer reorder a finished order and list what could not be added', () => {
    const http = TestBed.inject(HttpTestingController);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const toast = spyOn(TestBed.inject(ToastService), 'show');
    const errorToast = spyOn(TestBed.inject(ToastService), 'error');
    component.role = 'ROLE_BUYER';
    component.orderPayment = {id: '1', idShoppingCart: '3', orderPaymentStatus: 'ORDER_CONFIRM'};
    expect(component.canReorder()).toBeFalse();
    component.orderPayment.orderPaymentStatus = 'ORDER_CANCELLED';
    expect(component.canReorder()).toBeTrue();
    component.reorder();
    component.reorder();
    http.expectOne(r => r.url.includes('/reorder') && r.url.endsWith('idShoppingCart=3'))
      .flush({addedProducts: 0, reducedProducts: [], unavailableProducts: ['A']});
    expect(navigate).not.toHaveBeenCalled();
    expect(errorToast.calls.mostRecent().args[0]).toContain('Không thêm được sản phẩm nào');
    component.reorder();
    http.expectOne(r => r.url.includes('/reorder')).flush({addedProducts: 1, reducedProducts: ['B'], unavailableProducts: ['A']});
    expect(toast.calls.mostRecent().args[0]).toContain('thêm ít hơn: B. Không thêm được: A');
    expect(navigate).toHaveBeenCalledOnceWith(['/orderList']);
    component.role = 'ROLE_ADMIN';
    expect(component.canReorder()).toBeFalse();
  });

  it('should show the receiver of the address, or the buyer when an old address has none', () => {
    component.orderPayment = {id: '1'};
    component.userOrder = {fullName: 'An', phone: '0123456789'} as any;
    component.deliveryAddress = {id: '1', receiverName: 'Bình', receiverPhone: '0987654321'};
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="tel:0987654321"]')).not.toBeNull();
    component.deliveryAddress = {id: '1'};
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="tel:0123456789"]')).not.toBeNull();
  });
});
