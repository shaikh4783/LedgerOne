'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, 
  FileText, 
  PlusCircle, 
  Truck, 
  Download, 
  Printer, 
  CheckCircle2, 
  AlertTriangle,
  Receipt,
  LogOut,
  KeyRound,
  ShieldCheck,
  Edit3,
  Trash2,
  Users,
  Package,
  ExternalLink,
  ChevronRight,
  ShoppingCart,
  Boxes,
  TrendingDown,
  TrendingUp,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  BarChart3,
  Calendar,
  Filter,
  Eye,
  FileSpreadsheet,
  Share2
} from 'lucide-react';
import { Firm, Item, Party, Invoice, InvoiceItem, supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  INITIAL_FIRMS, 
  INITIAL_ITEMS, 
  INITIAL_PARTIES, 
  INITIAL_INVOICES,
  INITIAL_LEDGER_ENTRIES,
  LedgerEntry 
} from '../lib/mockData';
import { formatINR, numberToIndianWords } from '../lib/formatters';
import StatementTab from './StatementTab';
import EwbTab from './EwbTab';
import ReportModal from './ReportModal';
import { sharePdfToWhatsApp } from '../lib/pdfHelper';

export default function LedgerOnePortal() {
  // Authentication & 4-Digit PIN State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [selectedLoginFirm, setSelectedLoginFirm] = useState<string>('firm_a4');
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  // Switch Firm PIN Modal State
  const [isSwitchingFirm, setIsSwitchingFirm] = useState<boolean>(false);
  const [targetFirmId, setTargetFirmId] = useState<string>('firm_excellent');
  const [switchPin, setSwitchPin] = useState<string>('');
  const [switchError, setSwitchError] = useState<string>('');

  // Active Firm & Portal Tab
  const [activeTab, setActiveTab] = useState<'billing' | 'invoices' | 'statements' | 'ewb' | 'materials' | 'parties' | 'ca_reports'>('invoices');
  const [activeFirmId, setActiveFirmId] = useState<string>('firm_a4');

  const firms = INITIAL_FIRMS;
  const activeFirm = firms.find(f => f.id === activeFirmId) || firms[0];

  // Invoices, Materials & Parties State (Supabase when configured, otherwise localStorage)
  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    if (isSupabaseConfigured) return [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ledgerone_invoices');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { /* ignore */ }
      }
    }
    return INITIAL_INVOICES;
  });

  const [parties, setParties] = useState<Party[]>(() => {
    if (isSupabaseConfigured) return [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ledgerone_parties');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { /* ignore */ }
      }
    }
    return INITIAL_PARTIES;
  });

  const [items, setItems] = useState<Item[]>(() => {
    if (isSupabaseConfigured) return [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ledgerone_items');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { /* ignore */ }
      }
    }
    return INITIAL_ITEMS;
  });

  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>(() => {
    if (isSupabaseConfigured) return [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ledgerone_ledger_entries');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { /* ignore */ }
      }
    }
    return INITIAL_LEDGER_ENTRIES;
  });

  // Save to localStorage only when Supabase is NOT configured
  useEffect(() => {
    if (!isSupabaseConfigured && typeof window !== 'undefined') {
      localStorage.setItem('ledgerone_invoices', JSON.stringify(invoices));
    }
  }, [invoices]);

  useEffect(() => {
    if (!isSupabaseConfigured && typeof window !== 'undefined') {
      localStorage.setItem('ledgerone_parties', JSON.stringify(parties));
    }
  }, [parties]);

  useEffect(() => {
    if (!isSupabaseConfigured && typeof window !== 'undefined') {
      localStorage.setItem('ledgerone_items', JSON.stringify(items));
    }
  }, [items]);

  useEffect(() => {
    if (!isSupabaseConfigured && typeof window !== 'undefined') {
      localStorage.setItem('ledgerone_ledger_entries', JSON.stringify(ledgerEntries));
    }
  }, [ledgerEntries]);

  // Fetch live data from Supabase if configured
  useEffect(() => {
    async function loadFromSupabase() {
      if (!supabase) return;
      try {
        const { data: invData, error: invErr } = await supabase
          .from('invoices')
          .select('*, items:invoice_items(*)')
          .order('created_at', { ascending: false });
        if (invErr) console.error('Supabase invoices load error:', invErr);
        else if (invData) {
          setInvoices(invData);
          setPreviewInvoice(invData.find(i => i.firm_id === activeFirmId) || invData[0] || null);
        }

        const { data: partyData, error: partyErr } = await supabase.from('parties').select('*');
        if (partyErr) console.error('Supabase parties load error:', partyErr);
        else if (partyData) setParties(partyData);

        const { data: itemData, error: itemErr } = await supabase.from('items').select('*');
        if (itemErr) console.error('Supabase items load error:', itemErr);
        else if (itemData) setItems(itemData);

        const { data: ledgerData, error: ledgerErr } = await supabase.from('ledger_entries').select('*');
        if (ledgerErr) console.error('Supabase ledger_entries load error:', ledgerErr);
        else if (ledgerData) setLedgerEntries(ledgerData);
      } catch (err) {
        console.warn('Supabase not reachable yet, using local storage.', err);
      }
    }
    loadFromSupabase();
  }, []);

  // Filter for active firm
  const firmInvoices = invoices.filter(inv => inv.firm_id === activeFirm.id);
  const firmParties = parties.filter(p => p.firm_id === activeFirm.id);
  const firmItems = items.filter(it => it.firm_id === activeFirm.id);
  const firmLedgerEntries = ledgerEntries.filter(le => le.firm_id === activeFirm.id);

  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(
    isSupabaseConfigured ? null : (firmInvoices[0] || invoices[0] || null)
  );
  const [selectedStatementPartyId, setSelectedStatementPartyId] = useState<string>('pty_kanha');

  // Report Modal / Time Period Filter State: Day, Week, Month, Year
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportPeriod, setReportPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');

  // Billing Form State
  // Voucher Type Toggle: SALES (To Contractor) vs PURCHASE (From Dealer)
  const [voucherType, setVoucherType] = useState<'SALES' | 'PURCHASE'>('SALES');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [invoiceNoCustom, setInvoiceNoCustom] = useState<string>('');
  const [challanNo, setChallanNo] = useState<string>('0136');
  const [poNumber, setPoNumber] = useState<string>('PO/2026-27/45');
  const [paymentTerms, setPaymentTerms] = useState<string>('0 Days Due');
  const [kindAttn, setKindAttn] = useState<string>('Mr. Anwar Shaikh Mob.No.9850319174');
  const [vehicleNo, setVehicleNo] = useState<string>('MH55C7562');
  const [transportCharges, setTransportCharges] = useState<number>(0);

  // Editable Tax Rates (defaults to 9% CGST + 9% SGST)
  const [cgstRate, setCgstRate] = useState<number>(9.0);
  const [sgstRate, setSgstRate] = useState<number>(9.0);
  const [igstRate, setIgstRate] = useState<number>(0.0);

  // Bill Line Items
  const [billLines, setBillLines] = useState<Array<{
    description: string;
    hsnCode: string;
    qty: number;
    unit: string;
    rate: number;
    discountPercent: number;
  }>>([
    {
      description: firmItems[0]?.name || 'Ledger 1200mm',
      hsnCode: firmItems[0]?.hsn_code || '73084000',
      qty: 2511,
      unit: firmItems[0]?.unit || 'KG',
      rate: firmItems[0]?.standard_selling_rate || 73,
      discountPercent: 0
    }
  ]);

  // Auto Generate Invoice Number according to requirement:
  // A4/YY-MM/serial no. - for A4 Industries
  // EI/YY-MM/serial no. - for Excellent Industries
  // PUR/YY-MM/serial no. - for Purchase from Dealers
  const getAutoInvoiceNumber = (vType: 'SALES' | 'PURCHASE') => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    
    if (vType === 'PURCHASE') {
      const purchaseCount = firmInvoices.filter(i => i.voucher_type === 'PURCHASE').length + 1;
      return `PUR/${yy}-${mm}/${String(purchaseCount).padStart(3, '0')}`;
    }

    const prefix = activeFirm.prefix_code || (activeFirm.id === 'firm_a4' ? 'A4' : 'EI');
    const salesCount = firmInvoices.filter(i => (i.voucher_type || 'SALES') === 'SALES').length + 1;
    return `${prefix}/${yy}-${mm}/${String(salesCount).padStart(3, '0')}`;
  };

  // Master Management: Add New Party / Dealer Ledger Modal
  const [showAddPartyModal, setShowAddPartyModal] = useState<boolean>(false);
  const [newPartyType, setNewPartyType] = useState<'BUYER' | 'DEALER_SUPPLIER'>('BUYER');
  const [newPartyName, setNewPartyName] = useState<string>('');
  const [newPartyGstin, setNewPartyGstin] = useState<string>('');
  const [newPartyPan, setNewPartyPan] = useState<string>('');
  const [newPartyAddress, setNewPartyAddress] = useState<string>('');
  const [newPartySite, setNewPartySite] = useState<string>('');
  const [newPartyPhone, setNewPartyPhone] = useState<string>('');

  // Master Management: Add New Material Item Modal (with Stock details)
  const [showAddItemModal, setShowAddItemModal] = useState<boolean>(false);
  const [newItemName, setNewItemName] = useState<string>('');
  const [newItemHsn, setNewItemHsn] = useState<string>('7308');
  const [newItemUnit, setNewItemUnit] = useState<string>('NOS');
  const [newItemSellingRate, setNewItemSellingRate] = useState<number>(0);
  const [newItemPurchaseRate, setNewItemPurchaseRate] = useState<number>(0);
  const [newItemStockQty, setNewItemStockQty] = useState<number>(0);
  const [newItemReorderLevel, setNewItemReorderLevel] = useState<number>(20);

  // Quick Stock Update Modal
  const [stockModalItem, setStockModalItem] = useState<Item | null>(null);
  const [stockAdjustment, setStockAdjustment] = useState<number>(0);

  // When active firm or voucher type changes, pick party
  useEffect(() => {
    const matchingParties = firmParties.filter(p => 
      voucherType === 'PURCHASE' ? p.party_type === 'DEALER_SUPPLIER' : (p.party_type === 'BUYER' || !p.party_type)
    );
    if (matchingParties.length > 0) {
      setSelectedPartyId(matchingParties[0].id);
    } else if (firmParties.length > 0) {
      setSelectedPartyId(firmParties[0].id);
    }
  }, [activeFirmId, voucherType, parties]);

  // 1. PIN-Based Login Verification
  const handlePinLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const firm = firms.find(f => f.id === selectedLoginFirm);
    if (!firm) return;

    if (enteredPin === firm.pin) {
      setActiveFirmId(firm.id);
      const firmInvs = invoices.filter(i => i.firm_id === firm.id);
      if (firmInvs.length > 0) setPreviewInvoice(firmInvs[0]);
      setIsAuthenticated(true);
      setLoginError('');
      setEnteredPin('');
    } else {
      setLoginError(`Incorrect PIN for ${firm.name}. Default PIN: ${firm.pin}`);
    }
  };

  // 4. Shifting Firm with PIN Verification
  const handleSwitchFirmWithPin = (e: React.FormEvent) => {
    e.preventDefault();
    const targetFirm = firms.find(f => f.id === targetFirmId);
    if (!targetFirm) return;

    if (switchPin === targetFirm.pin) {
      setActiveFirmId(targetFirm.id);
      const firmInvs = invoices.filter(i => i.firm_id === targetFirm.id);
      if (firmInvs.length > 0) setPreviewInvoice(firmInvs[0]);
      setIsSwitchingFirm(false);
      setSwitchPin('');
      setSwitchError('');
    } else {
      setSwitchError(`Invalid PIN for ${targetFirm.name}. (Default: ${targetFirm.pin})`);
    }
  };

  // 7 & 8: Dynamic Calculations with Editable CGST & SGST Percentages
  const lineCalculations = billLines.map((line, idx) => {
    const rawAmt = line.qty * line.rate;
    const disc = rawAmt * (line.discountPercent / 100);
    const amount = Math.round((rawAmt - disc) * 100) / 100;
    return { ...line, sn: idx + 1, amount };
  });

  const subTotal = lineCalculations.reduce((acc, curr) => acc + curr.amount, 0);
  const taxableAmount = subTotal + transportCharges;
  const isInterState = igstRate > 0;
  const cgstAmount = isInterState ? 0 : Math.round((taxableAmount * (cgstRate / 100)) * 100) / 100;
  const sgstAmount = isInterState ? 0 : Math.round((taxableAmount * (sgstRate / 100)) * 100) / 100;
  const igstAmount = isInterState ? Math.round((taxableAmount * (igstRate / 100)) * 100) / 100 : 0;

  const rawGrandTotal = taxableAmount + cgstAmount + sgstAmount + igstAmount;
  const grandTotal = Math.round(rawGrandTotal);
  const rounding = Math.round((grandTotal - rawGrandTotal) * 100) / 100;

  // 2 & 3: Save Invoice / Purchase Entry to Database & LocalStorage + Stock Adjustment
  const handleSaveInvoice = async () => {
    const party = parties.find(p => p.id === selectedPartyId) || firmParties[0];
    if (!party) {
      alert(`Please select or create a ${voucherType === 'PURCHASE' ? 'Dealer / Supplier' : 'Buyer / Contractor'} ledger first.`);
      return;
    }

    const defaultInvNumber = getAutoInvoiceNumber(voucherType);
    const finalInvoiceNumber = invoiceNoCustom.trim() || defaultInvNumber;

    const newInvoice: Invoice = {
      id: `inv_${Date.now()}`,
      firm_id: activeFirm.id,
      voucher_type: voucherType,
      invoice_number: finalInvoiceNumber,
      invoice_date: new Date().toISOString().split('T')[0],
      challan_number: challanNo,
      challan_date: new Date().toISOString().split('T')[0],
      po_number: poNumber,
      po_date: new Date().toISOString().split('T')[0],
      payment_terms: paymentTerms,
      kind_attn: kindAttn,
      vehicle_number: vehicleNo,
      party_name: party.legal_name,
      party_address: party.address,
      party_gstin: party.gstin,
      party_pan: party.pan,
      party_state_code: party.state_code,
      delivery_address: party.delivery_site || party.address,
      sub_total: subTotal,
      transport_charges: transportCharges,
      taxable_amount: taxableAmount,
      cgst_percent: cgstRate,
      cgst_amount: cgstAmount,
      sgst_percent: sgstRate,
      sgst_amount: sgstAmount,
      igst_percent: igstRate,
      igst_amount: igstAmount,
      rounding: rounding,
      grand_total: grandTotal,
      ewb_status: grandTotal >= 100000 ? 'PENDING' : 'NOT_REQUIRED',
      e_invoice_status: grandTotal >= 100000 ? 'READY' : 'NOT_APPLICABLE',
      items: lineCalculations.map(l => ({
        sn: l.sn,
        description: l.description,
        hsn_code: l.hsnCode,
        tax_percent: isInterState ? igstRate : (cgstRate + sgstRate),
        qty: l.qty,
        unit: l.unit,
        rate: l.rate,
        discount_percent: l.discountPercent,
        amount: l.amount
      }))
    };

    // Update Stock automatically:
    // If PURCHASE: Add quantity to stock
    // If SALES: Subtract quantity from stock (if exists)
    const updatedItems = items.map(it => {
      const matchedLine = billLines.find(l => l.description.toLowerCase().trim() === it.name.toLowerCase().trim());
      if (matchedLine) {
        const delta = voucherType === 'PURCHASE' ? matchedLine.qty : -matchedLine.qty;
        return {
          ...it,
          current_stock_qty: Math.max(0, (it.current_stock_qty || 0) + delta)
        };
      }
      return it;
    });
    setItems(updatedItems);

    // Record Ledger Entry for Statement
    const newLedgerEntry: LedgerEntry = {
      id: `le_${Date.now()}`,
      firm_id: activeFirm.id,
      party_id: party.id,
      date: newInvoice.invoice_date,
      particulars: voucherType === 'PURCHASE' ? 'Purchase Account' : 'Sales Account',
      vch_type: voucherType === 'PURCHASE' ? 'Purchase' : 'Sales',
      vch_no: finalInvoiceNumber,
      debit: voucherType === 'SALES' ? grandTotal : undefined,
      credit: voucherType === 'PURCHASE' ? grandTotal : undefined
    };
    setLedgerEntries([...ledgerEntries, newLedgerEntry]);

    // Save to State (and trigger localStorage sync)
    setInvoices([newInvoice, ...invoices]);
    setPreviewInvoice(newInvoice);
    setActiveTab('invoices');
    setInvoiceNoCustom('');

    // Also persist directly to Supabase if available
    if (supabase) {
      try {
        await supabase.from('invoices').insert({
          id: newInvoice.id,
          firm_id: newInvoice.firm_id,
          voucher_type: newInvoice.voucher_type,
          invoice_number: newInvoice.invoice_number,
          invoice_date: newInvoice.invoice_date,
          challan_number: newInvoice.challan_number,
          challan_date: newInvoice.challan_date,
          po_number: newInvoice.po_number,
          po_date: newInvoice.po_date,
          payment_terms: newInvoice.payment_terms,
          kind_attn: newInvoice.kind_attn,
          party_id: party.id,
          party_name: newInvoice.party_name,
          party_address: newInvoice.party_address,
          party_gstin: newInvoice.party_gstin,
          party_pan: newInvoice.party_pan,
          party_state_code: newInvoice.party_state_code,
          delivery_address: newInvoice.delivery_address,
          sub_total: newInvoice.sub_total,
          transport_charges: newInvoice.transport_charges,
          taxable_amount: newInvoice.taxable_amount,
          cgst_percent: newInvoice.cgst_percent,
          cgst_amount: newInvoice.cgst_amount,
          sgst_percent: newInvoice.sgst_percent,
          sgst_amount: newInvoice.sgst_amount,
          igst_percent: newInvoice.igst_percent,
          igst_amount: newInvoice.igst_amount,
          rounding: newInvoice.rounding,
          grand_total: newInvoice.grand_total,
          ewb_status: newInvoice.ewb_status,
          e_invoice_status: newInvoice.e_invoice_status,
          vehicle_number: newInvoice.vehicle_number
        });

        if (newInvoice.items.length > 0) {
          await supabase.from('invoice_items').insert(
            newInvoice.items.map(it => ({
              invoice_id: newInvoice.id,
              sn: it.sn,
              description: it.description,
              hsn_code: it.hsn_code,
              tax_percent: it.tax_percent,
              indent_no: it.indent_no || null,
              qty: it.qty,
              unit: it.unit,
              rate: it.rate,
              discount_percent: it.discount_percent,
              amount: it.amount
            }))
          );
        }

        await supabase.from('ledger_entries').insert(newLedgerEntry);

        for (const it of updatedItems) {
          const prev = items.find(p => p.id === it.id);
          if (prev && prev.current_stock_qty !== it.current_stock_qty) {
            await supabase
              .from('items')
              .update({ current_stock_qty: it.current_stock_qty })
              .eq('id', it.id);
          }
        }
      } catch (e) {
        console.warn('Supabase insert failed, safely saved locally.', e);
      }
    }
  };

  // Add New Party / Dealer Ledger Handler
  const handleAddNewParty = async () => {
    if (!newPartyName.trim()) return;
    const newPty: Party = {
      id: `pty_${Date.now()}`,
      firm_id: activeFirm.id,
      party_type: newPartyType,
      legal_name: newPartyName.trim(),
      gstin: newPartyGstin.trim(),
      pan: newPartyPan.trim() || (newPartyGstin.length >= 12 ? newPartyGstin.substring(2, 12) : ''),
      state_code: '27',
      state_name: 'Maharashtra',
      city: 'Pune',
      pincode: '411001',
      address: newPartyAddress.trim(),
      delivery_site: newPartySite.trim() || newPartyAddress.trim(),
      phone: newPartyPhone.trim()
    };
    setParties([newPty, ...parties]);
    setSelectedPartyId(newPty.id);
    setShowAddPartyModal(false);
    setNewPartyName('');
    setNewPartyGstin('');
    setNewPartyAddress('');
    setNewPartySite('');

    if (supabase) {
      try {
        await supabase.from('parties').insert(newPty);
      } catch (e) {
        console.warn('Supabase party insert failed, saved locally.', e);
      }
    }
  };

  // Add New Material Item Handler (with Stock screener support)
  const handleAddNewMaterial = async () => {
    if (!newItemName.trim()) return;
    const newItm: Item = {
      id: `itm_${Date.now()}`,
      firm_id: activeFirm.id,
      name: newItemName.trim(),
      hsn_code: newItemHsn.trim() || '7308',
      unit: newItemUnit,
      gst_rate: 18,
      standard_selling_rate: Number(newItemSellingRate) || 0,
      standard_purchase_rate: Number(newItemPurchaseRate) || 0,
      current_stock_qty: Number(newItemStockQty) || 0,
      reorder_level: Number(newItemReorderLevel) || 20
    };
    setItems([newItm, ...items]);
    setShowAddItemModal(false);
    setNewItemName('');
    setNewItemSellingRate(0);
    setNewItemPurchaseRate(0);
    setNewItemStockQty(0);

    if (supabase) {
      try {
        await supabase.from('items').insert(newItm);
      } catch (e) {
        console.warn('Supabase item insert failed, saved locally.', e);
      }
    }
  };

  // Quick Stock Adjustment Handler
  const handleStockAdjustment = async () => {
    if (!stockModalItem) return;
    const newQty = Math.max(0, (stockModalItem.current_stock_qty || 0) + stockAdjustment);
    const updated = items.map(it => {
      if (it.id === stockModalItem.id) {
        return {
          ...it,
          current_stock_qty: newQty
        };
      }
      return it;
    });
    setItems(updated);
    const targetId = stockModalItem.id;
    setStockModalItem(null);
    setStockAdjustment(0);

    if (supabase) {
      try {
        await supabase
          .from('items')
          .update({ current_stock_qty: newQty })
          .eq('id', targetId);
      } catch (e) {
        console.warn('Supabase stock update failed, saved locally.', e);
      }
    }
  };

  // Filter Transactions by Time Period for Report Modal (Day, Week, Month, Year)
  const reportTransactions = useMemo(() => {
    const now = new Date();
    return firmInvoices.filter(inv => {
      const invDate = new Date(inv.invoice_date);
      const diffMs = now.getTime() - invDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      if (reportPeriod === 'day') {
        return diffDays <= 1;
      } else if (reportPeriod === 'week') {
        return diffDays <= 7;
      } else if (reportPeriod === 'month') {
        return diffDays <= 31;
      } else if (reportPeriod === 'year') {
        return diffDays <= 365;
      }
      return true;
    });
  }, [firmInvoices, reportPeriod]);

  const reportTotalSales = reportTransactions
    .filter(i => (i.voucher_type || 'SALES') === 'SALES')
    .reduce((sum, i) => sum + i.grand_total, 0);

  const reportTotalPurchases = reportTransactions
    .filter(i => i.voucher_type === 'PURCHASE')
    .reduce((sum, i) => sum + i.grand_total, 0);

  const reportTotalGST = reportTransactions.reduce((sum, i) => sum + i.cgst_amount + i.sgst_amount, 0);

  // Selected Statement Party & Calculations (Vendor Purchase Statement & Customer Sales Statement)
  const selectedStatementParty = parties.find(p => p.id === selectedStatementPartyId) || firmParties[0];
  const statementEntries = firmLedgerEntries.filter(le => le.party_id === selectedStatementParty?.id);

  // Calculate Running Balance and Totals
  const statementTotalDebit = statementEntries.reduce((sum, e) => sum + (e.debit || 0), 0);
  const statementTotalCredit = statementEntries.reduce((sum, e) => sum + (e.credit || 0), 0);
  const closingBalance = Math.abs(statementTotalDebit - statementTotalCredit);
  const closingType = statementTotalDebit >= statementTotalCredit ? 'Dr' : 'Cr';

  // --------------------------------------------------------------------------
  // SCREEN 1: 4-DIGIT PIN AUTHENTICATION
  // --------------------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-between text-slate-100 font-sans">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/20 mb-2">
                <Building2 className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">LedgerOne Portal</h1>
              <p className="text-xs text-slate-400">Construction Billing & GST Compliance</p>
            </div>

            <form onSubmit={handlePinLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Select Operating Firm
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {firms.map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setSelectedLoginFirm(f.id);
                        setLoginError('');
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        selectedLoginFirm === f.id
                          ? 'border-blue-500 bg-blue-500/10 text-white ring-2 ring-blue-500/30'
                          : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-sm truncate">{f.name}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5 truncate">Prefix: {f.prefix_code}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Enter 4-Digit Security PIN
                </label>
                <div className="relative">
                  <KeyRound className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    maxLength={4}
                    value={enteredPin}
                    onChange={(e) => setEnteredPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3 pl-11 pr-4 text-center font-mono text-2xl tracking-[0.5em] text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    autoFocus
                  />
                </div>
                <div className="flex justify-between items-center mt-2 text-[11px] text-slate-500">
                  <span>Authorized Personnel Only</span>
                  <span>A4: 4444 | Excellent: 7777</span>
                </div>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={enteredPin.length !== 4}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-3.5 rounded-2xl transition-all shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-5 h-5" /> Access Billing Terminal
              </button>
            </form>
          </div>
        </div>

        {/* Mandatory Developer Footer */}
        <footer className="text-center py-4 border-t border-slate-900 text-xs text-slate-400">
          Developed and managed by{' '}
          <a
            href="https://www.phoenix-tech.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 font-bold inline-flex items-center gap-1 transition-colors underline"
          >
            Phoenix Tech Solutions, Hadapsar, Pune <ExternalLink className="w-3 h-3" />
          </a>
        </footer>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // SCREEN 2: ACTIVE FIRM BILLING & MANAGEMENT PORTAL
  // --------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900 font-sans">
      {/* Top Navigation Bar with PIN Protected Firm Switching */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white shadow-md">
              {activeFirm.prefix_code || 'L1'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-sm tracking-wide">{activeFirm.name}</h1>
                <span className="bg-blue-900/60 text-blue-300 text-[10px] font-mono px-2 py-0.5 rounded-full border border-blue-700/50">
                  {activeFirm.gstin}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">{activeFirm.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className={`hidden md:inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${
              isSupabaseConfigured
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                : 'bg-amber-950/80 text-amber-300 border-amber-700/60'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isSupabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {isSupabaseConfigured ? 'Supabase Cloud' : 'Local Storage'}
            </span>

            {/* Main Page Report Button (Day, Week, Month, Year) */}
            <button
              onClick={() => setShowReportModal(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Financial Reports</span>
            </button>

            {/* Shifting Firm Switcher with PIN */}
            <button
              onClick={() => {
                const other = firms.find(f => f.id !== activeFirm.id);
                if (other) {
                  setTargetFirmId(other.id);
                  setSwitchPin('');
                  setSwitchError('');
                  setIsSwitchingFirm(true);
                }
              }}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 border border-slate-700 transition-all"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-400" /> Switch Firm
            </button>

            <button
              onClick={() => {
                setIsAuthenticated(false);
                setEnteredPin('');
              }}
              className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 border border-rose-500/20 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-slate-200 sticky top-[61px] z-30">
        <div className="max-w-7xl mx-auto px-4 flex gap-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'invoices' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Receipt className="w-4 h-4" /> Bills & Receipts ({firmInvoices.length})
          </button>
          <button
            onClick={() => setActiveTab('billing')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'billing' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> Generate Bill / Purchase
          </button>
          <button
            onClick={() => setActiveTab('statements')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'statements' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Ledger Statements
          </button>
          <button
            onClick={() => setActiveTab('ewb')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'ewb' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Truck className="w-4 h-4 text-blue-600" /> Official e-Way Bill View
          </button>
          <button
            onClick={() => setActiveTab('materials')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'materials' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Boxes className="w-4 h-4" /> Material & Stock Screener ({firmItems.length})
          </button>
          <button
            onClick={() => setActiveTab('parties')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'parties' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" /> Ledgers (Buyers & Dealers) ({firmParties.length})
          </button>
          <button
            onClick={() => setActiveTab('ca_reports')}
            className={`py-3.5 px-1 border-b-2 font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
              activeTab === 'ca_reports' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" /> CA Returns & Tally Pack
          </button>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-6 flex-1 w-full">
        {/* ==================================================================== */}
        {/* TAB 1: EXACT MATCH RECEIPT / INVOICE (SAMPLE GE0134) */}
        {/* ==================================================================== */}
        {activeTab === 'invoices' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-4 space-y-3">
              <div className="flex justify-between items-center mb-1">
                <h3 className="font-bold text-slate-800 text-sm">Bills & Transactions</h3>
                <span className="text-xs text-blue-600 font-semibold">{activeFirm.name}</span>
              </div>

              <div className="space-y-2">
                {firmInvoices.map(inv => {
                  const isPurchase = inv.voucher_type === 'PURCHASE';
                  return (
                    <div
                      key={inv.id}
                      onClick={() => setPreviewInvoice(inv)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        previewInvoice?.id === inv.id
                          ? 'border-blue-600 bg-blue-50/50 shadow-sm ring-1 ring-blue-500'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            isPurchase ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {isPurchase ? 'PURCHASE' : 'SALES'}
                          </span>
                          <span className="font-mono font-bold text-xs text-slate-900">{inv.invoice_number}</span>
                        </div>
                        <span className={`font-mono font-bold text-xs ${isPurchase ? 'text-amber-700' : 'text-blue-700'}`}>
                          {formatINR(inv.grand_total)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700 mt-1 truncate">{inv.party_name}</div>
                      <div className="flex justify-between items-center mt-2 text-[10px] text-slate-400">
                        <span>{inv.invoice_date}</span>
                        {inv.grand_total >= 100000 && !isPurchase && (
                          <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">
                            EWB Ready
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* EXACT MATCH PDF PREVIEW */}
            <div className="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              {previewInvoice ? (
                <div>
                  <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-bold text-slate-700">
                        {previewInvoice.voucher_type === 'PURCHASE' ? 'Dealer Purchase Voucher' : 'Tax Invoice (Standard Form)'}
                      </span>
                      <span className="text-slate-400">|</span>
                      <span>Matches Sample GE0134 Specification</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          const isPur = previewInvoice.voucher_type === 'PURCHASE';
                          const captionText = `*${isPur ? 'PURCHASE BILL' : 'TAX INVOICE'}* 🧾\n\n*Firm:* ${activeFirm.name}\n*${isPur ? 'Dealer' : 'Customer'}:* ${previewInvoice.party_name}\n*Invoice No:* ${previewInvoice.invoice_number}\n*Date:* ${previewInvoice.invoice_date}\n*Taxable Amt:* ${formatINR(previewInvoice.taxable_amount)}\n*GST (CGST+SGST):* ${formatINR(previewInvoice.cgst_amount + previewInvoice.sgst_amount)}\n*Grand Total:* ${formatINR(previewInvoice.grand_total)}\n*Vehicle No:* ${previewInvoice.vehicle_number || 'MH55C7562'}\n\n_Generated via LedgerOne - Phoenix Tech Solutions (www.phoenix-tech.in)_`;
                          const cleanFileName = `${previewInvoice.invoice_number.replace(/[\/\\]/g, '_')}.pdf`;
                          await sharePdfToWhatsApp('invoice-print-container', cleanFileName, captionText);
                        }}
                        className="flex items-center gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl font-bold transition-all shadow"
                      >
                        <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="flex items-center gap-1.5 text-xs bg-slate-950 hover:bg-slate-800 text-white px-4 py-2 rounded-xl font-bold transition-all shadow"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print / Export PDF
                      </button>
                    </div>
                  </div>

                  {/* EXACT PDF FORMAT CONTAINER */}
                  <div id="invoice-print-container" className="border-2 border-black p-4 text-[11px] leading-tight text-black font-sans bg-white select-text">
                    <div className="flex justify-between items-center text-[10px] font-bold pb-1">
                      <div>{previewInvoice.voucher_type === 'PURCHASE' ? 'PURCHASE INWARD VOUCHER' : 'ORIGINAL FOR RECIPIENT'}</div>
                      <div>(U/s 31 of CGST Act & SGST Act R.W. Sec. 20 of IGST Act)</div>
                      <div className="border border-black px-2 py-0.5 uppercase tracking-wide">
                        {previewInvoice.voucher_type === 'PURCHASE' ? 'Purchase Bill' : 'GST Tax Invoice'}
                      </div>
                    </div>

                    <div className="relative text-center pt-2 pb-1 border-t border-black">
                      {activeFirm.logo_url && (
                        <img 
                          src={activeFirm.logo_url} 
                          alt="Firm Logo" 
                          className="absolute left-1 top-2 w-14 h-14 object-contain" 
                        />
                      )}
                      <h1 className="text-xl font-black tracking-wide uppercase">{activeFirm.name}</h1>
                      <div className="font-semibold text-[11px]">{activeFirm.tagline}</div>
                      <div className="text-[10px] text-slate-800 mt-0.5">{activeFirm.address}</div>
                      <div className="text-[10px] text-slate-800">
                        Email: {activeFirm.email} Cell: {activeFirm.contact_numbers}
                      </div>
                    </div>

                    <div className="border-t border-b border-black py-1 px-1 grid grid-cols-3 text-[10px] font-bold">
                      <div>GSTIN : {activeFirm.gstin}</div>
                      <div className="text-center">State Code : {activeFirm.state_code} {activeFirm.state_name}</div>
                      <div className="text-right">PAN No. : {activeFirm.pan}</div>
                    </div>

                    <div className="grid grid-cols-12 border-b border-black">
                      <div className="col-span-6 border-r border-black p-2 space-y-1">
                        <div className="font-bold text-[10.5px]">
                          {previewInvoice.voucher_type === 'PURCHASE' ? 'DEALER / SUPPLIER (SUPPLIED BY) :' : 'BUYER (BILL TO) :'}
                        </div>
                        <div className="font-bold text-xs uppercase">{previewInvoice.party_name}</div>
                        <div className="text-[10px]">{previewInvoice.party_address}</div>
                        <div className="font-bold pt-1 text-[10px]">
                          <div>GSTIN : {previewInvoice.party_gstin || 'UNREGISTERED'}</div>
                          <div>PAN No : {previewInvoice.party_pan || 'N/A'}</div>
                          <div>State Code : {previewInvoice.party_state_code} Maharashtra</div>
                        </div>
                      </div>

                      <div className="col-span-6 p-2 space-y-1 text-[10px]">
                        <div className="grid grid-cols-2">
                          <span className="font-bold">
                            {previewInvoice.voucher_type === 'PURCHASE' ? 'Purchase Bill No :' : 'Tax Invoice No :'}
                          </span>
                          <span className="font-mono font-bold">{previewInvoice.invoice_number}</span>
                        </div>
                        <div className="grid grid-cols-2">
                          <span className="font-bold">Dated :</span>
                          <span>{previewInvoice.invoice_date}</span>
                        </div>
                        <div className="grid grid-cols-2">
                          <span className="font-bold">Challan No & Date :</span>
                          <span>{previewInvoice.challan_number || '-'} dt. {previewInvoice.challan_date || '-'}</span>
                        </div>
                        <div className="grid grid-cols-2">
                          <span className="font-bold">PO No. & Date :</span>
                          <span>{previewInvoice.po_number || '-'} dt. {previewInvoice.po_date || '-'}</span>
                        </div>
                        <div className="grid grid-cols-2">
                          <span className="font-bold">Payment Terms :</span>
                          <span>{previewInvoice.payment_terms || '0 Days Due'}</span>
                        </div>
                        <div className="grid grid-cols-2">
                          <span className="font-bold">Vehicle No :</span>
                          <span className="font-mono font-bold">{previewInvoice.vehicle_number || 'MH55C7562'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Line Items Table */}
                    <table className="w-full text-[10px] border-collapse">
                      <thead>
                        <tr className="border-b border-black font-bold text-center bg-black/5">
                          <th className="p-1 border-r border-black w-8">SN</th>
                          <th className="p-1 border-r border-black text-left">Description of Goods</th>
                          <th className="p-1 border-r border-black w-16">HSN Code</th>
                          <th className="p-1 border-r border-black w-16">Tax %</th>
                          <th className="p-1 border-r border-black w-16">Quantity</th>
                          <th className="p-1 border-r border-black w-12">Unit</th>
                          <th className="p-1 border-r border-black w-16">Rate (₹)</th>
                          <th className="p-1 w-20 text-right">Amount (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewInvoice.items.map((it, idx) => (
                          <tr key={idx} className="border-b border-black/40">
                            <td className="p-1 border-r border-black text-center font-mono">{idx + 1}</td>
                            <td className="p-1 border-r border-black font-semibold">{it.description}</td>
                            <td className="p-1 border-r border-black text-center font-mono">{it.hsn_code}</td>
                            <td className="p-1 border-r border-black text-center">{it.tax_percent}%</td>
                            <td className="p-1 border-r border-black text-right font-mono font-bold">{it.qty}</td>
                            <td className="p-1 border-r border-black text-center">{it.unit}</td>
                            <td className="p-1 border-r border-black text-right font-mono">{it.rate.toFixed(2)}</td>
                            <td className="p-1 text-right font-mono font-bold">{it.amount.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Tax & Grand Total Calculation Section */}
                    <div className="grid grid-cols-12 border-b border-black text-[10px]">
                      <div className="col-span-7 p-2 border-r border-black flex flex-col justify-between">
                        <div>
                          <div className="font-bold text-[9.5px]">Amount Chargeable (in words) :</div>
                          <div className="font-serif italic font-bold capitalize mt-1 text-slate-900">
                            INR {numberToIndianWords(previewInvoice.grand_total)}
                          </div>
                        </div>

                        {previewInvoice.delivery_address && (
                          <div className="mt-3 pt-2 border-t border-dashed border-black/50 text-[9px]">
                            <span className="font-bold">Delivery Destination (Site / Unloading): </span>
                            <span>{previewInvoice.delivery_address}</span>
                          </div>
                        )}
                      </div>

                      <div className="col-span-5 text-[10px]">
                        <div className="flex justify-between p-1 border-b border-black/40">
                          <span>Sub Total</span>
                          <span className="font-mono">{previewInvoice.sub_total.toFixed(2)}</span>
                        </div>
                        {previewInvoice.transport_charges > 0 && (
                          <div className="flex justify-between p-1 border-b border-black/40">
                            <span>Transport / Freight</span>
                            <span className="font-mono">{previewInvoice.transport_charges.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between p-1 border-b border-black/40 font-bold bg-black/5">
                          <span>Taxable Amount</span>
                          <span className="font-mono">{previewInvoice.taxable_amount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between p-1 border-b border-black/40">
                          <span>C-Gst {previewInvoice.cgst_percent}% On Amt : {previewInvoice.taxable_amount.toFixed(2)}</span>
                          <span className="font-mono">{previewInvoice.cgst_amount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between p-1 border-b border-black/40">
                          <span>S-Gst {previewInvoice.sgst_percent}% On Amt : {previewInvoice.taxable_amount.toFixed(2)}</span>
                          <span className="font-mono">{previewInvoice.sgst_amount.toFixed(2)}</span>
                        </div>
                        {previewInvoice.rounding !== 0 && (
                          <div className="flex justify-between p-1 border-b border-black/40">
                            <span>Rounding (+/-)</span>
                            <span className="font-mono">{previewInvoice.rounding.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between p-1 bg-black/5 font-black text-[11px]">
                          <strong>Grand Total</strong>
                          <span className="font-mono font-extrabold">{previewInvoice.grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-1 border-b border-black text-[8.5px] leading-tight text-justify">
                      I / we certify that our registration certificate under the GST Act, 2017 is in force on the date on which the supply of goods specified in this Tax Invoice is made by me/us & the transaction of supply covered by this Tax Invoice had been effected by me/us & it shall be accounted for in the turnover of supplies while filing of return & the due tax if any payable on the supplies has been paid or shall be paid.
                    </div>

                    <div className="grid grid-cols-12 text-[9.5px]">
                      <div className="col-span-5 p-1 border-r border-black space-y-0.5">
                        <div className="font-bold uppercase">TERMS & CONDITIONS :</div>
                        <div>Subject to Pune Jurisdiction Only</div>
                        <div className="text-[8.5px]">Payment to be made by A/c. Payee Cheque or Electronic Transfer Only.</div>
                        <div className="pt-1 font-bold">
                          <div>{activeFirm.bank_name.toUpperCase()}</div>
                          <div>A/C NO. :- {activeFirm.bank_account_no}</div>
                          <div>IFS CODE :- {activeFirm.bank_ifsc}</div>
                          <div>BRANCH :- {activeFirm.bank_branch.toUpperCase()}</div>
                        </div>
                      </div>

                      <div className="col-span-3 p-1 border-r border-black flex flex-col justify-between text-center">
                        <div className="text-[8px]">Issued On : {previewInvoice.invoice_date}</div>
                        <div className="border-t border-dashed border-black pt-1">
                          Receiver's Signature/Mob No.
                        </div>
                      </div>

                      <div className="col-span-4 p-1 flex flex-col justify-between text-center relative">
                        <div className="font-bold">For {activeFirm.name}</div>
                        
                        {/* Sample Extracted Stamp and Signature Integration */}
                        <div className="h-12 flex items-center justify-center gap-2">
                          {activeFirm.signature_url && (
                            <img src={activeFirm.signature_url} alt="Signature" className="h-10 object-contain" />
                          )}
                          {activeFirm.stamp_url && (
                            <img src={activeFirm.stamp_url} alt="Stamp" className="h-12 object-contain" />
                          )}
                        </div>

                        <div className="border-t border-dashed border-black pt-1 font-bold">
                          Authorised Signatory
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">Select an invoice to preview</div>
              )}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 2: GENERATE NEW BILL / PURCHASE (SALES TO CONTRACTOR OR PURCHASE FROM DEALER) */}
        {/* ==================================================================== */}
        {activeTab === 'billing' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-blue-600" /> New Transaction Entry - {activeFirm.name}
                </h2>
                <p className="text-xs text-slate-500">Auto numbering format: {getAutoInvoiceNumber(voucherType)}</p>
              </div>

              {/* Toggle SALES vs PURCHASE */}
              <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setVoucherType('SALES')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    voucherType === 'SALES'
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" /> Sales (To Contractor)
                </button>
                <button
                  type="button"
                  onClick={() => setVoucherType('PURCHASE')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    voucherType === 'PURCHASE'
                      ? 'bg-amber-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ArrowDownRight className="w-4 h-4" /> Purchase (From Dealer)
                </button>
              </div>
            </div>

            {/* Quick Action Buttons for adding Ledgers & Materials */}
            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <span className="font-semibold text-slate-700">
                {voucherType === 'SALES' ? 'Billing Outward to Contractor' : 'Expense / Purchase Inward from Steel / Pipe Dealer'}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setNewPartyType(voucherType === 'PURCHASE' ? 'DEALER_SUPPLIER' : 'BUYER');
                    setShowAddPartyModal(true);
                  }}
                  className="bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all"
                >
                  + Add New {voucherType === 'PURCHASE' ? 'Dealer Ledger' : 'Buyer Ledger'}
                </button>
                <button
                  onClick={() => setShowAddItemModal(true)}
                  className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all"
                >
                  + Add New Material Master
                </button>
              </div>
            </div>

            {/* Invoice & Buyer Details */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {voucherType === 'PURCHASE' ? 'Select Dealer / Supplier Ledger' : 'Select Buyer / Contractor Ledger'}
                </label>
                <select
                  value={selectedPartyId}
                  onChange={(e) => setSelectedPartyId(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 bg-white font-medium"
                >
                  {firmParties
                    .filter(p => voucherType === 'PURCHASE' ? p.party_type === 'DEALER_SUPPLIER' : (p.party_type === 'BUYER' || !p.party_type))
                    .map(p => (
                      <option key={p.id} value={p.id}>{p.legal_name} ({p.gstin || 'URP'})</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {voucherType === 'PURCHASE' ? 'Purchase Bill No. (Auto / Supplier Bill)' : 'Invoice Number (Auto)'}
                </label>
                <input
                  type="text"
                  value={invoiceNoCustom}
                  onChange={(e) => setInvoiceNoCustom(e.target.value)}
                  placeholder={`Auto: ${getAutoInvoiceNumber(voucherType)}`}
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 font-mono bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Dispatch / Transport Vehicle No.</label>
                <input
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                  placeholder="e.g. MH55C7562"
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 font-mono bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Transport Charges (₹)</label>
                <input
                  type="number"
                  value={transportCharges}
                  onChange={(e) => setTransportCharges(Number(e.target.value))}
                  placeholder="0"
                  className="w-full text-xs border border-slate-300 rounded-xl p-2.5 font-mono bg-white"
                />
              </div>
            </div>

            {/* Line Items (Dynamic Add / Edit Materials directly in text boxes) */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 uppercase">Materials & Line Items</span>
                <button
                  onClick={() => setBillLines([...billLines, {
                    description: '',
                    hsnCode: '7308',
                    qty: 1,
                    unit: 'NOS',
                    rate: 0,
                    discountPercent: 0
                  }])}
                  className="text-xs text-blue-600 hover:text-blue-800 font-bold"
                >
                  + Add Another Row
                </button>
              </div>

              <div className="space-y-2">
                {billLines.map((line, idx) => (
                  <div key={idx} className="bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <label className="block text-[10px] text-slate-500 mb-0.5">Material Description</label>
                      <input
                        type="text"
                        value={line.description}
                        onChange={(e) => {
                          const updated = [...billLines];
                          updated[idx].description = e.target.value;
                          setBillLines(updated);
                        }}
                        className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white font-medium"
                        placeholder="e.g. Ledger 2000mm or MS Platform"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-500 mb-0.5">HSN Code</label>
                      <input
                        type="text"
                        value={line.hsnCode}
                        onChange={(e) => {
                          const updated = [...billLines];
                          updated[idx].hsnCode = e.target.value;
                          setBillLines(updated);
                        }}
                        className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-center font-mono"
                        placeholder="7308"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-500 mb-0.5">Quantity ({line.unit})</label>
                      <input
                        type="number"
                        value={line.qty}
                        onChange={(e) => {
                          const updated = [...billLines];
                          updated[idx].qty = Number(e.target.value);
                          setBillLines(updated);
                        }}
                        className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-right font-mono"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block text-[10px] text-slate-500 mb-0.5">Rate (₹)</label>
                      <input
                        type="number"
                        value={line.rate}
                        onChange={(e) => {
                          const updated = [...billLines];
                          updated[idx].rate = Number(e.target.value);
                          setBillLines(updated);
                        }}
                        className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-right font-mono"
                      />
                    </div>

                    <div className="col-span-1 text-center pt-3">
                      {billLines.length > 1 && (
                        <button
                          onClick={() => setBillLines(billLines.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Editable Tax Rates (8. Editable SGST & CGST Percentages and Final Grand Total) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-700 uppercase">GST Tax Rate Customization</span>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">C-GST Rate (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={cgstRate}
                      onChange={(e) => setCgstRate(Number(e.target.value))}
                      className="w-full text-xs border border-slate-300 rounded-lg p-2 font-mono bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">S-GST Rate (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={sgstRate}
                      onChange={(e) => setSgstRate(Number(e.target.value))}
                      className="w-full text-xs border border-slate-300 rounded-lg p-2 font-mono bg-white"
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-500">
                  Standard Maharashtra local rate is 9% CGST + 9% SGST (18% total). Adjust rates here if billing other slabs (e.g. 2.5% + 2.5% = 5%, 6% + 6% = 12%, 14% + 14% = 28%).
                </div>
              </div>

              {/* Total Summary */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Sub Total:</span>
                  <span className="font-mono font-bold">{formatINR(subTotal)}</span>
                </div>
                {transportCharges > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Transport Charges:</span>
                    <span className="font-mono font-bold">{formatINR(transportCharges)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Taxable Amount:</span>
                  <span className="font-mono">{formatINR(taxableAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>CGST ({cgstRate}%):</span>
                  <span className="font-mono">{formatINR(cgstAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST ({sgstRate}%):</span>
                  <span className="font-mono">{formatINR(sgstAmount)}</span>
                </div>
                {rounding !== 0 && (
                  <div className="flex justify-between text-slate-500 text-[11px]">
                    <span>Round off:</span>
                    <span className="font-mono">{rounding > 0 ? `+${rounding}` : rounding}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-300 font-black text-sm text-blue-700">
                  <span>Grand Total:</span>
                  <span className="font-mono">{formatINR(grandTotal)}</span>
                </div>
                <div className="text-[10px] text-slate-500 capitalize italic">
                  INR {numberToIndianWords(grandTotal)}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                onClick={handleSaveInvoice}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2 text-sm"
              >
                <CheckCircle2 className="w-4 h-4" /> Save {voucherType === 'PURCHASE' ? 'Purchase Inward Entry' : 'Tax Invoice'} to DB
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 3: MATERIAL MASTERS & STOCK SCREENER */}
        {/* ==================================================================== */}
        {activeTab === 'materials' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Boxes className="w-5 h-5 text-blue-600" /> Material Masters & Stock Screener - {activeFirm.name}
                </h2>
                <p className="text-xs text-slate-500">Real-time stock level monitoring, reorder alerts, and rate screener</p>
              </div>
              <button
                onClick={() => setShowAddItemModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow"
              >
                + Add New Material Master
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 uppercase font-bold">Total Stock SKUs</span>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{firmItems.length}</div>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-xs text-emerald-700 uppercase font-bold">Adequate Stock</span>
                <div className="text-2xl font-bold font-mono text-emerald-800 mt-1">
                  {firmItems.filter(it => (it.current_stock_qty || 0) > (it.reorder_level || 0)).length}
                </div>
              </div>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <span className="text-xs text-amber-700 uppercase font-bold">Low Stock / Reorder Alert</span>
                <div className="text-2xl font-bold font-mono text-amber-800 mt-1">
                  {firmItems.filter(it => (it.current_stock_qty || 0) <= (it.reorder_level || 0)).length}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="p-3">Material Name</th>
                    <th className="p-3">HSN Code</th>
                    <th className="p-3">Unit</th>
                    <th className="p-3 text-right">Selling Rate (₹)</th>
                    <th className="p-3 text-right">Purchase Rate (₹)</th>
                    <th className="p-3 text-right">In Stock Qty</th>
                    <th className="p-3 text-center">Stock Screener Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {firmItems.map(it => {
                    const stock = it.current_stock_qty || 0;
                    const reorder = it.reorder_level || 20;
                    const isLow = stock <= reorder;

                    return (
                      <tr key={it.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-semibold">{it.name}</td>
                        <td className="p-3 font-mono">{it.hsn_code}</td>
                        <td className="p-3">{it.unit}</td>
                        <td className="p-3 text-right font-mono font-bold text-blue-700">
                          {((it.standard_selling_rate || 0)).toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-mono text-amber-700">
                          {((it.standard_purchase_rate || 0)).toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-sm">
                          {stock} {it.unit}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isLow ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isLow ? `Low Stock (<= ${reorder})` : 'In Stock'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => {
                              setStockModalItem(it);
                              setStockAdjustment(0);
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                          >
                            Adjust Stock
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 4: PARTY LEDGERS (BUYERS & DEALERS) */}
        {/* ==================================================================== */}
        {activeTab === 'parties' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Ledgers (Buyers & Dealers) - {activeFirm.name}</h2>
                <p className="text-xs text-slate-500">Contractors, builders, and steel/pipe dealer accounts stored in DB</p>
              </div>
              <button
                onClick={() => {
                  setNewPartyType('BUYER');
                  setShowAddPartyModal(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow"
              >
                + Add New Ledger
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {firmParties.map(p => {
                const isDealer = p.party_type === 'DEALER_SUPPLIER';

                return (
                  <div key={p.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
                    <div className="flex justify-between items-start">
                      <div className="font-bold text-sm text-slate-900">{p.legal_name}</div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        isDealer ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {isDealer ? 'DEALER / SUPPLIER' : 'BUYER / CONTRACTOR'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 font-mono">
                      GSTIN: <strong>{p.gstin || 'UNREGISTERED'}</strong> | PAN: <strong>{p.pan || 'N/A'}</strong>
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Billing Address:</strong> {p.address}
                    </div>
                    {p.delivery_site && (
                      <div className="text-xs text-slate-600">
                        <strong>Delivery Site (Ship-To):</strong> {p.delivery_site}
                      </div>
                    )}
                    {p.contact_person && (
                      <div className="text-xs text-slate-500">
                        Attn: {p.contact_person} {p.phone && `(${p.phone})`}
                      </div>
                    )}
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setSelectedStatementPartyId(p.id);
                          setActiveTab('statements');
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1"
                      >
                        View Statement <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TAB 4: LEDGER STATEMENTS (VENDOR PURCHASE STATEMENT & CUSTOMER SALES) */}
        {/* ==================================================================== */}
        {activeTab === 'statements' && (
          <StatementTab
            activeFirm={activeFirm}
            firmParties={firmParties}
            selectedStatementParty={selectedStatementParty}
            setSelectedStatementPartyId={setSelectedStatementPartyId}
            statementEntries={statementEntries}
            statementTotalDebit={statementTotalDebit}
            statementTotalCredit={statementTotalCredit}
            closingBalance={closingBalance}
            closingType={closingType}
          />
        )}

        {/* ==================================================================== */}
        {/* TAB 5: OFFICIAL E-WAY BILL VIEW (MATCHING SAMPLE PDF) */}
        {/* ==================================================================== */}
        {activeTab === 'ewb' && (
          <EwbTab
            activeFirm={activeFirm}
            firmInvoices={firmInvoices}
          />
        )}

        {/* ==================================================================== */}
        {/* TAB 6: CA GST & TALLY PACK (SALES + DEALER PURCHASES FOR ITC) */}
        {/* ==================================================================== */}
        {activeTab === 'ca_reports' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" /> CA Returns, Audit Working & Tally Prime Pack
                </h2>
                <p className="text-xs text-slate-500">Both Sales & Dealer Purchase entries included for CA filing & ITC claims</p>
              </div>
              <div className="text-xs text-slate-500">Firm: <strong>{activeFirm.name}</strong></div>
            </div>

            {/* Quick Summary Cards for CA */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
                <span className="text-[11px] font-bold text-blue-700 uppercase">Total Sales Turnover</span>
                <div className="text-lg font-black font-mono text-blue-900 mt-1">
                  {formatINR(firmInvoices.filter(i => (i.voucher_type || 'SALES') === 'SALES').reduce((acc, c) => acc + c.grand_total, 0))}
                </div>
                <div className="text-[10px] text-blue-600 mt-0.5">Outward Supplies (GSTR-1)</div>
              </div>

              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <span className="text-[11px] font-bold text-amber-700 uppercase">Dealer Purchases (Expense)</span>
                <div className="text-lg font-black font-mono text-amber-900 mt-1">
                  {formatINR(firmInvoices.filter(i => i.voucher_type === 'PURCHASE').reduce((acc, c) => acc + c.grand_total, 0))}
                </div>
                <div className="text-[10px] text-amber-600 mt-0.5">Inward Supplies (ITC Claimable)</div>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <span className="text-[11px] font-bold text-emerald-700 uppercase">Eligible ITC (Tax on Purchases)</span>
                <div className="text-lg font-black font-mono text-emerald-900 mt-1">
                  {formatINR(firmInvoices.filter(i => i.voucher_type === 'PURCHASE').reduce((acc, c) => acc + c.cgst_amount + c.sgst_amount, 0))}
                </div>
                <div className="text-[10px] text-emerald-600 mt-0.5">Reduces Net GST Payable</div>
              </div>

              <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                <span className="text-[11px] font-bold text-purple-700 uppercase">Net GST Payable</span>
                <div className="text-lg font-black font-mono text-purple-900 mt-1">
                  {formatINR(
                    Math.max(0,
                      firmInvoices.filter(i => (i.voucher_type || 'SALES') === 'SALES').reduce((acc, c) => acc + c.cgst_amount + c.sgst_amount, 0) -
                      firmInvoices.filter(i => i.voucher_type === 'PURCHASE').reduce((acc, c) => acc + c.cgst_amount + c.sgst_amount, 0)
                    )
                  )}
                </div>
                <div className="text-[10px] text-purple-600 mt-0.5">After ITC Set-off</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-bold text-blue-600 uppercase">GST Portal Offline Tool</div>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">GSTR-1 JSON Payload</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Directly loadable into the GST offline tool for B2B supplies, HSN summaries, and invoice serial count.
                  </p>
                </div>
                <button
                  onClick={() => {
                    const salesInvs = firmInvoices.filter(i => (i.voucher_type || 'SALES') === 'SALES');
                    const gstr1 = {
                      gstin: activeFirm.gstin,
                      fp: "112026",
                      version: "GSTR1_V2.0",
                      b2b: salesInvs.map(inv => ({
                        ctin: inv.party_gstin || "URP",
                        inv: [{
                          inum: inv.invoice_number,
                          idt: inv.invoice_date,
                          val: inv.grand_total,
                          pos: inv.party_state_code,
                          rchrg: "N",
                          itms: inv.items.map((it, idx) => ({
                            num: idx + 1,
                            itm_det: {
                              rt: it.tax_percent,
                              txval: it.amount,
                              camt: Math.round(it.amount * 0.09 * 100) / 100,
                              samt: Math.round(it.amount * 0.09 * 100) / 100,
                              iamt: 0
                            }
                          }))
                        }]
                      }))
                    };
                    const blob = new Blob([JSON.stringify(gstr1, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `GSTR1_${activeFirm.name.replace(/\s+/g, '_')}_112026.json`;
                    a.click();
                  }}
                  className="w-full text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" /> Download GSTR-1 JSON
                </button>
              </div>

              <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-bold text-amber-600 uppercase">Tally Prime Interop</div>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">Tally Prime Import XML</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Full XML envelope for Tally Prime with both Sales and Purchase vouchers balanced.
                  </p>
                </div>
                <button
                  onClick={() => {
                    let xml = `<?xml version="1.0" encoding="utf-8"?>\n<ENVELOPE>\n  <HEADER>\n    <TALLYREQUEST>Import Data</TALLYREQUEST>\n  </HEADER>\n  <BODY>\n    <IMPORTDATA>\n      <REQUESTDATA>\n`;
                    firmInvoices.forEach(inv => {
                      const vchType = inv.voucher_type === 'PURCHASE' ? 'Purchase' : 'Sales';
                      xml += `        <TALLYMESSAGE xmlns:UDF="TallyUDF">\n          <VOUCHER VCHTYPE="${vchType}" ACTION="Create">\n            <VOUCHERNUMBER>${inv.invoice_number}</VOUCHERNUMBER>\n            <DATE>${inv.invoice_date.replace(/-/g, '')}</DATE>\n            <ALLLEDGERENTRIES.LIST>\n              <LEDGERNAME>${inv.party_name}</LEDGERNAME>\n              <ISDEEMEDPOSITIVE>${vchType === 'Sales' ? 'Yes' : 'No'}</ISDEEMEDPOSITIVE>\n              <AMOUNT>${inv.grand_total.toFixed(2)}</AMOUNT>\n            </ALLLEDGERENTRIES.LIST>\n          </VOUCHER>\n        </TALLYMESSAGE>\n`;
                    });
                    xml += `      </REQUESTDATA>\n    </IMPORTDATA>\n  </BODY>\n</ENVELOPE>`;
                    const blob = new Blob([xml], { type: 'text/xml' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `Tally_Import_${activeFirm.name.replace(/\s+/g, '_')}.xml`;
                    a.click();
                  }}
                  className="w-full text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" /> Download Tally XML
                </button>
              </div>

              <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-bold text-emerald-600 uppercase">CA Audit Working</div>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">CA Transactions & ITC CSV</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Comprehensive spreadsheet containing both Sales & Dealer Purchases for CA audit and filing.
                  </p>
                </div>
                <button
                  onClick={() => {
                    let csv = "Voucher Type,Invoice / Bill Number,Date,Challan No,Party Name,Party GSTIN,Taxable Amount,Transport Charges,CGST,SGST,Rounding,Grand Total\n";
                    firmInvoices.forEach(i => {
                      csv += `"${i.voucher_type || 'SALES'}","${i.invoice_number}","${i.invoice_date}","${i.challan_number || ''}","${i.party_name}","${i.party_gstin || 'URP'}",${i.taxable_amount},${i.transport_charges},${i.cgst_amount},${i.sgst_amount},${i.rounding},${i.grand_total}\n`;
                    });
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `CA_Audit_Register_${activeFirm.name.replace(/\s+/g, '_')}.csv`;
                    a.click();
                  }}
                  className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" /> Download CA Register CSV
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mandatory Developer Footer */}
      <footer className="text-center py-4 border-t border-slate-200 bg-white text-xs text-slate-500 mt-auto">
        Developed and managed by{' '}
        <a
          href="https://www.phoenix-tech.in"
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1 transition-colors underline"
        >
          Phoenix Tech Solutions, Hadapsar, Pune <ExternalLink className="w-3 h-3" />
        </a>
      </footer>

      {/* ---------------------------------------------------------------------- */}
      {/* MODAL 1: SWITCH FIRM PIN VERIFICATION */}
      {/* ---------------------------------------------------------------------- */}
      {isSwitchingFirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 text-white">
            <div className="text-center">
              <KeyRound className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <h3 className="font-bold text-base">Enter Destination Firm PIN</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Switching to: <strong>{firms.find(f => f.id === targetFirmId)?.name}</strong>
              </p>
            </div>

            <form onSubmit={handleSwitchFirmWithPin} className="space-y-4">
              <input
                type="password"
                maxLength={4}
                value={switchPin}
                onChange={(e) => setSwitchPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-3 text-center font-mono text-2xl tracking-[0.5em] text-white focus:outline-none focus:border-blue-500"
                autoFocus
              />

              {switchError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                  {switchError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsSwitchingFirm(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 rounded-xl text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={switchPin.length !== 4}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs transition-all shadow"
                >
                  Verify & Switch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* MODAL 2: ADD NEW PARTY / DEALER LEDGER */}
      {/* ---------------------------------------------------------------------- */}
      {showAddPartyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Add New Account Ledger</h3>
              <button onClick={() => setShowAddPartyModal(false)} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Account Category</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewPartyType('BUYER')}
                    className={`p-2 rounded-xl border text-center font-bold ${
                      newPartyType === 'BUYER' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Buyer / Contractor (Customer)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewPartyType('DEALER_SUPPLIER')}
                    className={`p-2 rounded-xl border text-center font-bold ${
                      newPartyType === 'DEALER_SUPPLIER' ? 'border-amber-600 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    Dealer / Supplier (Vendor)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Legal Company / Firm Name *</label>
                <input
                  type="text"
                  value={newPartyName}
                  onChange={(e) => setNewPartyName(e.target.value)}
                  placeholder="e.g. Pristine Properties LLP or Mahalaxmi Steel"
                  className="w-full border border-slate-300 rounded-xl p-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={newPartyGstin}
                    onChange={(e) => setNewPartyGstin(e.target.value.toUpperCase())}
                    placeholder="27XXXXXXXXXXXXX"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">PAN Number</label>
                  <input
                    type="text"
                    value={newPartyPan}
                    onChange={(e) => setNewPartyPan(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Official Registered Address</label>
                <textarea
                  value={newPartyAddress}
                  onChange={(e) => setNewPartyAddress(e.target.value)}
                  placeholder="Office/Factory full address with Pin code..."
                  rows={2}
                  className="w-full border border-slate-300 rounded-xl p-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Delivery Destination / Site Location</label>
                <input
                  type="text"
                  value={newPartySite}
                  onChange={(e) => setNewPartySite(e.target.value)}
                  placeholder="Site name and address if different from billing..."
                  className="w-full border border-slate-300 rounded-xl p-2.5"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddPartyModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddNewParty}
                disabled={!newPartyName.trim()}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs shadow"
              >
                Save Ledger to DB
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* MODAL 3: ADD NEW MATERIAL MASTER (WITH STOCK DETAILS) */}
      {/* ---------------------------------------------------------------------- */}
      {showAddItemModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Add Material & Stock Item</h3>
              <button onClick={() => setShowAddItemModal(false)} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Material Name *</label>
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="e.g. Scaffolding Base Plate 150mm"
                  className="w-full border border-slate-300 rounded-xl p-2.5"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={newItemHsn}
                    onChange={(e) => setNewItemHsn(e.target.value)}
                    placeholder="7308"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Unit of Measure</label>
                  <select
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2.5 bg-white"
                  >
                    <option value="NOS">NOS (Numbers)</option>
                    <option value="KG">KG (Kilograms)</option>
                    <option value="MTR">MTR (Meters)</option>
                    <option value="SET">SET (Sets)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Selling Rate (₹)</label>
                  <input
                    type="number"
                    value={newItemSellingRate}
                    onChange={(e) => setNewItemSellingRate(Number(e.target.value))}
                    placeholder="0"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Purchase Rate (₹)</label>
                  <input
                    type="number"
                    value={newItemPurchaseRate}
                    onChange={(e) => setNewItemPurchaseRate(Number(e.target.value))}
                    placeholder="0"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Current Stock Qty</label>
                  <input
                    type="number"
                    value={newItemStockQty}
                    onChange={(e) => setNewItemStockQty(Number(e.target.value))}
                    placeholder="0"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Reorder Alert Level</label>
                  <input
                    type="number"
                    value={newItemReorderLevel}
                    onChange={(e) => setNewItemReorderLevel(Number(e.target.value))}
                    placeholder="20"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddItemModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddNewMaterial}
                disabled={!newItemName.trim()}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs shadow"
              >
                Save Material to DB
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* MODAL 4: QUICK STOCK ADJUSTMENT */}
      {/* ---------------------------------------------------------------------- */}
      {stockModalItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Adjust Stock Quantity</h3>
              <button onClick={() => setStockModalItem(null)} className="text-slate-400 hover:text-slate-600 text-lg">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-900">{stockModalItem.name}</div>
                <div className="text-slate-500 mt-1">
                  Current Stock: <strong className="font-mono text-black">{stockModalItem.current_stock_qty || 0} {stockModalItem.unit}</strong>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  Quantity to Add (+) or Deduct (-)
                </label>
                <input
                  type="number"
                  value={stockAdjustment}
                  onChange={(e) => setStockAdjustment(Number(e.target.value))}
                  placeholder="e.g. +50 or -10"
                  className="w-full border border-slate-300 rounded-xl p-2.5 font-mono text-center text-lg"
                  autoFocus
                />
              </div>

              <div className="text-slate-500 text-[11px] text-center">
                New Stock Balance will be:{' '}
                <strong className="font-mono text-black">
                  {Math.max(0, (stockModalItem.current_stock_qty || 0) + stockAdjustment)} {stockModalItem.unit}
                </strong>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStockModalItem(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStockAdjustment}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs shadow"
              >
                Confirm Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------------- */}
      {/* MODAL: TIME-PERIOD FINANCIAL REPORT (DAY, WEEK, MONTH, YEAR, CUSTOM) */}
      {/* ---------------------------------------------------------------------- */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        activeFirm={activeFirm}
        allFirmInvoices={firmInvoices}
      />
    </div>
  );
}
