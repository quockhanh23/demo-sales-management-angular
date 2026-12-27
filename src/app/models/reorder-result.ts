export interface ReorderResult {
  /** Số loại sản phẩm đã thêm vào giỏ */
  addedProducts: number;
  /** Tên sản phẩm không đủ hàng, chỉ thêm được một phần */
  reducedProducts: string[];
  /** Tên sản phẩm không thêm được: ngừng bán, hết hàng hoặc giỏ đã có đủ số còn lại */
  unavailableProducts: string[];
}
