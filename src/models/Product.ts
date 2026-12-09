export interface Product {
  productId: number;
  productCode: string;
  barcode: string;
  productName: string;
  unit: string;
  importPrice: number;
  salePrice: number;
  quantityInStock: number;
  image: string | null;
  description: string;
  categoryId: number;
  categoryName?: string;
  status: string;
  createdAt: string;
  updatedAt: string | null;
  category: unknown | null;
  productImages: unknown[];
}