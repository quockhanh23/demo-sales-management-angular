import {ComponentFixture, TestBed} from '@angular/core/testing';

import {UserForgotPasswordComponent} from './user-forgot-password.component';
import {HttpTestingController} from '@angular/common/http/testing';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('UserForgotPasswordComponent', () => {
  let component: UserForgotPasswordComponent;
  let fixture: ComponentFixture<UserForgotPasswordComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: TEST_IMPORTS
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should reset the password only once on double click', () => {
    const http = TestBed.inject(HttpTestingController);
    component.userForm.setValue({username: 'a', pin: '12345678'});
    component.sendPinCode();
    component.sendPinCode();
    http.expectOne(r => r.url.includes('/reset-password')).flush({password: 'moi'});
    expect(component.user?.password).toBe('moi');
    expect(component.isSubmitting).toBeFalse();
  });
});
