import {Component, OnInit} from '@angular/core';
import {Router} from "@angular/router";
import {environment} from "../../environments/environment";

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {

  username?: string | null
  role?: string | null

  constructor(private router: Router) {
  }

  ngOnInit(): void {
    this.username = localStorage.getItem("user")
    this.role = localStorage.getItem("role")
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
    localStorage.clear();
    // Trang trước có thể cần đăng nhập: xoá để nút "Quay lại" ở trang đăng nhập về trang chủ
    environment.previousUrl = '';
    this.router.navigate(['/login']).then()
  }
}
