/** Số liệu trang tổng quan của admin */
export interface Dashboard {
  revenueToday: number;
  revenueThisMonth: number;
  /** 7 ngày gần nhất, cũ trước mới sau; date dạng yyyy-MM-dd */
  dailyRevenues: { date: string, revenue: number }[];
  waitingConfirmOrders: number;
  returnRequestedOrders: number;
  overdueOrders: number;
  lowStockProducts: number;
  bestSellers: BestSeller[];
}

export interface BestSeller {
  id: string;
  productName: string;
  imageUrl: string;
  /** Sản phẩm đã xóa thì không mở trang chi tiết được */
  deleted: boolean;
  soldQuantity: number;
}
