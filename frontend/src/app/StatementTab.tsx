'use client';

import React from 'react';
import { FileSpreadsheet, Printer, Download, Share2 } from 'lucide-react';
import { Firm, Party } from '../lib/supabase';
import { LedgerEntry } from '../lib/mockData';
import { formatINR } from '../lib/formatters';
import { sharePdfToWhatsApp } from '../lib/pdfHelper';

interface StatementTabProps {
  activeFirm: Firm;
  firmParties: Party[];
  selectedStatementParty: Party | undefined;
  setSelectedStatementPartyId: (id: string) => void;
  statementEntries: LedgerEntry[];
  statementTotalDebit: number;
  statementTotalCredit: number;
  closingBalance: number;
  closingType: 'Dr' | 'Cr';
}

export default function StatementTab({
  activeFirm,
  firmParties,
  selectedStatementParty,
  setSelectedStatementPartyId,
  statementEntries,
  statementTotalDebit,
  statementTotalCredit,
  closingBalance,
  closingType
}: StatementTabProps) {
  const handleDownloadCSV = () => {
    let csv = `Date,Particulars,Voucher Type,Voucher No,Debit,Credit\n`;
    statementEntries.forEach(e => {
      csv += `"${e.date}","${e.particulars}","${e.vch_type}","${e.vch_no}",${e.debit || ''},${e.credit || ''}\n`;
    });
    csv += `"Total","","","",${statementTotalDebit},${statementTotalCredit}\n`;
    csv += `"${closingType} Closing Balance","","","",${closingType === 'Dr' ? closingBalance : ''},${closingType === 'Cr' ? closingBalance : ''}\n`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ledger_Statement_${(selectedStatementParty?.legal_name || 'Party').replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShareWhatsApp = async () => {
    const text = `📄 *ACCOUNT LEDGER STATEMENT*\n*Firm:* ${activeFirm.name}\n*Account:* ${selectedStatementParty?.legal_name}\n*GSTIN:* ${selectedStatementParty?.gstin || 'URP'}\n*Period:* 01-Apr-2026 to 31-Mar-2027\n---------------------------------\n*Total Debit:* ${formatINR(statementTotalDebit)}\n*Total Credit:* ${formatINR(statementTotalCredit)}\n*Closing Balance:* ${formatINR(closingBalance)} (${closingType})\n---------------------------------\n_Generated via LedgerOne - Phoenix Tech Solutions (www.phoenix-tech.in)_`;
    const cleanFileName = `Statement_${(selectedStatementParty?.legal_name || 'Party').replace(/[\/\s\\]+/g, '_')}.pdf`;
    await sharePdfToWhatsApp('statement-print-container', cleanFileName, text);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> Account Ledger Statement
          </h2>
          <p className="text-xs text-slate-500">
            Follows exact Tally &amp; CA format matching vendor (IKIN Formwork) and customer (Kanha Buildspaces) statements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedStatementParty?.id || ''}
            onChange={(e) => setSelectedStatementPartyId(e.target.value)}
            className="text-xs border border-slate-300 rounded-xl p-2.5 bg-slate-50 font-bold text-slate-800 focus:outline-none"
          >
            <optgroup label="Buyers / Customers (Sales Statement)">
              {firmParties.filter(p => p.party_type === 'BUYER' || !p.party_type).map(p => (
                <option key={p.id} value={p.id}>{p.legal_name}</option>
              ))}
            </optgroup>
            <optgroup label="Dealers / Vendors (Purchase Statement)">
              {firmParties.filter(p => p.party_type === 'DEALER_SUPPLIER').map(p => (
                <option key={p.id} value={p.id}>{p.legal_name}</option>
              ))}
            </optgroup>
          </select>

          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-3 py-2.5 rounded-xl border border-slate-300 transition-all"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>

          <button
            onClick={handleShareWhatsApp}
            className="flex items-center gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl font-bold whitespace-nowrap shadow transition-all"
          >
            <Share2 className="w-3.5 h-3.5" /> WhatsApp
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-xs bg-slate-950 hover:bg-slate-800 text-white px-3.5 py-2.5 rounded-xl font-bold whitespace-nowrap shadow transition-all"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* EXACT STATEMENT SHEET LAYOUT MATCHING USER ATTACHMENTS */}
      <div id="statement-print-container" className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 select-text">
        <div className="text-center space-y-1 mb-6">
          <h1 className="text-xl font-black tracking-wide text-slate-950 uppercase">{activeFirm.name}</h1>
          <div className="text-xs text-slate-700">{activeFirm.address}</div>
          <div className="text-xs text-slate-700">E-Mail : {activeFirm.email}</div>

          <div className="pt-4">
            <h2 className="text-base font-black text-slate-900 uppercase tracking-wider">{selectedStatementParty?.legal_name}</h2>
            <div className="text-xs font-semibold text-slate-600 uppercase">Ledger Account</div>
            <div className="text-xs text-slate-600 max-w-lg mx-auto mt-0.5">{selectedStatementParty?.address}</div>
          </div>

          <div className="text-xs font-bold text-slate-500 pt-2">
            1-Apr-2026 to 31-Mar-2027
          </div>
        </div>

        <div className="flex justify-between items-center text-xs text-slate-500 pb-1 border-b border-black">
          <span>Account Type: <strong>{selectedStatementParty?.party_type === 'DEALER_SUPPLIER' ? 'Vendor / Purchase Account' : 'Customer / Sales Account'}</strong></span>
          <span>Page 1</span>
        </div>

        {/* Statement Ledger Table */}
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b-2 border-black font-bold text-slate-900">
              <th className="py-2 text-left w-24">Date</th>
              <th className="py-2 text-left">Particulars</th>
              <th className="py-2 text-center w-28">Vch Type</th>
              <th className="py-2 text-center w-36">Vch No.</th>
              <th className="py-2 text-right w-28">Debit (₹)</th>
              <th className="py-2 text-right w-28">Credit (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {statementEntries.map(entry => (
              <tr key={entry.id} className="hover:bg-slate-50">
                <td className="py-1.5 font-mono text-[11px]">{entry.date}</td>
                <td className="py-1.5 font-medium">{entry.particulars}</td>
                <td className="py-1.5 text-center font-semibold">{entry.vch_type}</td>
                <td className="py-1.5 text-center font-mono font-semibold">{entry.vch_no}</td>
                <td className="py-1.5 text-right font-mono">{entry.debit ? entry.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ''}</td>
                <td className="py-1.5 text-right font-mono">{entry.credit ? entry.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-black font-mono font-bold">
              <td colSpan={4} className="py-2 text-right pr-4">Total:</td>
              <td className="py-2 text-right">{statementTotalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              <td className="py-2 text-right">{statementTotalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr className="border-t border-slate-300 font-bold">
              <td colSpan={4} className="py-2 text-right pr-4 font-semibold text-slate-700">
                {closingType} Closing Balance:
              </td>
              <td className={`py-2 text-right font-mono font-black ${closingType === 'Dr' ? 'text-blue-700' : ''}`}>
                {closingType === 'Dr' ? closingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ''}
              </td>
              <td className={`py-2 text-right font-mono font-black ${closingType === 'Cr' ? 'text-amber-700' : ''}`}>
                {closingType === 'Cr' ? closingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ''}
              </td>
            </tr>
            <tr className="border-t-2 border-b-2 border-black font-mono font-black text-sm bg-slate-50">
              <td colSpan={4} className="py-2 text-right pr-4">Final Balanced Total:</td>
              <td className="py-2 text-right">
                {Math.max(statementTotalDebit, statementTotalCredit).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
              <td className="py-2 text-right">
                {Math.max(statementTotalDebit, statementTotalCredit).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-8 pt-4 border-t border-dashed border-slate-300 flex justify-between items-center text-xs text-slate-500">
          <div>This is an authentic computer generated statement acceptable by Chartered Accountants.</div>
          <div className="font-bold text-slate-700">For {activeFirm.name}</div>
        </div>
      </div>
    </div>
  );
}
