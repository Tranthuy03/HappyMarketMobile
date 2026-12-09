export type Category = {
  categoryId: number;
  categoryName: string;
  description?: string | null;
  parentCategoryId?:
  number | null;
  status: string;
};