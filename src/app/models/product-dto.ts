export interface ProductDTO {
  id?: string
  productName?: string;
  /** Chỉ có ở API chi tiết sản phẩm */
  idCategory?: number | null;
  price?: string;
  quantity?: number;
  imageUrl?: string;
  description?: string;
  outOfStock?: boolean
  status?: string
}
