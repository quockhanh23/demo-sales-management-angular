import {ComponentFixture, TestBed} from '@angular/core/testing';

import {OrderPaymentDetailComponent} from './order-payment-detail.component';
import {HttpTestingController} from '@angular/common/http/testing';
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
});
