import {Injectable} from '@angular/core';
import {Title} from '@angular/platform-browser';
import {RouterStateSnapshot, TitleStrategy} from '@angular/router';

const APP_NAME = 'Cửa hàng đồ chơi';

/** Tiêu đề tab trình duyệt: "<tên trang> | Cửa hàng đồ chơi", tên trang lấy từ title của route */
@Injectable({
  providedIn: 'root'
})
export class PageTitleStrategy extends TitleStrategy {

  constructor(private title: Title) {
    super();
  }

  override updateTitle(snapshot: RouterStateSnapshot) {
    this.setPageTitle(this.buildTitle(snapshot));
  }

  /** Trang chi tiết gọi sau khi tải xong, để tiêu đề có tên sản phẩm / mã đơn */
  setPageTitle(pageTitle?: string) {
    this.title.setTitle(pageTitle ? `${pageTitle} | ${APP_NAME}` : APP_NAME);
  }
}
