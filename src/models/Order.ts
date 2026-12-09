export type OrderItem = {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  image?: string | null;
};

export type Order = {
  orderId: number;
  orderNumber: string;
  userId: number;
  orderDate: string;
  totalAmount: number;   // tiền hàng (chưa ship)
  shippingFee: number;
  discount: number;
  finalAmount: number;   // tiền khách phải trả = hàng - giảm giá + ship
  orderType: string;
  receiverName: string;
  receiverPhone: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  shippingAddress: string;
  items: OrderItem[];
};