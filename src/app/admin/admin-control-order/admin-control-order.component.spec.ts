import {ComponentFixture, TestBed} from '@angular/core/testing';

import {AdminControlOrderComponent} from './admin-control-order.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {getPreviousQueryParams, getPreviousUrl} from '../../shared/utils';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('AdminControlOrderComponent', () => {
  let component: AdminControlOrderComponent;
  let fixture: ComponentFixture<AdminControlOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminControlOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should keep the status filter in the URL and offer a retry when loading fails', async () => {
    const http = TestBed.inject(HttpTestingController);
    component.idUser = '1';
    component.ngOnInit();
    http.match(() => true);
    component.getAllOrderPayment('ORDER_CONFIRM');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?status=ORDER_CONFIRM');
    expect(getPreviousUrl()).toBe('/managementOrder');
    expect(getPreviousQueryParams()).toEqual({status: 'ORDER_CONFIRM'});
    http.expectOne(r => r.url.includes('/get-all-payment')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Thử lại');
  });
});
