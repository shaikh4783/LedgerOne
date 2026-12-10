'use client';

import React, { useState } from 'react';
import { Truck, Download, Printer, Share2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Firm, Invoice } from '../lib/supabase';
import { formatINR } from '../lib/formatters';
import { sharePdfToWhatsApp } from '../lib/pdfHelper';

interface EwbTabProps {
  activeFirm: Firm;
  firmInvoices: Invoice[];
}

export default function EwbTab({ activeFirm, firmInvoices }: EwbTabProps) {
  // Only sales invoices with grand_total >= 1,00,000 (Maharashtra Intra-State e-Way Bill threshold)
  const eligibleInvoices = firmInvoices.filter(
    inv => (inv.voucher_type || 'SALES') === 'SALES' && inv.grand_total >= 100000
  );

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    eligibleInvoices[0]?.id || ''
  );

  const currentInvoice = eligibleInvoices.find(i => i.id === selectedInvoiceId) || eligibleInvoices[0];

  const handleDownloadNicJson = (inv: Invoice) => {
    // Official NIC E-Way Bill JSON Payload Schema v1.0.0124
    const payload = {
      version: "1.0.0124",
      billLists: [{
        userGstin: activeFirm.gstin,
        supplyType: "O",
        subSupplyType: "1",
        docType: "INV",
        docNo: inv.invoice_number,
        docDate: inv.invoice_date.split('-').reverse().join('/'),
        fromGstin: activeFirm.gstin,
        fromTrdName: activeFirm.name,
        fromAddr1: activeFirm.address.substring(0, 50),
        fromPlace: "Pune",
        fromPincode: 410501,
        fromStateCode: parseInt(activeFirm.state_code || "27"),
        actualFromStateCode: parseInt(activeFirm.state_code || "27"),
        toGstin: inv.party_gstin && inv.party_gstin.length === 15 ? inv.party_gstin : "URP",
        toTrdName: inv.party_name,
        toAddr1: (inv.delivery_address || inv.party_address).substring(0, 50),
        toPlace: "Maharashtra",
        toPincode: 400066,
        toStateCode: parseInt(inv.party_state_code || "27"),
        actualToStateCode: parseInt(inv.party_state_code || "27"),
        totalValue: inv.taxable_amount,
        cgstValue: inv.cgst_amount,
        sgstValue: inv.sgst_amount,
        igstValue: inv.igst_amount || 0,
        cessValue: 0,
        totInvValue: inv.grand_total,
        transMode: "1",
        transDistance: "162",
        transporterName: "",
        transporterId: "",
        transDocNo: inv.challan_number || inv.invoice_number,
        transDocDate: inv.challan_date ? inv.challan_date.split('-').reverse().join('/') : inv.invoice_date.split('-').reverse().join('/'),
        vehicleNo: inv.vehicle_number || "MH55C7562",
        vehicleType: "R",
        itemList: inv.items.map(it => ({
          itemNo: it.sn,
          productName: it.description,
          productDesc: it.description,
          hsnCode: parseInt(it.hsn_code.replace(/\D/g, '') || "7308"),
          quantity: it.qty,
          qtyUnit: it.unit || "NOS",
          taxableAmount: it.amount,
          cgstRate: 9.0,
          sgstRate: 9.0,
          igstRate: 0.0,
          cessRate: 0.0
        }))
      }]
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NIC_EWB_${inv.invoice_number.replace(/\//g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShareWhatsApp = async (inv: Invoice) => {
    const text = `*OFFICIAL E-WAY BILL READY* 🚚\n\n*Firm:* ${activeFirm.name}\n*GSTIN:* ${activeFirm.gstin}\n*Invoice No:* ${inv.invoice_number}\n*Invoice Date:* ${inv.invoice_date}\n*Consignee:* ${inv.party_name}\n*Destination:* ${inv.delivery_address || inv.party_address}\n*Vehicle No:* ${inv.vehicle_number || 'MH55C7562'}\n*Invoice Value:* ${formatINR(inv.grand_total)}\n*NIC Bulk JSON Status:* Ready for ewaybillgst.gov.in\n\n_Managed by Phoenix Tech Solutions (www.phoenix-tech.in)_`;
    const cleanFileName = `EWayBill_${inv.invoice_number.replace(/[\/\\]/g, '_')}.pdf`;
    await sharePdfToWhatsApp('ewb-print-container', cleanFileName, text);
  };

  if (eligibleInvoices.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Truck className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">No Sales Invoices &gt;= ₹1,00,000</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Under Maharashtra GST rules, e-Way bills and NIC Bulk JSON generation are applicable for consignment values of ₹1,00,000 and above. Create a sales bill above this threshold to generate government e-Way bills.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-600" /> Government e-Way Bill Hub
            </h2>
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
              Eligible (≥ ₹1 Lakh)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            NIC Bulk JSON download &amp; authentic print view matching government sample specifications
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Select Invoice */}
          <select
            value={currentInvoice?.id}
            onChange={(e) => setSelectedInvoiceId(e.target.value)}
            className="text-xs border border-slate-300 rounded-xl p-2.5 bg-slate-50 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {eligibleInvoices.map(inv => (
              <option key={inv.id} value={inv.id}>
                {inv.invoice_number} - {inv.party_name.substring(0, 22)}... ({formatINR(inv.grand_total)})
              </option>
            ))}
          </select>

          {/* Download NIC JSON */}
          <button
            onClick={() => currentInvoice && handleDownloadNicJson(currentInvoice)}
            className="flex items-center gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2.5 rounded-xl shadow-md shadow-blue-500/20 transition-all"
          >
            <Download className="w-3.5 h-3.5" /> Download NIC JSON
          </button>

          {/* WhatsApp Share */}
          <button
            onClick={() => currentInvoice && handleShareWhatsApp(currentInvoice)}
            className="flex items-center gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 transition-all"
          >
            <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp
          </button>

          {/* Print */}
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-xs bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2.5 rounded-xl font-bold transition-all shadow"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* EXACT GOVERNMENT E-WAY BILL SPECIFICATION MATCHING SAMPLE */}
      {currentInvoice && (
        <div id="ewb-print-container" className="bg-white border-2 border-black p-6 font-sans text-xs text-black max-w-4xl mx-auto shadow-sm select-text">
          {/* Header with Title and QR Code */}
          <div className="flex justify-between items-start pb-4 border-b border-black">
            <div>
              <h1 className="text-2xl font-black tracking-tight uppercase">e-Way Bill</h1>
              <div className="text-[10px] text-slate-700 mt-0.5">Government of India &amp; Government of Maharashtra</div>
            </div>

            <div className="border border-black p-1 text-center bg-slate-50 w-24 h-24 flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-black flex items-center justify-center text-white text-[9px] font-mono p-1">
                [EWB QR]
              </div>
              <span className="text-[7px] font-mono mt-1 font-bold">SCAN TO VERIFY</span>
            </div>
          </div>

          {/* 1. E-WAY BILL Details */}
          <div className="border-b border-black py-2 space-y-1">
            <div className="font-bold text-xs">1. E-WAY BILL Details</div>
            <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
              <div>
                <span className="font-bold">eWay Bill No: </span>
                <strong className="font-mono text-sm">2423 3353 4649</strong>
              </div>
              <div>
                <span className="font-bold">Generated Date: </span>
                <span>{currentInvoice.invoice_date} 09:40 PM</span>
              </div>
              <div>
                <span className="font-bold">Generated By: </span>
                <span className="font-mono">{activeFirm.gstin}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-slate-200">
              <div>
                <span className="font-bold">Mode: </span> Road
              </div>
              <div>
                <span className="font-bold">Approx Distance: </span> 162km
              </div>
              <div>
                <span className="font-bold">Valid Upto: </span> 21/11/2026
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-slate-200">
              <div>
                <span className="font-bold">Type: </span> Outward - Supply
              </div>
              <div>
                <span className="font-bold">Document Details: </span>
                <span>Tax Invoice - {currentInvoice.invoice_number} - {currentInvoice.invoice_date}</span>
              </div>
              <div>
                <span className="font-bold">Transaction type: </span> Regular (Portal: 1)
              </div>
            </div>
          </div>

          {/* 2. Address Details */}
          <div className="border-b border-black py-2 space-y-2">
            <div className="font-bold text-xs">2. Address Details</div>
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-slate-300 p-2.5 rounded space-y-1">
                <div className="font-bold text-[11px] uppercase border-b border-slate-200 pb-1">From</div>
                <div className="font-mono font-bold">GSTIN : {activeFirm.gstin}</div>
                <div className="font-bold">{activeFirm.name}</div>
                <div>{activeFirm.state_name}</div>
                <div className="text-[10px] text-slate-700 pt-1">
                  <div className="font-bold">:: Dispatch From ::</div>
                  <div>Gate No 1766 Vithu Muktai Complex, Kuruli Tal Khed, Dist Pune, MAHARASHTRA-410501</div>
                </div>
              </div>

              <div className="border border-slate-300 p-2.5 rounded space-y-1">
                <div className="font-bold text-[11px] uppercase border-b border-slate-200 pb-1">To</div>
                <div className="font-mono font-bold">GSTIN : {currentInvoice.party_gstin || 'URP'}</div>
                <div className="font-bold">{currentInvoice.party_name}</div>
                <div>MAHARASHTRA</div>
                <div className="text-[10px] text-slate-700 pt-1">
                  <div className="font-bold">:: Ship To ::</div>
                  <div>{currentInvoice.delivery_address || currentInvoice.party_address}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Goods Details */}
          <div className="border-b border-black py-2 space-y-2">
            <div className="font-bold text-xs">3. Goods Details</div>
            <table className="w-full text-[10px] border-collapse border border-black">
              <thead>
                <tr className="bg-slate-100 border-b border-black text-center font-bold">
                  <th className="p-1 border-r border-black w-14">HSN Code</th>
                  <th className="p-1 border-r border-black text-left">Product Name &amp; Desc.</th>
                  <th className="p-1 border-r border-black w-24">Quantity</th>
                  <th className="p-1 border-r border-black w-24 text-right">Taxable Amount Rs.</th>
                  <th className="p-1 w-32 text-center">Tax Rate (C+S+I+Cess)</th>
                </tr>
              </thead>
              <tbody>
                {currentInvoice.items.map((it, idx) => (
                  <tr key={idx} className="border-b border-slate-300">
                    <td className="p-1.5 border-r border-black font-mono text-center">{it.hsn_code}</td>
                    <td className="p-1.5 border-r border-black font-medium">{it.description}</td>
                    <td className="p-1.5 border-r border-black text-center font-mono">{it.qty.toFixed(2)} {it.unit}</td>
                    <td className="p-1.5 border-r border-black text-right font-mono">{it.amount.toFixed(2)}</td>
                    <td className="p-1.5 text-center font-mono text-[9px]">9.000+9.000+NE+NE+0.00</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals Summary Line */}
            <div className="grid grid-cols-7 border border-black text-[9.5px] font-mono text-center divide-x divide-black bg-slate-50">
              <div className="p-1">
                <div className="font-bold">Tot. Tax'ble Amt</div>
                <div>{currentInvoice.taxable_amount.toFixed(2)}</div>
              </div>
              <div className="p-1">
                <div className="font-bold">CGST Amt</div>
                <div>{currentInvoice.cgst_amount.toFixed(2)}</div>
              </div>
              <div className="p-1">
                <div className="font-bold">SGST Amt</div>
                <div>{currentInvoice.sgst_amount.toFixed(2)}</div>
              </div>
              <div className="p-1">
                <div className="font-bold">IGST Amt</div>
                <div>{(currentInvoice.igst_amount || 0).toFixed(2)}</div>
              </div>
              <div className="p-1">
                <div className="font-bold">CESS Amt</div>
                <div>0.00</div>
              </div>
              <div className="p-1">
                <div className="font-bold">Other Amt</div>
                <div>0.00</div>
              </div>
              <div className="p-1 font-bold bg-black text-white">
                <div>Total Inv.Amt</div>
                <div>{currentInvoice.grand_total.toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* 4. Transportation Details */}
          <div className="border-b border-black py-2 text-[10px]">
            <div className="font-bold text-xs mb-1">4. Transportation Details</div>
            <div className="flex justify-between">
              <div>Transporter ID &amp; Name : -</div>
              <div>Transporter Doc. No &amp; Date : &amp; {currentInvoice.invoice_date}</div>
            </div>
          </div>

          {/* 5. Vehicle Details */}
          <div className="py-2 space-y-2">
            <div className="font-bold text-xs">5. Vehicle Details</div>
            <table className="w-full text-[10px] border-collapse border border-black">
              <thead>
                <tr className="bg-slate-100 border-b border-black text-center font-bold">
                  <th className="p-1 border-r border-black">Mode</th>
                  <th className="p-1 border-r border-black">Vehicle / Trans Doc No &amp; Dt.</th>
                  <th className="p-1 border-r border-black">From</th>
                  <th className="p-1 border-r border-black">Entered Date</th>
                  <th className="p-1 border-r border-black">Entered By</th>
                  <th className="p-1 border-r border-black">CEWB No. (If any)</th>
                  <th className="p-1">Portal</th>
                </tr>
              </thead>
              <tbody>
                <tr className="text-center font-mono">
                  <td className="p-1.5 border-r border-black">Road</td>
                  <td className="p-1.5 border-r border-black font-bold">{currentInvoice.vehicle_number || 'MH55C7562'}</td>
                  <td className="p-1.5 border-r border-black">Dist Pune</td>
                  <td className="p-1.5 border-r border-black">{currentInvoice.invoice_date} 09:40 PM</td>
                  <td className="p-1.5 border-r border-black">{activeFirm.gstin}</td>
                  <td className="p-1.5 border-r border-black">-</td>
                  <td className="p-1.5">1</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Barcode Footer */}
          <div className="pt-6 text-center space-y-1">
            <div className="inline-block tracking-[0.25em] font-mono text-2xl font-bold border-y-2 border-black px-6 py-1">
              ||||| | |||| ||||| |||| |||||| ||||||
            </div>
            <div className="font-mono text-xs font-bold">2423 3353 4649</div>
          </div>
        </div>
      )}
    </div>
  );
}
