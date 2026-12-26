import {TestBed} from '@angular/core/testing';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';

import {LoginComponent} from './login.component';
import {getLoginBackUrl, getReturnUrl} from '../../shared/utils';
import {environment} from '../../../environments/environment';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('LoginComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    environment.previousUrl = '';
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
  });
  afterEach(() => localStorage.clear());

  it('should only return to pages inside the app', () => {
    expect(getReturnUrl('/detailProduct/3')).toBe('/detailProduct/3');
    for (const url of [null, '', '//evil.com', 'https://evil.com']) expect(getReturnUrl(url)).toBe('/');
  });

  it('should go back to the public page the guest came from', () => {
    expect(getLoginBackUrl('/detailProduct/3')).toBe('/detailProduct/3');
    expect(getLoginBackUrl('/?page=2')).toBe('/?page=2');
    // Trang cần đăng nhập thì không quay lại, nếu không sẽ bị đưa về trang đăng nhập
    for (const url of [null, '/checkout', '//evil.com']) expect(getLoginBackUrl(url)).toBe('/');
  });

  it('should ask guests to log in before opening an admin page', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/managementOrder');
    expect(router.url).toBe('/login?returnUrl=%2FmanagementOrder');
    localStorage.setItem('id', '5');
    localStorage.setItem('role', 'ROLE_BUYER');
    await router.navigateByUrl('/managementOrder');
    expect(router.url).toBe('/');
  });

  it('should ask for login with a return url and keep logged in users out of the login page', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/checkout');
    expect(router.url).toBe('/login?returnUrl=%2Fcheckout');
    localStorage.setItem('id', '5');
    await router.navigateByUrl('/register');
    expect(router.url).toBe('/');
  });

  it('should navigate only after id and role are stored', () => {
    const component = TestBed.createComponent(LoginComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    component.userForm.setValue({username: 'a&b', password: '123456'});

    component.login();
    http.expectOne(r => r.url.endsWith('/login')).flush(null);
    expect(navigate).not.toHaveBeenCalled();

    http.expectOne(r => r.url.endsWith('/findByUserName?username=a%26b')).flush({id: 5, role: 'ROLE_BUYER'});
    expect(localStorage.getItem('id')).toBe('5');
    expect(localStorage.getItem('role')).toBe('ROLE_BUYER');
    expect(navigate).toHaveBeenCalledOnceWith('/', {replaceUrl: true});
  });
});
