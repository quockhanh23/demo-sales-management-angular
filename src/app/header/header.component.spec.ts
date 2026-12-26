import {TestBed} from '@angular/core/testing';

import {HeaderComponent} from './header.component';
import {Router} from '@angular/router';
import {TEST_IMPORTS} from '../testing/test-imports';
import {environment} from '../../environments/environment';
import {getPreviousUrl} from '../shared/utils';

describe('HeaderComponent', () => {
  it('should send the back button of the login page to the home page after logging out', async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    environment.previousUrl = '/detailUser';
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
});
