import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export interface Firm {
  id: string;
  name: string;
  tagline: string;
  pin: string; // 4-digit security PIN
  pan: string;
  gstin: string;
  state_code: string;
  state_name: string;
  address: string;
  email: string;
  contact_numbers: string;
  bank_name: string;
  bank_acc_holder: string;
  bank_account_no: string;
  bank_ifsc: string;
  bank_branch: string;
  prefix_code: string; // 'A4' or 'EI'
  logo_url?: string;
  stamp_url?: string;
  signature_url?: string;
}

export interface Item {
  id: string;
  firm_id: string;
  name: string;
  hsn_code: string;
  unit: string;
  gst_rate: number;
  standard_selling_rate: number;
  standard_purchase_rate: number;
  current_stock_qty: number; // Stock Screener tracking
  reorder_level: number;
}

export interface Party {
  id: string;
  firm_id: string;
  party_type: 'BUYER' | 'DEALER_SUPPLIER'; // Buyer vs Dealer/Supplier
  legal_name: string;
  trade_name?: string;
  gstin?: string;
  pan?: string;
  state_code: string;
  state_name: string;
  city: string;
  pincode: string;
  address: string;
  delivery_site?: string;
  contact_person?: string;
  phone?: string;
}

export interface InvoiceItem {
  sn: number;
  description: string;
  hsn_code: string;
  tax_percent: number;
  indent_no?: string;
  qty: number;
  unit: string;
  rate: number;
  discount_percent: number;
  amount: number;
}

export interface Invoice {
  id: string;
  firm_id: string;
  voucher_type: 'SALES' | 'PURCHASE'; // Sales to Contractor or Purchase from Dealer
  invoice_number: string;
  invoice_date: string;
  challan_number?: string;
  challan_date?: string;
  po_number?: string;
  po_date?: string;
  payment_terms?: string;
  kind_attn?: string;
  vehicle_number?: string;
  
  party_name: string;
  party_address: string;
  party_gstin?: string;
  party_pan?: string;
  party_state_code: string;
  delivery_address: string;
  
  sub_total: number;
  transport_charges: number;
  taxable_amount: number;
  cgst_percent: number;
  cgst_amount: number;
  sgst_percent: number;
  sgst_amount: number;
  igst_percent: number;
  igst_amount: number;
  rounding: number;
  grand_total: number;
  
  ewb_status: 'PENDING' | 'GENERATED' | 'NOT_REQUIRED';
  ewb_number?: string;
  e_invoice_status: 'READY' | 'GENERATED' | 'NOT_APPLICABLE';
  
  items: InvoiceItem[];
}
