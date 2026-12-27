import {ComponentFixture, TestBed} from '@angular/core/testing';
import {HttpTestingController} from '@angular/common/http/testing';
import {Router} from '@angular/router';

import {RegisterComponent} from './register.component';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('RegisterComponent', () => {
  let fixture: ComponentFixture<RegisterComponent>;
  let navigate: jasmine.Spy;
  let alertSpy: jasmine.Spy;

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    fixture = TestBed.createComponent(RegisterComponent);
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    alertSpy = spyOn(window, 'alert');
    fixture.componentInstance.register();
  });

  const finish = () => TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/register')).flush({});

  it('should open the login page after registering', () => {
    finish();
    expect(alertSpy).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('should not pull the user back when they left the page while waiting', () => {
    fixture.destroy();
    finish();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
