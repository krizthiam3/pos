export interface Sale {
  id: number;
  invoice_number?: string;
  customer_id: number;
  customer_name?: string;
  user_id: number;
  user_name?: string;
  date: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  payment_method: string;
  status: string;
  items?: SaleItem[];
  details?: SaleItem[];
  created_at?: string;
}

export interface SaleItem {
  id?: number;
  sale_id?: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface CreateSaleRequest {
  customer_id: number | null;
  payment_method: string;
  items: {
    product_id: number;
    quantity: number;
    unit_price: number;
  }[];
  discount?: number;
  tax?: number;
  cash_received?: number;
}
