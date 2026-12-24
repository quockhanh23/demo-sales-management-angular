export interface ShoppingCartDetailDTO {
  id?:string
  idOrderProduct?: string;
  idProduct?: string;
  quantity?: string;
  totalQuantity?: string;
  productName?: string;
  price?: string;
  totalPrice?: string;
  imageUrl?: string;
  /** false khi sản phẩm đã bị xóa hoặc ngừng bán */
  available?: boolean;
}
