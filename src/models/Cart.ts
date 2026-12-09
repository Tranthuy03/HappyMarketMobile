export interface CartItem {
  cartDetailId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;

  productName?: string;
  image?: string | null;
  unit?: string;
  quantityInStock?: number;

  isSelected?: boolean;
}

export interface Cart {
  cartId: number;
  userId: number;
  totalAmount: number;
  items: CartItem[];
}