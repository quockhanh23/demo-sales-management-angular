import {Injectable} from '@angular/core';
import {User} from "../models/user";

/** Người dùng đang đăng nhập, lưu trong localStorage để mở lại trình duyệt vẫn còn. */
@Injectable({
  providedIn: 'root'
})
export class AuthService {

  get idUser(): string | null {
    return localStorage.getItem("id");
  }

  get username(): string | null {
    return localStorage.getItem("user");
  }

  get role(): string | null {
    return localStorage.getItem("role");
  }

  get isLoggedIn(): boolean {
    return !!this.idUser;
  }

  get isAdmin(): boolean {
    return this.role == "ROLE_ADMIN";
  }

  save(user: User) {
    localStorage.setItem("user", user.username)
    localStorage.setItem("id", user.id)
    localStorage.setItem("role", user.role)
  }

  clear() {
    localStorage.clear();
  }
}
