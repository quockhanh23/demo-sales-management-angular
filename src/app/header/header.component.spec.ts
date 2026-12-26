import {TestBed} from '@angular/core/testing';

import {HeaderComponent} from './header.component';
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
});
