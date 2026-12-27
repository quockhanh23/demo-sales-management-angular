import {fakeAsync, TestBed, tick} from '@angular/core/testing';
import {AppComponent} from './app.component';
import {ToastService} from './services/toast.service';
import {TEST_IMPORTS} from './testing/test-imports';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render one header, footer and toast', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelectorAll('app-header').length).toBe(1);
    expect(compiled.querySelector('app-footer')).not.toBeNull();
    expect(compiled.querySelector('app-toast')).not.toBeNull();
  });

  it('should tell an error toast from a success toast', fakeAsync(() => {
    const fixture = TestBed.createComponent(AppComponent);
    const toast = TestBed.inject(ToastService);
    const box = () => {
      tick();
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelector('#snackbar')!;
    };
    toast.error('Lỗi');
    expect(box().className).toBe('show error');
    expect(box().textContent).toContain('Lỗi');
    toast.show('Xong');
    expect(box().className).toBe('show');
    tick(3000);
    expect(box().className).toBe('');
  }));
});
