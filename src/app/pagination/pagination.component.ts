import {Component, EventEmitter, Input, Output} from '@angular/core';

/** Thanh chuyển trang dùng chung; chỉ có 1 trang thì tự ẩn. page tính từ 0. */
@Component({
  selector: 'app-pagination',
  template: `
    <div *ngIf="totalPages > 1" class="d-flex align-items-center justify-content-between flex-wrap gap-2 p-3">
      <span class="text-muted-app">Trang {{page + 1}} / {{totalPages}}</span>
      <ul class="pagination">
        <li class="page-item" [class.disabled]="page <= 0">
          <button type="button" class="page-link" [disabled]="page <= 0" (click)="pageChange.emit(page - 1)" aria-label="Trang trước">
            <span class="material-icons">chevron_left</span>
          </button>
        </li>
        <li class="page-item active"><span class="page-link">{{page + 1}}</span></li>
        <li class="page-item" [class.disabled]="page + 1 >= totalPages">
          <button type="button" class="page-link" [disabled]="page + 1 >= totalPages" (click)="pageChange.emit(page + 1)" aria-label="Trang sau">
            <span class="material-icons">chevron_right</span>
          </button>
        </li>
      </ul>
    </div>`
})
export class PaginationComponent {
  @Input() page = 0;
  @Input() totalPages = 0;
  @Output() pageChange = new EventEmitter<number>();
}
