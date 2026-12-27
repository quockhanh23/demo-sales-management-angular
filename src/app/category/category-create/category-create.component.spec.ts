import {ComponentFixture, TestBed} from '@angular/core/testing';

import {CategoryCreateComponent} from './category-create.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('CategoryCreateComponent', () => {
  let component: CategoryCreateComponent;
  let fixture: ComponentFixture<CategoryCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(CategoryCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should edit a category in the table and keep the text when saving fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/get-all-category')).flush([{id: 1, content: 'A'}, {id: 2, content: 'B'}]);
    component.startEdit(component.categories![1]);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('tbody input');
    expect(input.value).toBe('B');
    input.value = 'A';
    input.dispatchEvent(new Event('input'));
    component.updateCategory();
    component.updateCategory();
    const request = http.expectOne(r => r.url.includes('/update-category?idCategory=2&'));
    expect(request.request.body).toEqual({content: 'A'});
    request.flush({message: 'Danh mục này đã tồn tại'}, {status: 400, statusText: 'Bad Request'});
    expect(component.editingId as any).toBe(2);
    expect(component.editContent.value).toBe('A');
    component.updateCategory();
    http.expectOne(r => r.url.includes('/update-category')).flush(null);
    http.expectOne(r => r.url.includes('/get-all-category'));
    expect(component.editingId).toBeUndefined();
  });

  it('should delete a category only after confirming', () => {
    const http = TestBed.inject(HttpTestingController);
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    component.deleteCategory({id: '2', content: 'B'});
    http.expectNone(r => r.url.includes('/delete-category'));
    confirmSpy.and.returnValue(true);
    component.deleteCategory({id: '2', content: 'B'});
    http.expectOne(r => r.url.includes('/delete-category?idCategory=2&')).flush(null);
    expect(component.isChanging).toBeFalse();
  });

  it('should show an error instead of an empty list when loading fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/get-all-category')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách loại sản phẩm');
    expect(fixture.nativeElement.textContent).not.toContain('Chưa có loại sản phẩm nào');
  });
});
