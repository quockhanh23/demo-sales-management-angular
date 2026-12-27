import {ComponentFixture, TestBed} from '@angular/core/testing';

import {AdminControlComponent} from './admin-control.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {getUserListQueryParams} from '../../shared/utils';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('AdminControlComponent', () => {
  let component: AdminControlComponent;
  let fixture: ComponentFixture<AdminControlComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(AdminControlComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should ask before locking an account but not before unlocking it', () => {
    const http = TestBed.inject(HttpTestingController);
    const confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    component.changeUserStatus({id: '2', username: 'an'}, 'BANED');
    http.expectNone(r => r.url.includes('/user-action'));
    component.changeUserStatus({id: '2', username: 'an'}, 'ACTIVE');
    http.expectOne(r => r.url.includes('type=ACTIVE'));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
  });

  it('should not touch the URL when the account is locked after leaving the page', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    spyOn(window, 'confirm').and.returnValue(true);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component.changeUserStatus({id: '2', username: 'an'}, 'BANED');
    const request = http.expectOne(r => r.url.includes('type=BANED'));
    fixture.destroy();
    request.flush(null);
    expect(navigate).not.toHaveBeenCalled();
    http.expectNone(r => r.url.includes('/get-all-user'));
  });

  it('should number users across pages and ignore an older page that arrives late', () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    const page = (n: number, username: string) =>
      ({content: [{id: username, username}], page: {size: 10, number: n, totalElements: 12, totalPages: 2}});
    component.getAllUser(0);
    component.getAllUser(1);
    http.expectOne(r => r.url.includes('page=1&')).flush(page(1, 'late'));
    http.expectOne(r => r.url.includes('page=0&')).flush(page(0, 'old'));
    fixture.detectChanges();
    expect(component.userDTOS?.[0].username).toBe('late');
    expect(fixture.nativeElement.querySelector('tbody td').textContent).toBe('11');
    expect(fixture.nativeElement.textContent).toContain('12 người dùng');
    expect(fixture.nativeElement.textContent).toContain('Trang 2 / 2');
  });

  it('should search with the filter in the URL and link to the orders of a user', async () => {
    const http = TestBed.inject(HttpTestingController);
    http.match(() => true);
    component.searchForm.setValue({keyword: ' a&b ', status: 'BANED'});
    component.search();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?keyword=a%26b&status=BANED');
    expect(getUserListQueryParams()).toEqual({keyword: 'a&b', status: 'BANED'});
    http.expectOne(r => r.url.includes('keyword=a%26b&status=BANED'))
      .flush({content: [{id: '5', username: 'an'}], page: {size: 10, number: 0, totalElements: 1, totalPages: 1}});
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody a').getAttribute('href')).toBe('/managementOrder?idCustomer=5');
  });
});
