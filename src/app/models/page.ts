/** Một trang dữ liệu do backend trả về; number tính từ 0 */
export interface Page<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}
