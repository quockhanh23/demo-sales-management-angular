import {environment} from "../../environments/environment";

// Trang để nút "Quay lại" trỏ về (không quay lại chính trang đăng nhập)
export function getPreviousUrl(): string {
  const url = environment.previousUrl;
  return url == '' || url == '/login' ? '/' : url;
}

// API upload trả về đường dẫn file trên server, chỉ lấy phần bắt đầu từ "src"
export function getUploadedImagePath(fileDetail: any): string | undefined {
  if (fileDetail == undefined) return undefined;
  const path = fileDetail.toString();
  return path.substring(path.indexOf("src"));
}

// Dùng cho *ngFor: Angular giữ lại các dòng cũ thay vì tạo lại toàn bộ khi danh sách được tải lại
export function trackById(_: number, item: any) {
  return item?.id ?? item?.idProduct;
}
