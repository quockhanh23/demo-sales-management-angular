import {TestBed} from '@angular/core/testing';

import {HeaderComponent} from './header.component';
import {Router} from '@angular/router';
import {AuthService} from '../services/auth.service';
import {TEST_IMPORTS} from '../testing/test-imports';
import {setPreviousUrl} from '../shared/utils';
import {getPreviousUrl} from '../shared/utils';

describe('HeaderComponent', () => {
  it('should send the back button of the login page to the home page after logging out', async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    setPreviousUrl('/detailUser');
    TestBed.createComponent(HeaderComponent).componentInstance.logOut();
    expect(getPreviousUrl()).toBe('/');
  });

  it('should log in from the header back to the current page', async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    const router = TestBed.inject(Router);
    const header = TestBed.createComponent(HeaderComponent).componentInstance;
    localStorage.removeItem('id');
    expect(header.returnUrl).toBeNull();
    await router.navigateByUrl('/detailProduct/3');
    expect(header.returnUrl).toBe('/detailProduct/3');
    await router.navigateByUrl('/login?returnUrl=%2FdetailProduct%2F3');
    expect(header.returnUrl).toBe('/detailProduct/3');
  });

  it('should follow the login state without being recreated', async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    const auth = TestBed.inject(AuthService);
    auth.clear();
    const fixture = TestBed.createComponent(HeaderComponent);
    const text = () => { fixture.detectChanges(); return fixture.nativeElement.textContent; };
    expect(text()).toContain('Đăng nhập');
    auth.save({id: '1', username: 'an', role: 'ROLE_ADMIN'} as any);
    expect(text()).toContain('Quản trị');
    expect(text()).not.toContain('Đăng nhập');
    auth.clear();
    expect(text()).toContain('Đăng nhập');
    expect(text()).not.toContain('Quản trị');
  });

  it('should close the menu after choosing an item and allow opening it again', async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    TestBed.inject(AuthService).save({id: '1', username: 'an', role: 'ROLE_BUYER'} as any);
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const menu: HTMLElement = fixture.nativeElement.querySelector('.dropdown');
    const isClosed = () => { fixture.detectChanges(); return menu.classList.contains('closed'); };
    menu.querySelector<HTMLElement>('.dropdown-content')!.click();
    expect(isClosed()).toBeTrue();
    menu.dispatchEvent(new Event('mouseleave'));
    expect(isClosed()).toBeFalse();
    fixture.componentInstance.closeMenu();
    menu.querySelector('.user-chip')!.dispatchEvent(new Event('mousedown'));
    expect(isClosed()).toBeFalse();
    TestBed.inject(AuthService).clear();
  });
});
