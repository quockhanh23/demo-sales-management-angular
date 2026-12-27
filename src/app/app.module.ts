import {NgModule} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {UserDetailComponent} from './user/user-detail/user-detail.component';
import {ProductListComponent} from './product/product-list/product-list.component';
import {ProductDetailComponent} from './product/product-detail/product-detail.component';
import {HeaderComponent} from './header/header.component';
import {LoginComponent} from './user/login/login.component';
import {FooterComponent} from './footer/footer.component';
import {HttpClientModule} from "@angular/common/http";
import {RegisterComponent} from './user/register/register.component';
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {ProductCreateComponent} from './product/product-create/product-create.component';
import {OrderListComponent} from './order/order-list/order-list.component';
import {UserForgotPasswordComponent} from './user/user-forgot-password/user-forgot-password.component';
import {AdminControlComponent} from './admin/admin-control/admin-control.component';
import {CheckoutComponent} from './order/checkout/checkout.component';
import {CategoryCreateComponent} from './category/category-create/category-create.component';
import {OrderPaymentDetailComponent} from './payment/order-payment-detail/order-payment-detail.component';
import {AdminControlOrderComponent} from './admin/admin-control-order/admin-control-order.component';
import {AdminInactiveProductComponent} from './admin/admin-inactive-product/admin-inactive-product.component';
import {AdminDashboardComponent} from './admin/admin-dashboard/admin-dashboard.component';
import {AdminProductComponent} from './admin/admin-product/admin-product.component';
import {PriceFormatPipe} from './pipes/price-format.pipe';
import {ToastComponent} from './toast/toast.component';
import {PaginationComponent} from './pagination/pagination.component';
import {ImageUrlPipe} from './pipes/image-url.pipe';
import {ImgFallbackDirective} from './directives/img-fallback.directive';
import {OrderStatusComponent} from "./order/order-status/order-status.component";

@NgModule({
  declarations: [
    AppComponent,
    UserDetailComponent,
    ProductListComponent,
    ProductDetailComponent,
    HeaderComponent,
    LoginComponent,
    FooterComponent,
    RegisterComponent,
    ProductCreateComponent,
    OrderListComponent,
    OrderStatusComponent,
    UserForgotPasswordComponent,
    AdminControlComponent,
    CheckoutComponent,
    CategoryCreateComponent,
    OrderPaymentDetailComponent,
    AdminControlOrderComponent,
    AdminInactiveProductComponent,
    AdminDashboardComponent,
    AdminProductComponent,
    PriceFormatPipe,
    ToastComponent,
    PaginationComponent,
    ImageUrlPipe,
    ImgFallbackDirective,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {
}
