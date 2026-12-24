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

  it('should reject images larger than 1MB without uploading', () => {
    const file = new File([new Uint8Array(1024 * 1024 + 1)], 'big.png');
    component.selectFile({target: {files: {item: () => file}, value: 'big.png'}});
    TestBed.inject(HttpTestingController).expectNone(r => r.url.includes('/uploadInProject'));
    expect(component.uploadError).toContain('1MB');
  });
});
