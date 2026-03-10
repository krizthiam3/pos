export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  document_type: string;
  document_number: string;
  is_active: boolean;
  created_at?: string;
}
