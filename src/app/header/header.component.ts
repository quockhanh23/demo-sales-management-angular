import {Component} from '@angular/core';
import {Router} from "@angular/router";
import {setPreviousUrl} from "../shared/utils";
import {AuthService} from "../services/auth.service";

/** Dùng chung cho mọi trang (đặt ở AppComponent), chỉ tạo 1 lần nên luôn đọc trực tiếp từ AuthService */
@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {

  /** Vừa chọn một mục: đóng menu dù chuột vẫn ở trên đó, tới khi rời chuột hoặc mở lại */
  menuClosed = false

  constructor(private router: Router,
              private auth: AuthService) {
  }

  get username(): string | null {
    return this.auth.username;
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin;
  }

  closeMenu() {
    this.menuClosed = true;
    // Menu cũng mở khi có phần tử bên trong đang được focus
    (document.activeElement as HTMLElement | null)?.blur();
  }

  /** Trang đang xem, để đăng nhập xong quay lại; ở trang đăng nhập / đăng ký thì giữ trang đã nhớ từ trước */
  get returnUrl(): string | null {
    const tree = this.router.parseUrl(this.router.url);
    const path = this.router.url.split('?')[0];
    if (['/login', '/register', '/forgotPassword'].includes(path)) return tree.queryParams['returnUrl'] ?? null;
    return this.router.url == '/' ? null : this.router.url;
  }

  logOut() {
    this.auth.clear();
    // Trang trước có thể cần đăng nhập: xoá để nút "Quay lại" ở trang đăng nhập về trang chủ
    setPreviousUrl('');
    this.router.navigate(['/login']).then()
  }
}
