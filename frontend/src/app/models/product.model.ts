export interface Product {
  id: number;
  name: string;
  description: string;
  category_id: number;
  category_name?: string;
  purchase_price: number;
  sale_price: number;
  tax_rate: number;
  stock: number;
  stock_min: number;
  barcode: string;
  supplier_id: number;
  supplier_name?: string;
  status: number;
  is_active: boolean;
  images?: ProductImage[];
  primary_image?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
}
