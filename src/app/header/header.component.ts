import {Component, OnInit} from '@angular/core';
import {Router} from "@angular/router";
import {setPreviousUrl} from "../shared/utils";
import {AuthService} from "../services/auth.service";

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {

  username?: string | null
  role?: string | null

  constructor(private router: Router,
              private auth: AuthService) {
  }

  ngOnInit(): void {
    this.username = this.auth.username
    this.role = this.auth.role
  }

  get isAdmin(): boolean {
    return this.role == "ROLE_ADMIN";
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
