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
});
