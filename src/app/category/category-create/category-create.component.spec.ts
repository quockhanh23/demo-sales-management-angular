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

  it('should show an error instead of an empty list when loading fails', () => {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(r => r.url.includes('/get-all-category')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Không thể tải danh sách loại sản phẩm');
    expect(fixture.nativeElement.textContent).not.toContain('Chưa có loại sản phẩm nào');
  });
});
