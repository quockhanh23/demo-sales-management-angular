import {TestBed} from '@angular/core/testing';

import {OrderStatusComponent} from './order-status.component';
import {OrderPayment} from '../../models/order-payment';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('OrderStatusComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents());

  const labels = (order?: OrderPayment, status?: string) => {
    const fixture = TestBed.createComponent(OrderStatusComponent);
    Object.assign(fixture.componentInstance, {order, status});
    fixture.componentInstance.ngOnChanges();
    fixture.detectChanges();
    return Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.app-badge')).map(b => b.textContent);
  };

  it('should show the status of an order with its extra labels', () => {
    expect(labels({orderPaymentStatus: 'ORDER_CANCELLED', estimatedOverdue: true})).toEqual(['Đã hủy']);
    expect(labels({orderPaymentStatus: 'ORDER_CONFIRM', estimatedOverdue: true})).toEqual(['Đang giao hàng', 'Quá hạn giao']);
    expect(labels({orderPaymentStatus: 'DELIVERY_SUCCESSFUL', returnRequestedAt: '2026-01-01'})).toEqual(['Đã giao hàng', 'Chờ duyệt trả hàng']);
  });

  it('should show one history line and nothing while the order is loading', () => {
    expect(labels(undefined, 'RETURN_REJECTED')).toEqual(['Từ chối trả hàng']);
    expect(labels()).toEqual([]);
  });
});
