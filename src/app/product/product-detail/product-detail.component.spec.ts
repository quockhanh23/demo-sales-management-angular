import {Router} from '@angular/router';
import {ComponentFixture, TestBed} from '@angular/core/testing';

import {ProductDetailComponent} from './product-detail.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {ActivatedRoute, convertToParamMap} from '@angular/router';
import {Subject} from 'rxjs';
import {TEST_IMPORTS} from '../../testing/test-imports';
import {ToastService} from '../../services/toast.service';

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

  it('should offer a retry instead of saying the product was deleted when the network fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('đã bị xóa');
    fixture.nativeElement.querySelector('.empty-state button').click();
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 50});
    fixture.detectChanges();
    expect(component.messageLoadError).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain('Chi tiết sản phẩm');
  });

  it('should add to the cart once on double click', () => {
    const http = TestBed.inject(HttpTestingController);
    component.addToCart();
    component.addToCart();
    http.expectOne(r => r.url.includes('/add-to-cart')).flush(null);
    component.addToCart();
    http.expectOne(r => r.url.includes('/add-to-cart'));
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

  it('should let the user change a saved rating and restore it when rejected', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.idProduct = '1';
    component.starCounts = [0, 0, 0, 0, 0, 1];
    component.getAllStarByProductAndUser();
    http.expectOne(r => r.url.includes('/get-star-by-user')).flush({numberOfRate: '5'});
    expect(component.selected).toBe(5);
    expect(component.canSubmitRating).toBeFalse();
    component.getStarValue(3);
    expect(component.canSubmitRating).toBeTrue();
    component.createStar();
    http.expectOne(r => r.url.includes('/create-star')).flush(null);
    expect(component.starCounts).toEqual([0, 0, 0, 1, 0, 0]);
    component.getStarValue(1);
    component.createStar();
    http.expectOne(r => r.url.includes('/create-star')).flush(null, {status: 400, statusText: 'Bad Request'});
    expect(component.selected).toBe(3);
  });

  it('should record the rating that was sent even if another star is picked while waiting', () => {
    const http = TestBed.inject(HttpTestingController);
    component.starCounts = [0, 0, 0, 0, 0, 0];
    component.getStarValue(5);
    component.createStar();
    component.getStarValue(3);
    http.expectOne(r => r.url.includes('/create-star') && r.url.endsWith('type=5')).flush(null);
    expect(component.rating).toBe('5');
    expect(component.starCounts).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('should reject an image over 1MB without uploading it', () => {
    const http = TestBed.inject(HttpTestingController);
    const toast = spyOn(TestBed.inject(ToastService), 'error');
    const big = new File([new Uint8Array(1024 * 1024 + 1)], 'a.png');
    component.selectFile({target: {files: {item: () => big}, value: 'a.png'}});
    http.expectNone(r => r.url.includes('/uploadInProject'));
    expect(component.uploading).toBeFalse();
    expect(toast.calls.mostRecent().args[0]).toContain('1MB');
  });

  it('should hide the add to cart button of an inactive product', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    const detail = http.expectOne(r => r.url.includes('/detailProduct'));
    detail.flush({productName: 'A', price: '1000', quantity: 5, outOfStock: false, status: 'INACTIVE'});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ngừng bán');
    expect(fixture.nativeElement.textContent).not.toContain('Thêm vào giỏ hàng');
  });

  it('should not say there are no comments when loading them fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 5});
    http.expectOne(r => r.url.includes('/get-comment-by-product')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải bình luận');
    expect(fixture.nativeElement.textContent).not.toContain('Chưa có bình luận nào');
  });

  it('should page comments, go back to the first page after posting and leave a page that became empty', () => {
    const http = TestBed.inject(HttpTestingController);
    const page = (n: number, totalPages: number, ids: string[]) =>
      ({content: ids.map(id => ({id})), page: {size: 10, number: n, totalElements: 11, totalPages}});
    const request = (n: number) => http.expectOne(r => r.url.includes('/get-comment-by-product') && r.url.includes(`page=${n}&`));
    request(0).flush(page(0, 2, ['11']));
    expect(component.commentTotal).toBe(11);
    component.getAllCommentByProduct(1);
    request(1).flush(page(1, 1, []));
    request(0).flush(page(0, 1, ['11']));
    expect(component.commentPage).toBe(0);
    component.commentPage = 1;
    component.commentForm.setValue({content: 'Đẹp'});
    component.createComment();
    http.expectOne(r => r.url.includes('/api/comments/create')).flush(null);
    request(0).flush(page(0, 2, ['12']));
    expect(component.commentPage).toBe(0);
  });

  it('should stay on the shown comment page when the next one fails and retry the failed page', () => {
    const http = TestBed.inject(HttpTestingController);
    const page = (n: number, id: string) =>
      ({content: [{id}], page: {size: 10, number: n, totalElements: 11, totalPages: 2}});
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 5});
    http.expectOne(r => r.url.includes('/get-comment-by-product')).flush(page(0, '11'));
    component.getAllCommentByProduct(1);
    http.expectOne(r => r.url.includes('page=1&')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.commentPage).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Trang 1 / 2');
    const retry = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Thử lại'));
    retry?.click();
    http.expectOne(r => r.url.includes('page=1&')).flush(page(1, '1'));
    expect(component.commentPage).toBe(1);
    expect(component.commentsLoadError).toBeUndefined();
  });

  it('should let only the admin delete comments of other users, after confirming', () => {
    const http = TestBed.inject(HttpTestingController);
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 5});
    http.expectOne(r => r.url.includes('/get-comment-by-product')).flush({
      content: [{id: '1', content: 'x', user: {id: '99', username: 'u99'}}],
      page: {size: 10, number: 0, totalElements: 1, totalPages: 1}
    });
    component.idUser = '1';
    component.isAdmin = false;
    const button = (): HTMLButtonElement | null => {
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.comment-delete');
    };
    expect(button()).toBeNull();
    component.isAdmin = true;
    button()?.click();
    expect(confirmSpy).toHaveBeenCalledOnceWith('Xóa bình luận của u99?');
    http.expectNone(r => r.url.includes('/api/comments/delete'));
    confirmSpy.and.returnValue(true);
    button()?.click();
    http.expectOne(r => r.url.includes('/api/comments/delete')).flush(null);
  });

  it('should let the admin hide, reopen and delete the product', () => {
    const http = TestBed.inject(HttpTestingController);
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(true);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const text = () => {
      fixture.detectChanges();
      return fixture.nativeElement.textContent;
    };
    component.isAdmin = true;
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1000', quantity: 5, status: 'ACTIVE'});
    expect(text()).toContain('Ẩn sản phẩm');
    component.changeProductStatus('INACTIVE');
    component.changeProductStatus('INACTIVE');
    http.expectOne(r => r.url.includes('/update-status-product') && r.url.endsWith('status=INACTIVE')).flush({});
    expect(text()).toContain('Mở bán lại');
    expect(text()).toContain('Ngừng bán');
    component.changeProductStatus('ACTIVE');
    http.expectOne(r => r.url.endsWith('status=ACTIVE')).flush({});
    expect(text()).toContain('Ẩn sản phẩm');
    confirmSpy.and.returnValue(false);
    component.deleteProduct();
    http.expectNone(r => r.url.includes('/delete-product'));
    confirmSpy.and.returnValue(true);
    component.deleteProduct();
    http.expectOne(r => r.url.includes('/delete-product')).flush(null);
    expect(navigate).toHaveBeenCalled();
  });

  it('should show the current category when editing and send it only when changed', async () => {
    const http = TestBed.inject(HttpTestingController);
    component.isAdmin = true;
    http.expectOne(r => r.url.includes('/detailProduct'))
      .flush({productName: 'A', price: '1000', quantity: 5, idCategory: 2});
    component.openUpdateForm();
    fixture.detectChanges();
    http.expectOne(r => r.url.includes('/get-all-category')).flush([{id: 1, content: 'C1'}, {id: 2, content: 'C2'}]);
    fixture.detectChanges();
    await fixture.whenStable();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#category');
    expect(select.selectedOptions[0].textContent).toBe('C2');
    component.updateProduct();
    const unchanged = http.expectOne(r => r.url.includes('/update-product'));
    expect(unchanged.request.body.idCategory).toBeUndefined();
    unchanged.flush({message: 'x'}, {status: 400, statusText: 'Bad Request'});
    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));
    component.updateProduct();
    expect(http.expectOne(r => r.url.includes('/update-product')).request.body.idCategory).toBe('1');
  });

  it('should send one delete request on double click and remove the comment at once', () => {
    const http = TestBed.inject(HttpTestingController);
    component.comments = [{id: '1'}, {id: '2'}] as any;
    component.deleteComment('1');
    component.deleteComment('1');
    http.expectOne(r => r.url.includes('/api/comments/delete')).flush(null);
    expect(component.comments?.map(c => c.id)).toEqual(['2']);
    expect(component.isDeletingComment).toBeFalse();
  });

  it('should ask guests to log in and mark out of stock products', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = null;
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1', quantity: 5, outOfStock: false});
    fixture.detectChanges();
    const text = () => fixture.nativeElement.textContent;
    expect(text()).toContain('Đăng nhập để mua hàng');
    expect(text()).toContain('Đăng nhập để đánh giá');
    expect(fixture.nativeElement.querySelector('textarea')).toBeNull();
    component.product = {quantity: 0, outOfStock: true};
    fixture.detectChanges();
    expect(text()).toContain('Hết hàng');
    expect(text()).not.toContain('Đăng nhập để mua hàng');
  });

  it('should not show zero ratings when loading them fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({productName: 'A', price: '1', quantity: 5});
    http.expectOne(r => r.url.includes('/get-star-count')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải đánh giá');
    expect(fixture.nativeElement.textContent).not.toContain('0 đánh giá');
    component.loadStars();
    http.expectOne(r => r.url.includes('/get-star-count')).flush([{star: '4', count: 7}]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('7 đánh giá');
  });

  it('should show other products of the same category', () => {
    const http = TestBed.inject(HttpTestingController);
    component.idProduct = '1';
    http.expectOne(r => r.url.includes('/detailProduct')).flush({id: 1, productName: 'A', price: '1000', idCategory: 7});
    http.expectOne(r => r.url.includes('/getAllProduct') && r.url.endsWith('size=5&idCategory=7'))
      .flush({content: [1, 2, 3, 4, 5].map(id => ({id, productName: 'SP' + id}))});
    fixture.detectChanges();
    const names = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.related .product-card-name'));
    expect(names.map(n => n.textContent)).toEqual(['SP2', 'SP3', 'SP4', 'SP5']);
  });

  it('should ignore a slow response of the previous product', () => {
    const http = TestBed.inject(HttpTestingController);
    const params = new Subject<any>();
    spyOnProperty(TestBed.inject(ActivatedRoute), 'paramMap').and.returnValue(params);
    component.ngOnInit();
    http.match(() => true);
    params.next(convertToParamMap({id: '1'}));
    const first = http.expectOne(r => r.url.endsWith('/detailProduct?idProduct=1'));
    params.next(convertToParamMap({id: '2'}));
    expect(first.cancelled).toBeTrue();
    http.expectOne(r => r.url.endsWith('/detailProduct?idProduct=2')).flush({id: 2, productName: 'B'});
    expect(component.product?.productName).toBe('B');
  });

  it('should put the product name in the browser tab, but not after leaving the page', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/detailProduct')).flush({id: 1, productName: 'Gấu bông'});
    expect(document.title).toBe('Gấu bông | Cửa hàng đồ chơi');
    component.detailProduct();
    const late = http.expectOne(r => r.url.includes('/detailProduct'));
    fixture.destroy();
    expect(late.cancelled).toBeTrue();
  });

  describe('after switching to another product', () => {
    let http: HttpTestingController;
    let open: (id: string) => void;

    beforeEach(() => {
      http = TestBed.inject(HttpTestingController);
      spyOn(window, 'confirm').and.returnValue(true);
      const params = new Subject<any>();
      spyOnProperty(TestBed.inject(ActivatedRoute), 'paramMap').and.returnValue(params);
      component.ngOnInit();
      open = id => {
        params.next(convertToParamMap({id}));
        http.expectOne(r => r.url.endsWith('/detailProduct?idProduct=' + id))
          .flush({id, productName: 'SP' + id, price: '1', quantity: 1, status: 'ACTIVE'});
      };
      open('1');
    });

    it('should not apply a finished hide or delete to the new product', () => {
      const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      component.changeProductStatus('INACTIVE');
      const hide = http.expectOne(r => r.url.includes('/update-status-product'));
      open('2');
      hide.flush(null);
      expect(component.product?.status).toBe('ACTIVE');
      component.deleteProduct();
      const remove = http.expectOne(r => r.method == 'DELETE');
      open('3');
      remove.flush(null);
      expect(navigate).not.toHaveBeenCalled();
      expect(component.isChangingProduct).toBeFalse();
    });

    it('should keep the edit form and the comment being typed', () => {
      component.openUpdateForm();
      component.updateProduct();
      const update = http.expectOne(r => r.url.includes('/update-product'));
      component.commentForm.setValue({content: 'cũ'});
      component.createComment();
      const comment = http.expectOne(r => r.url.includes('/comments/create'));
      open('2');
      component.openUpdateForm();
      component.commentForm.setValue({content: 'đang gõ'});
      update.flush(null);
      comment.flush(null);
      expect(component.checkUpdateProduct).toBeTrue();
      expect(component.commentForm.value.content).toBe('đang gõ');
    });

    it('should not show stars or a comment error of the previous product', () => {
      component.starCounts = [0, 0, 0, 0, 0, 9];
      component.commentsLoadError = 'lỗi';
      open('2');
      expect(component.starCounts[5]).toBe(0);
      expect(component.commentsLoadError).toBeUndefined();
    });
  });
});
