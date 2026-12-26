import {ComponentFixture, TestBed} from '@angular/core/testing';

import {ProductDetailComponent} from './product-detail.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('ProductDetailComponent', () => {
  let component: ProductDetailComponent;
  let fixture: ComponentFixture<ProductDetailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should clear the selected star when the rating is rejected', () => {
    const http = TestBed.inject(HttpTestingController);
    component.selected = 5;
    component.createStar();
    http.expectOne(r => r.url.includes('/create-star'))
      .flush({message: 'Chưa nhận hàng'}, {status: 400, statusText: 'Bad Request'});
    expect(component.selected).toBe(-1);
    expect(component.check).toBeFalse();
  });

  it('should send the quantity seen when the form was opened and ignore a double submit', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 50});
    component.productForm.patchValue({productName: 'B'});
    component.updateProduct();
    component.updateProduct();
    const req = http.expectOne(r => r.url.includes('/update-product'));
    expect(req.request.body.quantity).toBe(50);
    expect(req.request.body.originalQuantity).toBe(50);
  });

  it('should not update when the quantity is empty or not an integer', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 50});
    for (const quantity of [null, 1.5, -1]) {
      component.productForm.patchValue({quantity});
      component.updateProduct();
    }
    http.expectNone(r => r.url.includes('/update-product'));
    expect(component.isUpdating).toBeFalse();
  });

  it('should show a message instead of an empty page when the product does not exist', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct'))
      .flush({message: 'Không tìm thấy sản phẩm'}, {status: 400, statusText: 'Bad Request'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không tìm thấy sản phẩm');
    expect(fixture.nativeElement.querySelector('textarea')).toBeNull();
  });

  it('should discard typed values and the uploaded image when editing is cancelled', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 50});
    const select = () => component.selectFile({target: {files: {item: () => new File(['x'], 'a.png')}, value: ''}});
    component.openUpdateForm();
    component.productForm.patchValue({productName: 'B'});
    select();
    http.expectOne(r => r.url.includes('/uploadInProject')).flush('"src/a.png"');
    expect(component.fileDetail).toBeDefined();
    component.closeUpdateForm();
    expect(component.fileDetail).toBeUndefined();
    expect(component.productForm.value.productName).toBe('A');
    // Ảnh tải xong sau khi đã huỷ thì bỏ qua
    select();
    const late = http.expectOne(r => r.url.includes('/uploadInProject'));
    component.closeUpdateForm();
    late.flush('"src/b.png"');
    expect(component.fileDetail).toBeUndefined();
  });

  it('should send only one comment and one rating on double click', () => {
    const http = TestBed.inject(HttpTestingController);
    component.commentForm.setValue({content: 'Đẹp'});
    component.createComment();
    component.createComment();
    component.selected = 5;
    component.createStar();
    component.createStar();
    http.expectOne(r => r.url.includes('/api/comments/create'));
    http.expectOne(r => r.url.includes('/create-star'));
    expect(component.isRating).toBeTrue();
  });

  it('should not update when the price is not a plain integer', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 50});
    expect(component.productForm.valid).toBeTrue();
    for (const price of [null, 1e300, -1, 1.5, 1e12]) {
      component.productForm.patchValue({price});
      component.updateProduct();
    }
    http.expectNone(r => r.url.includes('/update-product'));
  });
});
