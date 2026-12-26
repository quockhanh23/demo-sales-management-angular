import {inject} from "@angular/core";
import {ActivatedRouteSnapshot, Router, RouterStateSnapshot} from "@angular/router";

function isLoggedIn(): boolean {
  const idUser = localStorage.getItem("id");
  return idUser != null && idUser != '';
}

// Chưa đăng nhập thì chuyển về trang đăng nhập, đăng nhập xong quay lại trang đang muốn mở
export const loginGuard = (_: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  if (isLoggedIn()) return true;
  return inject(Router).createUrlTree(["/login"], {queryParams: {returnUrl: state.url}});
};

// Đã đăng nhập thì không mở lại trang đăng nhập / đăng ký
export const guestGuard = () => {
  if (!isLoggedIn()) return true;
  return inject(Router).parseUrl("/");
};

// Chưa đăng nhập thì mời đăng nhập; đã đăng nhập mà không phải admin thì chuyển về trang chủ
export const adminGuard = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  if (!isLoggedIn()) return loginGuard(route, state);
  if (localStorage.getItem("role") == "ROLE_ADMIN") return true;
  return inject(Router).parseUrl("/");
};
