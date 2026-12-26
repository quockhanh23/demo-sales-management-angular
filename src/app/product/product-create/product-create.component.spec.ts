import {ComponentFixture, TestBed} from '@angular/core/testing';

import {ProductCreateComponent} from './product-create.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('ProductCreateComponent', () => {
  let component: ProductCreateComponent;
  let fixture: ComponentFixture<ProductCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should keep the uploaded image and not report success when creating fails', () => {
    const http = TestBed.inject(HttpTestingController);
    component.fileDetail = 'E:/app/src/main/resources/static/images/a.png' as any;
    component.createProduct();
    http.expectOne(r => r.url.includes('/create-product'))
      .flush({message: 'Lỗi'}, {status: 400, statusText: 'Bad Request'});
    expect(component.created).toBeFalse();
    expect(component.fileDetail).toBeDefined();
    expect(component.messageCreateError).toBe('Lỗi');
  });

  it('should create only one product on double click and allow retry after an error', () => {
    const http = TestBed.inject(HttpTestingController);
    component.createProduct();
    component.createProduct();
    http.expectOne(r => r.url.includes('/create-product'))
      .flush({message: 'Lỗi'}, {status: 400, statusText: 'Bad Request'});
    component.createProduct();
    http.expectOne(r => r.url.includes('/create-product'));
    expect(component.isSubmitting).toBeTrue();
  });

  it('should reject images larger than 1MB without uploading', () => {
    const file = new File([new Uint8Array(1024 * 1024 + 1)], 'big.png');
    component.selectFile({target: {files: {item: () => file}, value: 'big.png'}});
    TestBed.inject(HttpTestingController).expectNone(r => r.url.includes('/uploadInProject'));
    expect(component.uploadError).toContain('1MB');
  });

  it('should only accept a positive integer quantity', () => {
    const quantity = component.productForm.get('quantity')!;
    for (const [value, valid] of [['', false], [0, false], [1.9, false], [-1, false], [1, true]] as [any, boolean][]) {
      quantity.setValue(value);
      expect(quantity.valid).withContext(String(value)).toBe(valid);
    }
  });

  it('should keep at most 12 digits in the price', () => {
    const price = component.productForm.get('price')!;
    price.setValue('12345678901234567890');
    component.formatPrice();
    expect(price.value).toBe('123,456,789,012');
  });

  it('should show an error when the categories cannot be loaded', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllCategory();
    http.expectOne(r => r.url.includes('/get-all-category')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách thể loại');
  });
});
