import {Injectable} from '@angular/core';

/** Thông báo ngắn (snackbar) dùng chung cho toàn app, hiển thị bởi <app-toast>. */
@Injectable({
  providedIn: 'root'
})
export class ToastService {
  message = '';
  visible = false;
  private hideTimer?: ReturnType<typeof setTimeout>;

  show(message: string, durationMs = 3000) {
    clearTimeout(this.hideTimer);
    this.message = message;
    // Tắt rồi bật lại ở tick sau để animation chạy lại khi gọi liên tiếp
    this.visible = false;
    setTimeout(() => {
      this.visible = true;
      this.hideTimer = setTimeout(() => this.visible = false, durationMs);
    });
  }
}
