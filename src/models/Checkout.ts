export type CheckoutItem = {
  // Dòng giỏ hàng tương ứng -> backend chỉ checkout các dòng này
  cartDetailId?: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;

  productName?: string;
  image?: string | null;
  unit?: string;
};