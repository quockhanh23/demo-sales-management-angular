import {Router} from '@angular/router';
import {ComponentFixture, TestBed} from '@angular/core/testing';

import {CheckoutComponent} from './checkout.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('CheckoutComponent', () => {
  let component: CheckoutComponent;
  let fixture: ComponentFixture<CheckoutComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(CheckoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ask for an address only after knowing there is none', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    const text = () => { fixture.detectChanges(); return fixture.nativeElement.textContent; };
    component.getAddressInUse();
    expect(text()).not.toContain('Bạn phải thêm địa chỉ');
    http.expectOne(r => r.url.includes('/get-address-in-use')).error(new ProgressEvent('error'));
    expect(text()).toContain('Không thể tải địa chỉ giao hàng');
    expect(text()).not.toContain('Bạn phải thêm địa chỉ');
    component.getAddressInUse();
    http.expectOne(r => r.url.includes('/get-address-in-use')).flush(null);
    expect(text()).toContain('Bạn phải thêm địa chỉ');
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fixture.nativeElement.querySelector('.alert .link-app').click();
    expect(String(navigate.calls.mostRecent().args[0])).toBe('/detailUser?tab=address&from=checkout');
  });

  it('should clear the old order error after removing a product', () => {
    const http = TestBed.inject(HttpTestingController);
    component.messageError = 'Không thể đặt quá số lượng sản phẩm';
    component.removeFromCart('1');
    http.expectOne(r => r.url.includes('/remove-from-cart')).flush(null);
    expect(component.messageError).toBeUndefined();
  });

  it('should not place an order when the cart exceeds the stock', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.idOrderProduct = '1';
    component.addressInUse = {id: '1'};
    component.orderProductDetailDTOS = [{quantity: '1', totalQuantity: '2', available: true}];
    component.updateStatus();
    http.expectNone(r => r.url.includes('/create-payment'));
    expect(component.isSubmitting).toBeFalse();
  });

  it('should ignore an older cart response that arrives late', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllOrderByUser();
    component.getAllOrderByUser();
    const [older, newer] = http.match(r => r.url.includes('/all-in-cart'));
    newer.flush({shoppingCartDetailDTOList: [{id: '2'}]});
    older.flush({shoppingCartDetailDTOList: [{id: '1'}, {id: '2'}]});
    expect(component.count).toBe(1);
  });

  it('should ask for an address when the server returns none or an empty one', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    for (const empty of [null, {id: null, address: null}]) {
      component.getAddressInUse();
      http.expectOne(r => r.url.includes('/get-address-in-use')).flush(empty);
      expect(component.addressLoaded).toBeTrue();
      expect(component.addressInUse == null).toBeTrue();
    }
  });

  it('should link to the orders when the order exists or may exist, but not for other errors', () => {
    const http = TestBed.inject(HttpTestingController);
    const link = () => {
      fixture.detectChanges();
      return Array.from<HTMLAnchorElement>(fixture.nativeElement.querySelectorAll('a'))
        .find(a => a.textContent?.includes('Xem đơn hàng'))?.getAttribute('href');
    };
    const submit = () => {
      http.match(() => true);
      component.idOrderProduct = '1';
      component.orderProductDetailDTOS = [{id: '1'}] as any;
      component.addressInUse = {id: '1'} as any;
      component.updateStatus();
      return http.expectOne(r => r.url.includes('/create-payment'));
    };
    submit().error(new ProgressEvent('error'));
    expect(component.messageError).toContain('có thể đã được tạo');
    expect(link()).toBe('/detailUser?tab=order');
    submit().flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    expect(link()).toBeUndefined();
    submit().flush({message: 'đã đặt'}, {status: 409, statusText: 'Conflict'});
    expect(component.messageError).toBe('đã đặt');
    expect(link()).toBe('/detailUser?tab=order');
  });

  it('should reload the address when the order is rejected', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.idOrderProduct = '1';
    component.orderProductDetailDTOS = [{id: '1'}] as any;
    component.addressInUse = {id: '1'} as any;
    component.updateStatus();
    http.expectOne(r => r.url.includes('/create-payment')).flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    http.expectOne(r => r.url.includes('/get-address-in-use')).flush({id: '2'});
    expect(component.addressInUse?.id).toBe('2');
    expect(component.messageError).toBe('x');
  });

  it('should keep the note of the same cart when coming back, until the order is placed', () => {
    const http = TestBed.inject(HttpTestingController);
    sessionStorage.removeItem('checkoutNote');
    const open = (idCart: string, typedBeforeLoad = '') => {
      const page = TestBed.createComponent(CheckoutComponent).componentInstance;
      page.idUser = '1';
      page.ngOnInit();
      if (typedBeforeLoad) page.noteControl.setValue(typedBeforeLoad);
      http.expectOne(r => r.url.includes('/all-in-cart')).flush({shoppingCartDetailDTOList: [{id: '1', idOrderProduct: idCart}]});
      http.expectOne(r => r.url.includes('/get-address-in-use')).flush({id: '1'});
      return page;
    };
    http.match(() => true);
    expect(open('7').noteControl.value).toBe('');
    open('7', 'gọi trước');
    expect(open('8').noteControl.value).toBe('');
    const page = open('7');
    expect(page.noteControl.value).toBe('gọi trước');
    page.noteControl.setValue('giao buổi sáng');
    expect(open('7').noteControl.value).toBe('giao buổi sáng');
    page.updateStatus();
    http.expectOne(r => r.url.includes('/create-payment')).flush({});
    expect(sessionStorage.getItem('checkoutNote')).toBeNull();
  });

  it('should say the cart is empty but keep the warning that the order may exist', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    const text = () => { fixture.detectChanges(); return fixture.nativeElement.querySelector('main').textContent; };
    expect(text()).not.toContain('đang trống'); // giỏ chưa tải xong
    component.idOrderProduct = '1';
    component.orderProductDetailDTOS = [{id: '1'}] as any;
    component.addressInUse = {id: '1'} as any;
    component.updateStatus();
    http.expectOne(r => r.url.includes('/create-payment')).error(new ProgressEvent('error'));
    http.expectOne(r => r.url.includes('/all-in-cart')).flush({});
    expect(text()).toContain('đang trống');
    expect(text()).toContain('đơn có thể đã được tạo');
    expect(text()).toContain('Xem đơn hàng');
    expect(text()).not.toContain('Thông tin đơn hàng');
  });
});
