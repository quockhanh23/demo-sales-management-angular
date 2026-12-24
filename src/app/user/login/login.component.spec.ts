import {TestBed} from '@angular/core/testing';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';

import {LoginComponent} from './login.component';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('LoginComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
  });
  afterEach(() => localStorage.clear());

  it('should navigate only after id and role are stored', () => {
    const component = TestBed.createComponent(LoginComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component.userForm.setValue({username: 'a&b', password: '123456'});

    component.login();
    http.expectOne(r => r.url.endsWith('/login')).flush(null);
    expect(navigate).not.toHaveBeenCalled();

    http.expectOne(r => r.url.endsWith('/findByUserName?username=a%26b')).flush({id: 5, role: 'ROLE_BUYER'});
    expect(localStorage.getItem('id')).toBe('5');
    expect(localStorage.getItem('role')).toBe('ROLE_BUYER');
    expect(navigate).toHaveBeenCalledOnceWith(['/']);
  });
});
