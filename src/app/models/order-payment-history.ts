export interface OrderPaymentHistory {
  id?: string;
  idOrderPayment?: string;
  status?: string;
  createdAt?: string;
  /** Việc không làm đổi trạng thái đơn: RETURN_REQUESTED | RETURN_REJECTED */
  event?: string | null;
  /** Lý do yêu cầu / từ chối trả hàng */
  note?: string | null;
}
