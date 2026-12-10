'use client';

import React, { useState, useMemo } from 'react';
import { BarChart3, Printer, Download, Share2, Calendar, Filter } from 'lucide-react';
import { Firm, Invoice } from '../lib/supabase';
import { formatINR } from '../lib/formatters';
import { sharePdfToWhatsApp } from '../lib/pdfHelper';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeFirm: Firm;
  allFirmInvoices: Invoice[];
}

export default function ReportModal({
  isOpen,
  onClose,
  activeFirm,
  allFirmInvoices
}: ReportModalProps) {
  const [reportPeriod, setReportPeriod] = useState<'day' | 'week' | 'month' | 'year' | 'custom'>('month');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-11-30');

  // Filter transactions dynamically
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    return allFirmInvoices.filter(inv => {
      const invDate = new Date(inv.invoice_date);

      if (reportPeriod === 'day') {
        const diffMs = now.getTime() - invDate.getTime();
        return diffMs / (1000 * 60 * 60 * 24) <= 1;
      } else if (reportPeriod === 'week') {
        const diffMs = now.getTime() - invDate.getTime();
        return diffMs / (1000 * 60 * 60 * 24) <= 7;
      } else if (reportPeriod === 'month') {
        const diffMs = now.getTime() - invDate.getTime();
        return diffMs / (1000 * 60 * 60 * 24) <= 30;
      } else if (reportPeriod === 'year') {
        const diffMs = now.getTime() - invDate.getTime();
        return diffMs / (1000 * 60 * 60 * 24) <= 365;
      } else if (reportPeriod === 'custom') {
        const start = new Date(customStartDate);
        const end = new Date(customEndDate);
        end.setHours(23, 59, 59);
        return invDate >= start && invDate <= end;
      }
      return true;
    });
  }, [allFirmInvoices, reportPeriod, customStartDate, customEndDate]);

  const reportTotalSales = filteredTransactions
    .filter(i => (i.voucher_type || 'SALES') === 'SALES')
    .reduce((sum, i) => sum + i.grand_total, 0);

  const reportTotalPurchases = filteredTransactions
    .filter(i => i.voucher_type === 'PURCHASE')
    .reduce((sum, i) => sum + i.grand_total, 0);

  const reportTotalTaxable = filteredTransactions.reduce((sum, i) => sum + i.taxable_amount, 0);
  const reportTotalGST = filteredTransactions.reduce((sum, i) => sum + i.cgst_amount + i.sgst_amount, 0);

  const periodLabel = reportPeriod === 'custom' 
    ? `${customStartDate} to ${customEndDate}`
    : reportPeriod === 'day' ? 'Today' : reportPeriod === 'week' ? 'This Week' : reportPeriod === 'month' ? 'This Month' : 'FY 2026-27';

  // Download CSV Spreadsheet Report
  const handleDownloadCSV = () => {
    let csv = "Period,Voucher Type,Invoice / Bill Number,Date,Challan No,Party Name,Party GSTIN,Taxable Amount,Transport Charges,CGST,SGST,Rounding,Grand Total\n";
    filteredTransactions.forEach(i => {
      csv += `"${periodLabel}","${i.voucher_type || 'SALES'}","${i.invoice_number}","${i.invoice_date}","${i.challan_number || ''}","${i.party_name}","${i.party_gstin || 'URP'}",${i.taxable_amount},${i.transport_charges},${i.cgst_amount},${i.sgst_amount},${i.rounding},${i.grand_total}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Financial_Report_${activeFirm.name.replace(/\s+/g, '_')}_${reportPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // WhatsApp Share Summary Report with PDF
  const handleShareReportWhatsApp = async () => {
    const text = `📊 *FINANCIAL REPORT SUMMARY - ${activeFirm.name}*\n*GSTIN:* ${activeFirm.gstin}\n*Period:* ${periodLabel}\n---------------------------------\n*Total Sales Outward:* ${formatINR(reportTotalSales)}\n*Dealer Purchases:* ${formatINR(reportTotalPurchases)}\n*Net Taxable Amount:* ${formatINR(reportTotalTaxable)}\n*Total GST Collected/Paid:* ${formatINR(reportTotalGST)}\n*Total Transactions:* ${filteredTransactions.length} records\n---------------------------------\n_Generated via LedgerOne - Phoenix Tech Solutions (www.phoenix-tech.in)_`;
    const cleanFileName = `Financial_Report_${activeFirm.name.replace(/[\/\s\\]+/g, '_')}_${reportPeriod}.pdf`;
    await sharePdfToWhatsApp('report-print-container', cleanFileName, text);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-4xl w-full space-y-5 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex justify-between items-center pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              <span>Financial Audit &amp; Performance Report</span>
            </h3>
            <p className="text-xs text-slate-500">
              {activeFirm.name} | View transactions, download CA spreadsheet, or share on WhatsApp
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl font-bold p-1 rounded-lg"
          >
            ✕
          </button>
        </div>

        {/* Time Period Filter Tabs & Custom Date Inputs */}
        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Report Type:
            </span>
            <button
              onClick={() => setReportPeriod('day')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reportPeriod === 'day' ? 'bg-blue-600 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Today / Day
            </button>
            <button
              onClick={() => setReportPeriod('week')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reportPeriod === 'week' ? 'bg-blue-600 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => setReportPeriod('month')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reportPeriod === 'month' ? 'bg-blue-600 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setReportPeriod('year')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reportPeriod === 'year' ? 'bg-blue-600 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Financial Year (FY 26-27)
            </button>
            <button
              onClick={() => setReportPeriod('custom')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                reportPeriod === 'custom' ? 'bg-blue-600 text-white shadow' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              📅 Custom Date Range
            </button>
          </div>

          {/* Custom Date Range Selectors */}
          {reportPeriod === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-600">From Date:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="border border-slate-300 rounded-lg p-1.5 bg-white font-mono"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-600">To Date:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="border border-slate-300 rounded-lg p-1.5 bg-white font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* Report Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200">
            <span className="text-xs font-bold text-blue-700 uppercase">Sales Outward ({periodLabel})</span>
            <div className="text-2xl font-black font-mono text-blue-900 mt-1">{formatINR(reportTotalSales)}</div>
            <div className="text-[10px] text-blue-600 mt-0.5">
              {filteredTransactions.filter(i => (i.voucher_type || 'SALES') === 'SALES').length} Bills issued
            </div>
          </div>

          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200">
            <span className="text-xs font-bold text-amber-700 uppercase">Dealer Purchases ({periodLabel})</span>
            <div className="text-2xl font-black font-mono text-amber-900 mt-1">{formatINR(reportTotalPurchases)}</div>
            <div className="text-[10px] text-amber-600 mt-0.5">
              {filteredTransactions.filter(i => i.voucher_type === 'PURCHASE').length} Purchases recorded
            </div>
          </div>

          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
            <span className="text-xs font-bold text-emerald-700 uppercase">GST Tax Volume ({periodLabel})</span>
            <div className="text-2xl font-black font-mono text-emerald-900 mt-1">{formatINR(reportTotalGST)}</div>
            <div className="text-[10px] text-emerald-600 mt-0.5">CGST + SGST Volume</div>
          </div>
        </div>

        {/* Action Buttons: Download CSV, Share WhatsApp, Print */}
        <div className="flex flex-wrap justify-between items-center gap-2 pt-1">
          <div className="text-xs font-bold text-slate-700">
            Transactions Breakdown ({filteredTransactions.length} Records)
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadCSV}
              className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3 py-1.5 rounded-xl border border-slate-300 transition-all"
            >
              <Download className="w-3.5 h-3.5" /> Download CSV
            </button>

            <button
              onClick={handleShareReportWhatsApp}
              className="flex items-center gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-xl shadow transition-all"
            >
              <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 text-xs bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-xl shadow transition-all"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
          </div>
        </div>

        {/* Transactions Table */}
        <div id="report-print-container" className="overflow-x-auto border border-slate-200 rounded-2xl bg-white p-2">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 font-bold text-slate-700">
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Type</th>
                <th className="p-2.5">Voucher / Bill No</th>
                <th className="p-2.5">Party / Ledger</th>
                <th className="p-2.5 text-right">Taxable (₹)</th>
                <th className="p-2.5 text-right">GST (₹)</th>
                <th className="p-2.5 text-right">Total Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.map(inv => {
                const isPur = inv.voucher_type === 'PURCHASE';
                return (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono">{inv.invoice_date}</td>
                    <td className="p-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isPur ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {isPur ? 'PURCHASE' : 'SALES'}
                      </span>
                    </td>
                    <td className="p-2.5 font-mono font-bold">{inv.invoice_number}</td>
                    <td className="p-2.5 font-medium">{inv.party_name}</td>
                    <td className="p-2.5 text-right font-mono">{inv.taxable_amount.toFixed(2)}</td>
                    <td className="p-2.5 text-right font-mono">{(inv.cgst_amount + inv.sgst_amount).toFixed(2)}</td>
                    <td className="p-2.5 text-right font-mono font-black text-slate-900">
                      {formatINR(inv.grand_total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 py-2.5 rounded-xl text-xs"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
}
