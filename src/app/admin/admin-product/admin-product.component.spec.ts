import {ComponentFixture, TestBed} from '@angular/core/testing';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';

import {AdminProductComponent} from './admin-product.component';
import {getPreviousQueryParams, getPreviousUrl} from '../../shared/utils';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('AdminProductComponent', () => {
  let component: AdminProductComponent;
  let fixture: ComponentFixture<AdminProductComponent>;
  let http: HttpTestingController;
  const loadList = (products: any[], totalPages = 1) => {
    http.expectOne(r => r.url.includes('/get-admin-product'))
      .flush({content: products, page: {size: 10, number: 0, totalElements: products.length, totalPages}});
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    fixture = TestBed.createComponent(AdminProductComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('should label low and out of stock products', () => {
    loadList([{id: '1', quantity: 0, status: 'ACTIVE'}, {id: '2', quantity: 5, status: 'ACTIVE'}, {id: '3', quantity: 6, status: 'INACTIVE'}]);
    const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    const labels = rows.map(row => Array.from(row.querySelectorAll('.app-badge')).map(b => b.textContent));
    expect(labels).toEqual([['Đang bán', 'Hết hàng'], ['Đang bán', 'Sắp hết hàng'], ['Đã ẩn']]);
  });

  it('should save price and quantity once with the quantity seen when editing started', () => {
    loadList([{id: '7', productName: 'Xe', price: '1,500', quantity: 2, status: 'ACTIVE'}]);
    component.startEdit(component.products![0]);
    fixture.detectChanges();
    expect(component.editForm.value.price).toBe('1500');
    component.editForm.setValue({price: 'abc', quantity: 3});
    component.saveEdit();
    http.expectNone(r => r.method == 'PUT');
    component.editForm.setValue({price: '2000', quantity: 3});
    component.saveEdit();
    component.saveEdit();
    const request = http.expectOne(r => r.method == 'PUT' && r.url.includes('/update-price-quantity?idProduct=7&'));
    expect(request.request.body).toEqual({price: '2000', quantity: 3, originalQuantity: 2});
    request.flush(null);
    loadList([]);
    expect(component.editing).toBeUndefined();
  });

  it('should reload when the server refuses, and ask before deleting', () => {
    loadList([{id: '7', productName: 'Xe'}]);
    component.changeStatus({id: '7'}, 'INACTIVE');
    http.expectOne(r => r.url.endsWith('status=INACTIVE')).flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    loadList([{id: '7', productName: 'Xe'}]);
    spyOn(window, 'confirm').and.returnValue(false);
    component.deleteProduct({id: '7'});
    http.expectNone(r => r.url.includes('/delete-product'));
  });

  it('should keep the filter in the URL and not reload after leaving the page', async () => {
    http.match(() => true);
    component.showProducts('LOW_STOCK', 'xe', 1);
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?filter=LOW_STOCK&keyword=xe&page=2');
    expect(getPreviousUrl()).toBe('/managementProduct');
    expect(getPreviousQueryParams()).toEqual({filter: 'LOW_STOCK', keyword: 'xe', page: '2'});
    http.match(() => true);
    component.changeStatus({id: '7'}, 'ACTIVE');
    fixture.destroy();
    http.expectOne(r => r.url.endsWith('status=ACTIVE')).flush({});
    http.expectNone(r => r.url.includes('/get-admin-product'));
  });

  it('should go back to the dashboard when opened from it, even after changing the filter', async () => {
    const back = () => {
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.btn-back').getAttribute('href');
    };
    expect(back()).toBe('/');
    await fixture.ngZone!.run(() => TestBed.inject(Router).navigate([], {queryParams: {from: 'dashboard'}}));
    expect(back()).toBe('/dashboard');
    component.keywordControl.setValue('xe');
    component.search();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?keyword=xe&from=dashboard');
    expect(getPreviousQueryParams()['from']).toBe('dashboard');
    await fixture.ngZone!.run(() => TestBed.inject(Router).navigate([], {queryParams: {}}));
    expect(back()).toBe('/');
    http.match(() => true);
  });
});
