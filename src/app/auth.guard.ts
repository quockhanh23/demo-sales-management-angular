import {inject} from "@angular/core";
import {ActivatedRouteSnapshot, Router, RouterStateSnapshot} from "@angular/router";
import {AuthService} from "./services/auth.service";

// Chưa đăng nhập thì chuyển về trang đăng nhập, đăng nhập xong quay lại trang đang muốn mở
export const loginGuard = (_: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  if (inject(AuthService).isLoggedIn) return true;
  return inject(Router).createUrlTree(["/login"], {queryParams: {returnUrl: state.url}});
};

// Đã đăng nhập thì không mở lại trang đăng nhập / đăng ký
export const guestGuard = () => {
  if (!inject(AuthService).isLoggedIn) return true;
  return inject(Router).parseUrl("/");
};

// Chưa đăng nhập thì mời đăng nhập; đã đăng nhập mà không phải admin thì chuyển về trang chủ
export const adminGuard = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
  if (!inject(AuthService).isLoggedIn) return loginGuard(route, state);
  if (inject(AuthService).isAdmin) return true;
  return inject(Router).parseUrl("/");
};
