import {environment} from "../../environments/environment";
import {ShoppingCartDetailDTO} from "../models/ShoppingCartDetailDTO";

// Trang để nút "Quay lại" trỏ về (không quay lại chính trang đăng nhập)
export function getPreviousUrl(): string {
  const url = environment.previousUrl.split('?')[0];
  return url == '' || url == '/login' ? '/' : url;
}

// Phần ?page=...&productName=... của trang trước, để quay lại đúng trang và từ khoá đang xem
export function getPreviousQueryParams(): Record<string, string> {
  const params: Record<string, string> = {};
  new URLSearchParams(environment.previousUrl.split('?')[1] ?? '').forEach((value, key) => params[key] = value);
  return params;
}

// Trang cần mở sau khi đăng nhập; chỉ nhận đường dẫn trong ứng dụng
export function getReturnUrl(returnUrl: string | null): string {
  return returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/';
}

// Nút "Quay lại" ở trang đăng nhập / đăng ký: về trang vừa xem nếu khách xem được trang đó
export function getLoginBackUrl(returnUrl: string | null): string {
  const url = getReturnUrl(returnUrl);
  const isPublic = url.startsWith('/?') || url.startsWith('/detailProduct/');
  return isPublic ? url : getPreviousUrl();
}

// API upload trả về đường dẫn file trên server, chỉ lấy phần bắt đầu từ "src"
export function getUploadedImagePath(fileDetail: any): string | undefined {
  if (fileDetail == undefined) return undefined;
  const path = fileDetail.toString();
  return path.substring(path.indexOf("src"));
}

// Sản phẩm trong giỏ có số lượng vượt tồn kho (kho giảm sau khi đã thêm vào giỏ)
export function isOverStock(item: ShoppingCartDetailDTO): boolean {
  return item.available !== false && Number(item.totalQuantity) > Number(item.quantity);
}

export function getOverStockMessage(item: ShoppingCartDetailDTO): string {
  return Number(item.quantity) > 0
    ? `Chỉ còn ${item.quantity} sản phẩm, vui lòng giảm số lượng`
    : 'Sản phẩm đã hết hàng, vui lòng xóa khỏi giỏ hàng';
}

// Dùng cho *ngFor: Angular giữ lại các dòng cũ thay vì tạo lại toàn bộ khi danh sách được tải lại
export function trackById(_: number, item: any) {
  return item?.id ?? item?.idProduct;
}
