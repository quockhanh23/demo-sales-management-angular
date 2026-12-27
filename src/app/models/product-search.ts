export type ProductSort = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC';

/** Bộ lọc danh sách sản phẩm; trường nào để trống thì không lọc theo trường đó */
export interface ProductSearch {
  productName?: string;
  /** '1': còn hàng, '0': hết hàng */
  stock: string;
  idCategory?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: ProductSort;
}
