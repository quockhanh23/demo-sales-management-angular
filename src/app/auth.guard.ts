import {inject} from "@angular/core";
import {Router} from "@angular/router";

// Chưa đăng nhập thì chuyển về trang đăng nhập
export const loginGuard = () => {
  const idUser = localStorage.getItem("id");
  if (idUser != null && idUser != '') return true;
  return inject(Router).parseUrl("/login");
};

// Không phải admin thì chuyển về trang chủ
export const adminGuard = () => {
  if (localStorage.getItem("role") == "ROLE_ADMIN") return true;
  return inject(Router).parseUrl("/");
};
