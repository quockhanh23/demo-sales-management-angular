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
});
