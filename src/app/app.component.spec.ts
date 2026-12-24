import {TestBed} from '@angular/core/testing';
import {AppComponent} from './app.component';
import {TEST_IMPORTS} from './testing/test-imports';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render footer and toast', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-footer')).not.toBeNull();
    expect(compiled.querySelector('app-toast')).not.toBeNull();
  });
});
