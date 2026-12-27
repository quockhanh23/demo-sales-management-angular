export interface Address {
  id: string;
  createdAt?: string;
  updatedAt?: string;
  address?: string;
  province?: string;
  district?: string;
  ward?: string;
  /** Người nhận hàng; không có với địa chỉ tạo trước khi có 2 trường này */
  receiverName?: string;
  receiverPhone?: string;
  idUser?: string;
  inUse?: boolean
}
