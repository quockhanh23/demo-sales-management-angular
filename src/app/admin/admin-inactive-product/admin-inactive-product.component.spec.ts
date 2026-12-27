import {ComponentFixture, TestBed} from '@angular/core/testing';

import {AdminInactiveProductComponent} from './admin-inactive-product.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('AdminInactiveProductComponent', () => {
  let component: AdminInactiveProductComponent;
  let fixture: ComponentFixture<AdminInactiveProductComponent>;
  let http: HttpTestingController;
  const loadList = (products: any[]) => {
    http.expectOne(r => r.url.includes('/get-inactive-product')).flush(products);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminInactiveProductComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('should reopen a hidden product once on double click and reload the list', () => {
    loadList([{id: '7', productName: 'Xe', price: '1000', quantity: 2}]);
    expect(fixture.nativeElement.textContent).toContain('Xe');
    component.reopen({id: '7'});
    component.reopen({id: '7'});
    http.expectOne(r => r.url.includes('/update-status-product?idProduct=7&') && r.url.endsWith('status=ACTIVE')).flush({});
    loadList([]);
    expect(fixture.nativeElement.textContent).toContain('Không có sản phẩm nào đang ẩn');
  });

  it('should delete only after confirming and reload when the server refuses', () => {
    loadList([{id: '7', productName: 'Xe'}]);
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    component.deleteProduct({id: '7'});
    http.expectNone(r => r.url.includes('/delete-product'));
    confirmSpy.and.returnValue(true);
    component.deleteProduct({id: '7'});
    http.expectOne(r => r.url.includes('/delete-product?idProduct=7&'))
      .flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    loadList([]);
    expect(component.isChanging).toBeFalse();
  });

  it('should show an error with a retry button when loading fails', () => {
    http.expectOne(r => r.url.includes('/get-inactive-product')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách sản phẩm đã ẩn');
    expect(fixture.nativeElement.textContent).toContain('Thử lại');
  });
});
