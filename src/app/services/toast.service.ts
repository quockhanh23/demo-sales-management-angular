import {Injectable} from '@angular/core';

/** Thông báo ngắn (snackbar) dùng chung cho toàn app, hiển thị bởi <app-toast>. */
@Injectable({
  providedIn: 'root'
})
export class ToastService {
  message = '';
  isError = false;
  visible = false;
  private hideTimer?: ReturnType<typeof setTimeout>;

  /** Báo thao tác thành công */
  show(message: string, durationMs = 3000) {
    this.open(message, false, durationMs);
  }

  /** Báo lỗi */
  error(message: string, durationMs = 3000) {
    this.open(message, true, durationMs);
  }

  private open(message: string, isError: boolean, durationMs: number) {
    clearTimeout(this.hideTimer);
    this.isError = isError;
    this.message = message;
    // Tắt rồi bật lại ở tick sau để animation chạy lại khi gọi liên tiếp
    this.visible = false;
    setTimeout(() => {
      this.visible = true;
      this.hideTimer = setTimeout(() => this.visible = false, durationMs);
    });
  }
}
