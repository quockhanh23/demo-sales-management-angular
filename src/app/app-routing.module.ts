import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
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

const routes: Routes = [
  {
    path: '', component: ProductListComponent,
  },
  {
    path: 'detailProduct/:id', component: ProductDetailComponent,
  },
  {
    path: 'detailUser', component: UserDetailComponent, canActivate: [loginGuard],
  },
  {
    path: 'login', component: LoginComponent, canActivate: [guestGuard],
  },
  {
    path: 'register', component: RegisterComponent, canActivate: [guestGuard],
  },
  {
    path: 'createProduct', component: ProductCreateComponent, canActivate: [adminGuard],
  },
  {
    path: 'orderList', component: OrderListComponent, canActivate: [loginGuard],
  },
  {
    path: 'forgotPassword', component: UserForgotPasswordComponent,
  },
  {
    path: 'checkout', component: CheckoutComponent, canActivate: [loginGuard],
  },
  {
    path: 'createCategory', component: CategoryCreateComponent, canActivate: [adminGuard],
  },
  {
    path: 'orderPaymentDetail/:id', component: OrderPaymentDetailComponent, canActivate: [loginGuard],
  },
  {
    path: 'dashboard', component: AdminDashboardComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementProduct', component: AdminProductComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementUser', component: AdminControlComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementOrder', component: AdminControlOrderComponent, canActivate: [adminGuard],
  },
  {
    path: 'managementInactiveProduct', component: AdminInactiveProductComponent, canActivate: [adminGuard],
  },
  {
    path: '**', redirectTo: '',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
