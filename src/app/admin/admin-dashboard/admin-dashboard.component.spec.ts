import {ComponentFixture, TestBed} from '@angular/core/testing';
import {HttpTestingController} from '@angular/common/http/testing';

import {AdminDashboardComponent} from './admin-dashboard.component';
import {Dashboard} from '../../models/dashboard';
import {TEST_IMPORTS} from '../../testing/test-imports';

describe('AdminDashboardComponent', () => {
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let http: HttpTestingController;
  const data = (revenues: number[]): Dashboard => ({
    revenueToday: 50000, revenueThisMonth: 1500000,
    dailyRevenues: revenues.map((revenue, i) => ({date: '2026-01-0' + (i + 1), revenue})),
    waitingConfirmOrders: 3, returnRequestedOrders: 0, overdueOrders: 2, lowStockProducts: 1,
    bestSellers: [{id: '7', productName: 'Xe', imageUrl: '/images/a.png', deleted: false, soldQuantity: 9},
      {id: '8', productName: 'Gấu', imageUrl: '/images/b.png', deleted: true, soldQuantity: 4}],
  });
  const load = (dashboard: Dashboard) => {
    http.expectOne(r => r.url.includes('/dashboard')).flush(dashboard);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({imports: TEST_IMPORTS}).compileComponents();
    fixture = TestBed.createComponent(AdminDashboardComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('should show revenue, bars scaled to the best day and links to filtered lists', () => {
    load(data([0, 100, 50]));
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('1,500,000 VNĐ');
    expect(Array.from(el.querySelectorAll<HTMLElement>('.chart-bar')).map(b => b.style.height)).toEqual(['0%', '100%', '50%']);
    expect(Array.from(el.querySelectorAll('.task')).map(a => a.getAttribute('href'))).toContain('/managementOrder?status=OVERDUE&from=dashboard');
    expect(el.querySelectorAll('.best-sellers a').length).toBe(1); // sản phẩm đã xóa không có link
  });

  it('should show a message instead of an empty chart', () => {
    load(data([0, 0]));
    expect(fixture.nativeElement.querySelector('.chart')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Chưa giao đơn nào');
  });

  it('should offer a retry when loading fails', () => {
    http.expectOne(r => r.url.includes('/dashboard')).error(new ProgressEvent('error'));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.empty-state button').click();
    load(data([1]));
    expect(fixture.nativeElement.textContent).not.toContain('Thử lại');
  });
});
