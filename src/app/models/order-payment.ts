export interface OrderPayment {
  id?: string;
  idUser?: string;
  idShoppingCart?: string;
  idAddress?: string;
  note?: string;
  totalOrderAmount?: string;
  deliveryMethod?: string;
  estimatedDelivery?: string;
  createdAt?: string;
  updatedAt?: string;
  orderPaymentStatus?: string
  estimatedOverdue?: boolean
  /** Người mua đã gửi yêu cầu trả hàng, đang chờ admin duyệt */
  returnRequestedAt?: string | null
  returnRejectedAt?: string | null
  /** Chỉ có trong danh sách đơn của admin */
  customerName?: string | null
  customerUsername?: string | null
}
