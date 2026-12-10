-- ==============================================================================
-- LedgerOne: Full Production Supabase Schema
-- Direct Storage, PIN-Based Authentication, Party Ledgers, Stock & Statements
-- Managed by Phoenix Tech Solutions, Hadapsar, Pune (www.phoenix-tech.in)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Firms Table with 4-Digit Security PIN and Logo
CREATE TABLE IF NOT EXISTS public.firms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    pin VARCHAR(4) NOT NULL DEFAULT '1234',
    pan VARCHAR(10) NOT NULL,
    gstin VARCHAR(15) NOT NULL UNIQUE,
    state_code VARCHAR(2) NOT NULL DEFAULT '27',
    state_name TEXT NOT NULL DEFAULT 'Maharashtra',
    address TEXT NOT NULL,
    email TEXT NOT NULL,
    contact_numbers TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    bank_acc_holder TEXT NOT NULL,
    bank_account_no TEXT NOT NULL,
    bank_ifsc TEXT NOT NULL,
    bank_branch TEXT NOT NULL,
    invoice_prefix TEXT NOT NULL,
    logo_url TEXT,
    stamp_url TEXT,
    signature_url TEXT,
    next_invoice_number INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed Both Firms with 4-Digit PINs
INSERT INTO public.firms (
    id, name, tagline, pin, pan, gstin, state_code, state_name, address, 
    email, contact_numbers, bank_name, bank_acc_holder, bank_account_no, 
    bank_ifsc, bank_branch, invoice_prefix, logo_url, stamp_url, signature_url, next_invoice_number
) VALUES 
(
    'firm_a4',
    'A4 INDUSTRIES',
    'Scaffolding Accessories & Centring Material.',
    '4444',
    'JFFPS8055Q',
    '27JFFPS8055Q1Z9',
    '27',
    'Maharashtra',
    'FLAT NO.9 NEAR JAMA MASJID, SHEKHAPUR - 413504, TAL. - BHOOM, DIST. - DHARASHIV, MAHARASHTRA',
    'afourindustries@gmail.com',
    '9850319174 / 9579464248',
    'Axis Bank',
    'A4 Industries',
    '923020027338252',
    'UTIB0001257',
    'Barshi 413401',
    'A4',
    '/logos/a4_logo.png',
    '/logos/a4_stamp.png',
    '/logos/a4_signature.png',
    243
),
(
    'firm_excellent',
    'EXCELLENT INDUSTRIES',
    'Scaffolding Accessories & Centering Material',
    '7777',
    'DBVPS2921F',
    '27DBVPS2921F2Z6',
    '27',
    'Maharashtra',
    'S NO 94 RAJIV GANDHI COLONY Tarawade Vast HADAPSAR, Mohammad Wadi Pune Maharashtra - 411028',
    'excellentindustries@gmail.com',
    '9890848689 / 9011417726',
    'AXIS BANK',
    'EXCELLENT INDUSTRIES',
    '926020000984550',
    'UTIB0003285',
    'PISOLI PUNE MH',
    'EI',
    '/logos/excellent_logo.png',
    '/logos/excellent_stamp.png',
    '/logos/excellent_signature.png',
    17
)
ON CONFLICT (id) DO UPDATE SET 
    pin = EXCLUDED.pin,
    logo_url = EXCLUDED.logo_url,
    stamp_url = EXCLUDED.stamp_url,
    signature_url = EXCLUDED.signature_url;

-- 2. Party / Customer / Dealer Master (Add/Edit Ledgers)
CREATE TABLE IF NOT EXISTS public.parties (
    id TEXT PRIMARY KEY,
    firm_id TEXT NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    party_type TEXT NOT NULL DEFAULT 'BUYER', -- 'BUYER' | 'DEALER_SUPPLIER'
    legal_name TEXT NOT NULL,
    trade_name TEXT,
    gstin VARCHAR(15),
    pan VARCHAR(10),
    state_code VARCHAR(2) NOT NULL DEFAULT '27',
    state_name TEXT NOT NULL DEFAULT 'Maharashtra',
    city TEXT NOT NULL DEFAULT 'Pune',
    pincode VARCHAR(6) NOT NULL DEFAULT '411004',
    address TEXT NOT NULL,
    delivery_site TEXT,
    contact_person TEXT,
    phone VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Stock Materials Master (Add/Edit Materials + Stock Screener)
CREATE TABLE IF NOT EXISTS public.items (
    id TEXT PRIMARY KEY,
    firm_id TEXT NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    hsn_code VARCHAR(10) NOT NULL DEFAULT '7308',
    unit VARCHAR(10) NOT NULL DEFAULT 'NOS',
    gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    standard_selling_rate NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    standard_purchase_rate NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    current_stock_qty NUMERIC(18,3) NOT NULL DEFAULT 0.000,
    reorder_level NUMERIC(18,3) NOT NULL DEFAULT 20.000,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Invoices / Purchase Vouchers Table
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    firm_id TEXT NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    voucher_type TEXT NOT NULL DEFAULT 'SALES', -- 'SALES' | 'PURCHASE'
    invoice_number TEXT NOT NULL,
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    challan_number TEXT,
    challan_date DATE,
    po_number TEXT,
    po_date DATE,
    payment_terms TEXT DEFAULT '0 Days Due',
    kind_attn TEXT,
    vehicle_number TEXT,
    
    party_id TEXT,
    party_name TEXT NOT NULL,
    party_address TEXT NOT NULL,
    party_gstin VARCHAR(15),
    party_pan VARCHAR(10),
    party_state_code VARCHAR(2) NOT NULL DEFAULT '27',
    delivery_address TEXT NOT NULL,
    
    sub_total NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    transport_charges NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    taxable_amount NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    cgst_percent NUMERIC(5,2) NOT NULL DEFAULT 9.00,
    cgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    sgst_percent NUMERIC(5,2) NOT NULL DEFAULT 9.00,
    sgst_amount NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    igst_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    igst_amount NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    rounding NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(18,2) NOT NULL DEFAULT 0.00,
    
    ewb_status VARCHAR(20) DEFAULT 'NOT_REQUIRED',
    ewb_number VARCHAR(20),
    e_invoice_status VARCHAR(20) DEFAULT 'NOT_APPLICABLE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Invoice Line Items
CREATE TABLE IF NOT EXISTS public.invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id TEXT NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    sn INT NOT NULL,
    description TEXT NOT NULL,
    hsn_code VARCHAR(10) NOT NULL,
    tax_percent NUMERIC(5,2) NOT NULL DEFAULT 18.00,
    indent_no TEXT,
    qty NUMERIC(18,3) NOT NULL,
    unit VARCHAR(10) NOT NULL,
    rate NUMERIC(18,2) NOT NULL,
    discount_percent NUMERIC(5,2) DEFAULT 0.00,
    amount NUMERIC(18,2) NOT NULL
);

-- 6. Party Account Ledger Entries (for Vendor & Customer Statements)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
    id TEXT PRIMARY KEY,
    firm_id TEXT NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
    party_id TEXT NOT NULL,
    date TEXT NOT NULL,
    particulars TEXT NOT NULL,
    vch_type TEXT NOT NULL,
    vch_no TEXT NOT NULL,
    debit NUMERIC(18,2),
    credit NUMERIC(18,2),
    balance NUMERIC(18,2),
    balance_type VARCHAR(2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

-- Allow public read/write for portal (restrict with Supabase Auth if multi-tenant later)
DROP POLICY IF EXISTS "Public access firms" ON public.firms;
DROP POLICY IF EXISTS "Public access parties" ON public.parties;
DROP POLICY IF EXISTS "Public access items" ON public.items;
DROP POLICY IF EXISTS "Public access invoices" ON public.invoices;
DROP POLICY IF EXISTS "Public access invoice_items" ON public.invoice_items;
DROP POLICY IF EXISTS "Public access ledger_entries" ON public.ledger_entries;

CREATE POLICY "Public access firms" ON public.firms FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access parties" ON public.parties FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access items" ON public.items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access invoices" ON public.invoices FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access invoice_items" ON public.invoice_items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public access ledger_entries" ON public.ledger_entries FOR ALL USING (true) WITH CHECK (true);
