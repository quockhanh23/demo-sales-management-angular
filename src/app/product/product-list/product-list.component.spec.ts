import {ComponentFixture, TestBed} from '@angular/core/testing';

import {ProductListComponent} from './product-list.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {getPreviousQueryParams, getPreviousUrl} from '../../shared/utils';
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

  it('should not offer an out of stock product to a guest', () => {
    component.idUser = null;
    TestBed.inject(HttpTestingController).expectOne(r => r.url.includes('/getAllProduct'))
      .flush({content: [{id: '1', outOfStock: true}, {id: '2', outOfStock: false}], page: {totalPages: 1}});
    fixture.detectChanges();
    const actions = fixture.nativeElement.querySelectorAll('.product-card-actions');
    expect(actions[0].textContent).toContain('Tạm hết hàng');
    expect(actions[0].textContent).not.toContain('Thêm vào giỏ');
    expect(actions[1].textContent).toContain('Thêm vào giỏ');
  });

  it('should show an error and a retry button when the server is unreachable', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/getAllProduct')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách sản phẩm');
    expect(fixture.nativeElement.textContent).toContain('Thử lại');
  });

  it('should keep the page and keyword in the URL and restore them', async () => {
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    http.expectOne(r => r.url.includes('/getAllProduct')).flush({content: [{id: '1'}], page: {totalPages: 3}});
    component.searchForm.patchValue({productName: ' lego '});
    component.search();
    http.expectOne(r => r.url.includes('productName=lego&stock=1&page=0')).flush({content: [{id: '1'}], page: {totalPages: 3}});
    component.nextPage();
    http.expectOne(r => r.url.includes('productName=lego&stock=1&page=1')).flush({content: [{id: '2'}], page: {totalPages: 3}});
    await fixture.whenStable();
    expect(router.url).toBe('/?page=2&productName=lego');
    expect(getPreviousUrl()).toBe('/');
    expect(getPreviousQueryParams()).toEqual({page: '2', productName: 'lego'});
    http.expectNone(r => r.url.includes('/getAllProduct'));

    await router.navigateByUrl('/?page=3&stock=0');
    http.expectOne(r => r.url.includes('productName=&stock=0&page=2'));
    await router.navigateByUrl('/');
    http.expectOne(r => r.url.includes('productName=&stock=1&page=0'));
    expect(component.currentPage).toBe(0);
  });

  it('should go to the last page when the current page no longer exists', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.getAllProduct(5, 8);
    http.expectOne(r => r.url.includes('page=5')).flush({content: [], page: {totalPages: 2}});
    http.expectOne(r => r.url.includes('page=1'));
    expect(component.currentPage).toBe(1);
  });

  it('should not apply a keyword that was typed but not searched when changing page', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/getAllProduct')).flush({content: [{id: '1'}], page: {totalPages: 3}});
    component.searchForm.patchValue({productName: 'lego'});
    component.nextPage();
    http.expectOne(r => r.url.includes('productName=&stock=1&page=1'));
    expect(component.currentPage).toBe(1);
    component.search();
    http.expectOne(r => r.url.includes('productName=lego&stock=1&page=0'));
  });

  it('should replace the URL of a missing page and not redirect after leaving', () => {
    const http = TestBed.inject(HttpTestingController);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    http.match(() => true);
    component.getAllProduct(5, 8);
    http.expectOne(r => r.url.includes('page=5')).flush({content: [], page: {totalPages: 2}});
    expect(navigate.calls.mostRecent().args[1]?.replaceUrl).toBeTrue();
    http.match(() => true);
    navigate.calls.reset();
    component.getAllProduct(7, 8);
    const late = http.expectOne(r => r.url.includes('page=7'));
    fixture.destroy();
    late.flush({content: [], page: {totalPages: 2}});
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should add a product once on double click but allow another product meanwhile', () => {
    const http = TestBed.inject(HttpTestingController);
    component.addToCart({id: '1'});
    component.addToCart({id: '1'});
    component.addToCart({id: '2'});
    const requests = http.match(r => r.url.includes('/add-to-cart'));
    expect(requests.map(r => r.request.body.id)).toEqual(['1', '2']);
    requests[0].flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    component.addToCart({id: '1'});
    http.expectOne(r => r.url.includes('/add-to-cart') && r.body.id == '1');
  });

  it('should filter by category, price and sort, and keep them in the URL', async () => {
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    http.expectOne(r => r.url.includes('/getAllProduct')).flush({content: [{id: '1'}], page: {totalPages: 3}});
    http.expectOne(r => r.url.includes('/get-all-category')).flush([{id: 7, content: 'Xe'}]);
    fixture.detectChanges();
    component.searchForm.patchValue({idCategory: '7', minPrice: '2000', maxPrice: '1000', sort: 'PRICE_ASC'});
    component.search();
    http.expectNone(r => r.url.includes('/getAllProduct'));
    component.searchForm.patchValue({maxPrice: '5000'});
    component.search();
    http.expectOne(r => r.url.endsWith('&idCategory=7&minPrice=2000&maxPrice=5000&sort=PRICE_ASC'))
      .flush({content: [{id: '1'}], page: {totalPages: 1}});
    await fixture.whenStable();
    expect(router.url).toBe('/?category=7&minPrice=2000&maxPrice=5000&sort=PRICE_ASC');
    component.clearFilter();
    http.expectOne(r => r.url.endsWith('productName=&stock=1&page=0&size=8&sort=NEWEST'));
    await fixture.whenStable();
    expect(router.url).toBe('/');

    await router.navigateByUrl('/?category=abc&minPrice=-1&maxPrice=9000&sort=x');
    http.expectOne(r => r.url.endsWith('size=8&maxPrice=9000&sort=NEWEST'));
    expect(component.searchForm.getRawValue().idCategory).toBe('');
  });
});
