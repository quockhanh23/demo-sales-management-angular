import {ComponentFixture, TestBed} from '@angular/core/testing';

import {AdminControlOrderComponent} from './admin-control-order.component';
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
});
