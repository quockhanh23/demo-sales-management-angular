import {NgModule} from '@angular/core';
import {RouterModule, Routes, TitleStrategy} from '@angular/router';
import {ProductListComponent} from "./product/product-list/product-list.component";
import {ProductDetailComponent} from "./product/product-detail/product-detail.component";
import {UserDetailComponent} from "./user/user-detail/user-detail.component";
import {LoginComponent} from "./user/login/login.component";
import {RegisterComponent} from "./user/register/register.component";
import {ProductCreateComponent} from "./product/product-create/product-create.component";
import {OrderListComponent} from "./order/order-list/order-list.component";
import {UserForgotPasswordComponent} from "./user/user-forgot-password/user-forgot-password.component";
import {CheckoutComponent} from "./order/checkout/checkout.component";
import {CategoryCreateComponent} from "./category/category-create/category-create.component";
import {OrderPaymentDetailComponent} from "./payment/order-payment-detail/order-payment-detail.component";
import {AdminControlComponent} from "./admin/admin-control/admin-control.component";
import {AdminControlOrderComponent} from "./admin/admin-control-order/admin-control-order.component";
import {AdminInactiveProductComponent} from "./admin/admin-inactive-product/admin-inactive-product.component";
import {AdminDashboardComponent} from "./admin/admin-dashboard/admin-dashboard.component";
import {AdminProductComponent} from "./admin/admin-product/admin-product.component";
import {adminGuard, guestGuard, loginGuard} from "./auth.guard";
import {PageTitleStrategy} from "./page-title.strategy";

const routes: Routes = [
  {
    path: '', component: ProductListComponent,
  },
  {
    path: 'detailProduct/:id', title: 'Chi tiết sản phẩm', component: ProductDetailComponent,
  },
  {
    path: 'detailUser', title: 'Tài khoản của tôi', component: UserDetailComponent, canActivate: [loginGuard],
  },
  {
    path: 'login', title: 'Đăng nhập', component: LoginComponent, canActivate: [guestGuard],
  },
  {
    path: 'register', title: 'Đăng ký', component: RegisterComponent, canActivate: [guestGuard],
  },
  {
    path: 'createProduct', title: 'Tạo mới sản phẩm', component: ProductCreateComponent, canActivate: [adminGuard],
  },
  {
    path: 'orderList', title: 'Giỏ hàng', component: OrderListComponent, canActivate: [loginGuard],
  },
  {
    path: 'forgotPassword', title: 'Quên mật khẩu', component: UserForgotPasswordComponent,
  },
  {
    path: 'checkout', title: 'Đặt hàng', component: CheckoutComponent, canActivate: [loginGuard],
  },
  {
    path: 'createCategory', title: 'Loại sản phẩm', component: CategoryCreateComponent, canActivate: [adminGuard],
  },
  {
    path: 'orderPaymentDetail/:id', title: 'Chi tiết đơn hàng', component: OrderPaymentDetailComponent, canActivate: [loginGuard],
  },
  {
    path: 'dashboard', title: 'Tổng quan', component: AdminDashboardComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementProduct', title: 'Quản lý sản phẩm', component: AdminProductComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementUser', title: 'Quản lý người dùng', component: AdminControlComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementOrder', title: 'Quản lý đơn hàng', component: AdminControlOrderComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementInactiveProduct', title: 'Sản phẩm đã ẩn', component: AdminInactiveProductComponent, canActivate: [adminGuard],
  },
  {
    path: '**', redirectTo: '',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
  providers: [{provide: TitleStrategy, useExisting: PageTitleStrategy}]
})
export class AppRoutingModule {
}
