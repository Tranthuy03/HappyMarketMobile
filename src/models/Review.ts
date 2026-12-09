export type Review = {
  reviewId: number;
  productId: number;
  userId: number;
  userName: string | null;
  orderId: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string | null;
};