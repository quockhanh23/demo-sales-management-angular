import {Address} from "../models/address";
import {ShoppingCartDetailDTO} from "../models/ShoppingCartDetailDTO";
import {OrderPayment} from "../models/order-payment";

// Thông báo lỗi do backend trả về; không có (ví dụ mất mạng) thì dùng câu mặc định
export function getErrorMessage(error: any, fallback: string): string {
  return error?.error?.message ?? fallback;
}

const PREVIOUS_URL_KEY = 'previousUrl';

// Lưu trong sessionStorage để tải lại trang (F5) vẫn còn, và mỗi tab trình duyệt nhớ riêng
export function setPreviousUrl(url: string) {
  sessionStorage.setItem(PREVIOUS_URL_KEY, url);
}

function readPreviousUrl(): string {
  return sessionStorage.getItem(PREVIOUS_URL_KEY) ?? '';
}

// Tỉnh, huyện, xã trên một dòng; huyện đảo không có xã thì bỏ qua phần đó
export function formatRegion(address?: Address): string {
  return [address?.province, address?.district, address?.ward].filter(Boolean).join(', ');
}

// Trang để nút "Quay lại" trỏ về (không quay lại chính trang đăng nhập)
export function getPreviousUrl(): string {
  const url = readPreviousUrl().split('?')[0];
  return url == '' || url == '/login' ? '/' : url;
}

// Phần ?page=...&productName=... của trang trước, để quay lại đúng trang và từ khoá đang xem
export function getPreviousQueryParams(): Record<string, string> {
  return readQueryParams(readPreviousUrl());
}

function readQueryParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  new URLSearchParams(url.split('?')[1] ?? '').forEach((value, key) => params[key] = value);
  return params;
}

const USER_LIST_URL_KEY = 'userListUrl';

// Nhớ riêng với previousUrl: trang đơn của một khách ghi đè previousUrl để chi tiết đơn quay lại được
export function setUserListUrl(url: string) {
  sessionStorage.setItem(USER_LIST_URL_KEY, url);
}

// Trang, từ khóa và bộ lọc đang xem ở trang quản lý người dùng
export function getUserListQueryParams(): Record<string, string> {
  return readQueryParams(sessionStorage.getItem(USER_LIST_URL_KEY) ?? '');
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

/** Số dòng mỗi trang của danh sách đơn hàng, người dùng và bình luận */
export const PAGE_SIZE = 10;
const MAX_PAGE = 1_000_000;

// Số trang trên URL (tính từ 1) thành số trang gửi API (tính từ 0). Chặn số quá lớn hoặc không hợp lệ gõ trên URL
export function parsePage(value: string | null): number {
  const page = Math.min(Math.floor(Number(value)), MAX_PAGE);
  return page > 1 ? page - 1 : 0;
}

// Trang không còn tồn tại (dữ liệu vừa giảm, hoặc gõ số trang trên URL) thì trả về trang cuối, còn lại trả về undefined
export function getLastPageIfOutOfRange(page: number, totalPages: number): number | undefined {
  return page > 0 && page >= totalPages ? Math.max(totalPages - 1, 0) : undefined;
}

// Đơn chưa giao xong mà đã qua ngày giao dự kiến (cờ do backend tính, vẫn giữ nguyên sau khi đơn đã giao / hủy)
export function isOverdue(order?: OrderPayment): boolean {
  return order?.estimatedOverdue === true
    && (order.orderPaymentStatus == 'ORDER_SUCCESSFUL' || order.orderPaymentStatus == 'ORDER_CONFIRM');
}

// Đơn đã giao, người mua đã gửi yêu cầu trả hàng và admin chưa duyệt
export function isReturnRequested(order?: OrderPayment): boolean {
  return order?.orderPaymentStatus == 'DELIVERY_SUCCESSFUL' && order.returnRequestedAt != null;
}

// Ngày sinh từ API ("1990-05-20T00:00:00.000+00:00") thành giá trị của <input type="date">
export function toDateInput(value?: string | null): string {
  return value ? value.slice(0, 10) : '';
}

// Dùng cho *ngFor: Angular giữ lại các dòng cũ thay vì tạo lại toàn bộ khi danh sách được tải lại
export function trackById(_: number, item: any) {
  return item?.id ?? item?.idProduct;
}
