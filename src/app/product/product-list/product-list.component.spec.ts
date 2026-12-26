import {ComponentFixture, TestBed} from '@angular/core/testing';

import {ProductListComponent} from './product-list.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('ProductListComponent', () => {
  let component: ProductListComponent;
  let fixture: ComponentFixture<ProductListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ignore a slow response of an older search', () => {
    const http = TestBed.inject(HttpTestingController);
    const first = http.expectOne(r => r.url.includes('/getAllProduct'));
    component.searchForm.patchValue({productName: 'new'});
    component.search();
    http.expectOne(r => r.url.includes('productName=new')).flush({content: [{id: '2'}]});
    first.flush({content: [{id: '1'}]});
    expect(component.products).toEqual([{id: '2'}]);
  });

  it('should show an error and a retry button when the server is unreachable', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/getAllProduct')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách sản phẩm');
    expect(fixture.nativeElement.textContent).toContain('Thử lại');
  });
});
