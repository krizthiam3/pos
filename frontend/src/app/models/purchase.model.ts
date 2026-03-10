export interface Purchase {
  id: number;
  supplier_id: number;
  supplier_name?: string;
  user_id: number;
  user_name?: string;
  date: string;
  total: number;
  status: string;
  notes: string;
  items?: PurchaseItem[];
  created_at?: string;
}

export interface PurchaseItem {
  id?: number;
  purchase_id?: number;
  product_id: number;
  product_name?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface CreatePurchaseRequest {
  supplier_id: number;
  notes?: string;
  items: {
    product_id: number;
    quantity: number;
    unit_price: number;
  }[];
}
