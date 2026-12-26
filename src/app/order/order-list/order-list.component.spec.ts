import {ComponentFixture, TestBed} from '@angular/core/testing';

import {OrderListComponent} from './order-list.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('OrderListComponent', () => {
  let component: OrderListComponent;
  let fixture: ComponentFixture<OrderListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrderListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ignore an older cart response that arrives late', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderByUser();
    component.getAllOrderByUser();
    const [older, newer] = http.match(() => true);
    newer.flush({shoppingCartDetailDTOList: [{idProduct: 1, totalQuantity: 3}]});
    older.flush({shoppingCartDetailDTOList: [{idProduct: 1, totalQuantity: 2}]});
    expect(component.orderProductDetailDTOS?.[0].totalQuantity).toBe(3 as any);
  });

  it('should show an error instead of an empty cart when loading fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderByUser();
    http.expectOne(r => r.url.includes('/all-in-cart')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải giỏ hàng');
    expect(fixture.nativeElement.textContent).not.toContain('đang trống');
  });

  it('should warn and block ordering when the cart exceeds the stock', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderByUser();
    http.expectOne(r => r.url.includes('/all-in-cart')).flush({shoppingCartDetailDTOList: [
      {idProduct: 1, quantity: 1, totalQuantity: 4, available: true},
      {idProduct: 2, quantity: 5, totalQuantity: 5, available: true},
    ]});
    fixture.detectChanges();
    expect(component.orderProductDetailDTOS?.map(component.isOverStock)).toEqual([true, false]);
    expect(fixture.nativeElement.textContent).toContain('Chỉ còn 1 sản phẩm');
    expect(fixture.nativeElement.querySelector('.summary-card button').disabled).toBeTrue();
  });

  it('should reload the cart when the server rejects a change but not when offline', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.increaseProduct('1');
    http.expectOne(r => r.url.includes('/increase-product')).flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    http.expectOne(r => r.url.includes('/all-in-cart')).flush({shoppingCartDetailDTOList: []});
    expect(component.count).toBe(0);
    component.decreaseProduct('1');
    http.expectOne(r => r.url.includes('/decrease-product')).error(new ProgressEvent('error'));
    http.expectNone(r => r.url.includes('/all-in-cart'));
  });
});
