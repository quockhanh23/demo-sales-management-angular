export interface Product {
  idProduct?: string;
  productName?: string;
  idCategory?: string;
  price?: string;
  quantity?: string;
  /** Số lượng lúc mở form sửa, để backend phát hiện tồn kho đã thay đổi */
  originalQuantity?: number;
  status?: string;
  isDelete?: boolean;
  image?: string;
  description?: string;
  outOfStock?: boolean;
}
