import { useCallback } from 'react';
import { SupplementEstimate, SupplementLineItem } from '@/types/supplement';
import { CompanyInfo } from '@/hooks/useCompany';
import { TradeCategory } from '@/lib/constants';
import { toast } from 'sonner';
import { mergeCompanyTheme, CompanyPdfTheme, CSS_VARS } from '@/lib/companyThemes';

interface SupplementPdfExportProps {
  estimate: SupplementEstimate;
  company: CompanyInfo | null;
  logoUrl: string | null;
  totals: {
    total: number;
    itemCount: number;
  };
  propertyPhotoDataUrl?: string | null;
  estimateDate?: Date;
}

export function useSupplementPdfExport({
  estimate,
  company,
  logoUrl,
  totals,
  propertyPhotoDataUrl,
  estimateDate,
}: SupplementPdfExportProps) {
  const generatePdf = useCallback(async (overridePhotoDataUrl?: string | null, preOpenedWindow?: Window | null) => {
    const photoToUse = overridePhotoDataUrl !== undefined ? overridePhotoDataUrl : propertyPhotoDataUrl;
    try {
      // Group line items by trade
      const includedItems = estimate.lineItems.filter(item => !item.excluded);
      const groupedByTrade = includedItems.reduce((acc, item) => {
        if (!acc[item.trade]) {
          acc[item.trade] = [];
        }
        acc[item.trade].push(item);
        return acc;
      }, {} as Record<string, SupplementLineItem[]>);

      // Calculate trade totals
      const tradeTotals = Object.entries(groupedByTrade).map(([trade, items]) => ({
        trade,
        items,
        total: items.reduce((sum, i) => sum + i.totalPrice, 0),
      }));

      const html = buildSupplementPdfHtml({
        estimate,
        company,
        logoUrl,
        tradeTotals,
        totals,
        propertyPhotoDataUrl: photoToUse,
        estimateDate,
      });

      // Mobile-safe: use pre-opened window if available, otherwise open new one
      const targetWindow = preOpenedWindow || window.open('', '_blank');
      if (targetWindow) {
        targetWindow.document.open();
        targetWindow.document.write(html);
        targetWindow.document.close();
      } else {
        toast.error('Popup blocked — please allow popups for this site');
        return;
      }

      toast.success('PDF opened in new tab — save from there');
    } catch (error) {
      console.error('Error generating supplement PDF:', error);
      toast.error('Failed to generate PDF');
    }
  }, [estimate, company, logoUrl, totals, propertyPhotoDataUrl, estimateDate]);

  return { generatePdf };
}

interface BuildPdfParams {
  estimate: SupplementEstimate;
  company: CompanyInfo | null;
  logoUrl: string | null;
  tradeTotals: {
    trade: string;
    items: SupplementLineItem[];
    total: number;
  }[];
  totals: {
    total: number;
    itemCount: number;
  };
  propertyPhotoDataUrl?: string | null;
  estimateDate?: Date;
}

function buildSupplementPdfHtml(params: BuildPdfParams): string {
  const {
    estimate,
    company,
    logoUrl,
    tradeTotals,
    totals,
    propertyPhotoDataUrl,
    estimateDate,
  } = params;

  const theme: CompanyPdfTheme = mergeCompanyTheme(company?.name, company?.custom_pdf_theme);

  const today = (estimateDate || new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const formatCurrency = (amount: number) =>
    `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const companyAddress = company
    ? [company.address, company.city, company.state, company.zip].filter(Boolean).join(', ')
    : '';

  const rcvTotal = estimate.structuredResult?.rcvTotal || 0;
  const supplementIncrease = totals.total;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${estimate.title} - Supplement Estimate</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Inter:wght@300;400;500;600;700;800&display=swap');
    
    @page {
      margin: 0.4in 0.5in;
      size: letter;
    }
    
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 10px;
      line-height: 1.5;
      color: ${CSS_VARS.textPrimary};
      background: ${CSS_VARS.background};
      padding: 32px 40px;
      max-width: 900px;
      margin: 0 auto;
    }
    
    /* Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding-bottom: 20px;
      margin-bottom: 24px;
      border-bottom: 4px solid transparent;
      border-image: linear-gradient(90deg, ${theme.gradientStart}, ${theme.gradientEnd}) 1;
    }
    
    .company-info {
      display: flex;
      align-items: flex-start;
      gap: 16px;
    }
    
    .company-logo {
      max-height: 80px;
      max-width: 180px;
      object-fit: contain;
      border-radius: 6px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    }
    
    .company-details h1 {
      font-size: 18px;
      font-weight: 700;
      color: ${theme.primaryColor};
      margin-bottom: 4px;
      letter-spacing: -0.02em;
    }
    
    .company-details p {
      font-size: 10px;
      color: ${CSS_VARS.textSecondary};
      margin-bottom: 2px;
    }
    
    .report-meta {
      text-align: right;
    }
    
    .report-badge {
      display: inline-block;
      background: linear-gradient(135deg, ${theme.gradientStart}, ${theme.gradientEnd});
      color: white;
      padding: 6px 14px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    
    .report-title {
      font-size: 14px;
      font-weight: 600;
      color: ${CSS_VARS.textPrimary};
      margin-bottom: 4px;
    }
    
    .report-date {
      font-size: 9px;
      color: ${CSS_VARS.textSecondary};
    }
    
    /* Customer & Insurance Info */
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }
    
    .info-card {
      background: ${theme.lightBg};
      border: 1px solid ${theme.borderColor};
      border-radius: 8px;
      padding: 14px 16px;
    }
    
    .info-card h3 {
      font-size: 8px;
      font-weight: 700;
      color: ${theme.primaryColor};
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 10px;
      padding-bottom: 6px;
      border-bottom: 1px solid ${theme.borderColor};
    }
    
    .info-card .name {
      font-size: 12px;
      font-weight: 600;
      color: ${CSS_VARS.textPrimary};
      margin-bottom: 4px;
    }
    
    .info-card p {
      font-size: 9px;
      color: ${CSS_VARS.textSecondary};
      margin-bottom: 2px;
    }
    
    .info-card .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      border-bottom: 1px dashed ${theme.borderColor};
    }
    
    .info-card .detail-row:last-child {
      border-bottom: none;
    }
    
    .info-card .detail-label {
      font-size: 9px;
      color: ${CSS_VARS.textMuted};
      font-weight: 500;
    }
    
    .info-card .detail-value {
      font-size: 9px;
      color: ${CSS_VARS.textPrimary};
      font-weight: 600;
    }
    
    /* Property Photo */
    .property-photo {
      margin-bottom: 20px;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid ${theme.borderColor};
    }
    
    .property-photo img {
      width: 100%;
      max-height: 340px;
      object-fit: cover;
      display: block;
    }
    
    /* Financial Summary Cards */
    .financial-grid {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;
    }
    
    .financial-card {
      flex: 1;
      border-radius: 10px;
      padding: 18px 20px;
      position: relative;
      overflow: hidden;
    }
    
    .financial-card::before {
      content: '';
      position: absolute;
      top: -50%;
      right: -30%;
      width: 80%;
      height: 150%;
      background: radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 60%);
      pointer-events: none;
      z-index: 0;
    }
    
    .financial-card.original {
      background: linear-gradient(135deg, ${theme.darkBg}, ${theme.primaryColor});
      color: white;
    }
    
    .financial-card.supplement {
      background: linear-gradient(135deg, ${theme.gradientStart}, ${theme.gradientEnd});
      color: white;
      border: 2px solid ${theme.accentColor};
    }
    
    .financial-card h3 {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 14px;
      opacity: 0.95;
      position: relative;
      z-index: 1;
    }
    
    .financial-card .big-number {
      font-size: 32px;
      font-weight: 800;
      text-align: center;
      margin: 16px 0;
      color: white;
      letter-spacing: -0.02em;
      position: relative;
      z-index: 1;
    }
    
    .financial-table {
      width: 100%;
      font-size: 11px;
      position: relative;
      z-index: 1;
    }
    
    .financial-table tr td {
      padding: 4px 0;
    }
    
    .financial-table tr td:last-child {
      text-align: right;
      font-weight: 500;
    }
    
    .financial-table .divider td {
      padding-top: 8px;
      border-top: 1px solid rgba(255,255,255,0.25);
    }
    
    /* Section Header */
    .section-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 24px 0 14px;
    }
    
    .section-header h2 {
      font-size: 13px;
      font-weight: 700;
      color: ${theme.primaryColor};
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    
    .section-header::after {
      content: '';
      flex: 1;
      height: 2px;
      background: linear-gradient(90deg, ${theme.borderColor}, transparent);
    }
    
    /* Trade Sections */
    .trade-section {
      margin-bottom: 16px;
      break-inside: avoid;
      border: 1px solid ${theme.borderColor};
      border-radius: 8px;
      overflow: hidden;
    }
    
    .trade-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: linear-gradient(135deg, ${theme.gradientStart}, ${theme.gradientEnd});
    }
    
    .trade-header h4 {
      font-size: 11px;
      font-weight: 700;
      color: white;
      letter-spacing: 0.02em;
    }
    
    .trade-total {
      font-size: 13px;
      font-weight: 800;
      color: white;
    }
    
    .trade-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9px;
    }
    
    .trade-table th {
      text-align: left;
      padding: 8px 12px;
      background: ${theme.lightBg};
      font-size: 8px;
      font-weight: 600;
      color: ${CSS_VARS.textSecondary};
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-bottom: 1px solid ${theme.borderColor};
    }
    
    .trade-table th.text-right {
      text-align: right;
    }
    
    .trade-table td {
      padding: 8px 12px;
      border-bottom: 1px solid ${CSS_VARS.borderLight};
      color: ${CSS_VARS.textPrimary};
    }
    
    .trade-table tr:last-child td {
      border-bottom: none;
    }
    
    .trade-table .item-name {
      font-weight: 500;
    }
    
    .trade-table .item-desc {
      font-size: 8px;
      color: ${CSS_VARS.textMuted};
      margin-top: 2px;
    }
    
    .trade-table .text-right {
      text-align: right;
    }
    
    .trade-table .price {
      font-weight: 600;
      color: ${CSS_VARS.textPrimary};
    }
    
    .source-badge {
      display: inline-block;
      font-size: 7px;
      font-weight: 600;
      padding: 1px 5px;
      border-radius: 3px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-left: 6px;
      vertical-align: middle;
    }
    
    .source-badge.price-list {
      background: hsl(200, 60%, 92%);
      color: hsl(200, 70%, 30%);
    }
    
    .source-badge.xactimate {
      background: hsl(270, 50%, 92%);
      color: hsl(270, 50%, 35%);
    }
    
    .source-badge.scope {
      background: hsl(145, 40%, 92%);
      color: hsl(145, 50%, 28%);
    }
    
    /* Summary Section */
    .summary-section {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 2px solid ${theme.borderColor};
    }
    
    .summary-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      align-items: start;
    }
    
    .summary-table {
      background: ${theme.lightBg};
      border-radius: 8px;
      padding: 16px;
    }
    
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px dashed ${theme.borderColor};
    }
    
    .summary-row:last-child {
      border-bottom: none;
    }
    
    .summary-row.total {
      margin-top: 8px;
      padding-top: 12px;
      border-top: 2px solid ${theme.primaryColor};
      border-bottom: none;
    }
    
    .summary-row .label {
      font-size: 10px;
      color: ${CSS_VARS.textSecondary};
    }
    
    .summary-row .value {
      font-size: 10px;
      font-weight: 600;
      color: ${CSS_VARS.textPrimary};
    }
    
    .summary-row.total .label {
      font-size: 11px;
      font-weight: 700;
      color: ${theme.primaryColor};
    }
    
    .summary-row.total .value {
      font-size: 14px;
      font-weight: 800;
      color: ${theme.primaryColor};
    }
    
    /* Grand Total Box */
    .grand-total-box {
      background: linear-gradient(135deg, ${theme.darkBg}, ${theme.primaryColor});
      border-radius: 10px;
      padding: 20px;
      text-align: center;
      position: relative;
      overflow: hidden;
    }
    
    .grand-total-box::before {
      content: '';
      position: absolute;
      top: -50%;
      right: -50%;
      width: 100%;
      height: 100%;
      background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 60%);
      z-index: 0;
    }
    
    .grand-total-box .label {
      font-size: 9px;
      font-weight: 600;
      color: rgba(255,255,255,0.85);
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 8px;
      position: relative;
      z-index: 1;
    }
    
    .grand-total-box .amount {
      font-size: 28px;
      font-weight: 800;
      color: white;
      letter-spacing: -0.02em;
      position: relative;
      z-index: 1;
    }
    
    /* Notes */
    .notes-section {
      margin-top: 16px;
      padding: 14px 16px;
      background: ${theme.lightBg};
      border-radius: 8px;
      border-left: 4px solid ${theme.primaryColor};
    }
    
    .notes-section h4 {
      font-size: 9px;
      font-weight: 700;
      color: ${theme.primaryColor};
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 8px;
    }
    
    .notes-section p {
      font-size: 9px;
      color: ${CSS_VARS.textSecondary};
      white-space: pre-wrap;
      line-height: 1.6;
    }
    
    /* Footer */
    .footer {
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid ${CSS_VARS.borderLight};
      text-align: center;
    }
    
    .footer p {
      font-size: 8px;
      color: ${CSS_VARS.textMuted};
      margin-bottom: 2px;
    }
    
    @media print {
      body {
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
        padding: 0;
      }
      
      .trade-section {
        break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">
      ${logoUrl ? `<img src="${logoUrl}" alt="${company?.name}" class="company-logo" crossorigin="anonymous">` : ''}
      <div class="company-details">
        ${company ? `<h1>${company.name}</h1>` : ''}
        ${companyAddress ? `<p>${companyAddress}</p>` : ''}
        ${company?.phone ? `<p>${company.phone}</p>` : ''}
        ${company?.email ? `<p>${company.email}</p>` : ''}
        ${company?.website ? `<p>${company.website}</p>` : ''}
      </div>
    </div>
    <div class="report-meta">
      <div class="report-badge">Supplement Estimate</div>
      <div class="report-title">${estimate.title}</div>
      <div class="report-date">${today}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-card">
      <h3>Customer Information</h3>
      <div class="name">${estimate.customerName || 'Customer Name'}</div>
      ${estimate.customerAddress ? `<p>${estimate.customerAddress}</p>` : ''}
      ${estimate.customerPhone ? `<p>${estimate.customerPhone}</p>` : ''}
      ${estimate.customerEmail ? `<p>${estimate.customerEmail}</p>` : ''}
    </div>
    <div class="info-card">
      <h3>Insurance Details</h3>
      ${estimate.insuranceCarrier ? `
      <div class="detail-row">
        <span class="detail-label">Carrier</span>
        <span class="detail-value">${estimate.insuranceCarrier}</span>
      </div>` : ''}
      ${estimate.claimNumber ? `
      <div class="detail-row">
        <span class="detail-label">Claim #</span>
        <span class="detail-value">${estimate.claimNumber}</span>
      </div>` : ''}
      ${estimate.policyNumber ? `
      <div class="detail-row">
        <span class="detail-label">Policy #</span>
        <span class="detail-value">${estimate.policyNumber}</span>
      </div>` : ''}
      ${!estimate.insuranceCarrier && !estimate.claimNumber && !estimate.policyNumber ? '<p>No insurance details provided</p>' : ''}
    </div>
  </div>

  ${propertyPhotoDataUrl ? `
  <div class="property-photo">
    <img src="${propertyPhotoDataUrl}" alt="Property Photo" />
  </div>
  ` : ''}

  <div class="financial-grid">
    <div class="financial-card original">
      <h3>Original Estimate</h3>
      <table class="financial-table">
        <tr><td>Original RCV:</td><td>${formatCurrency(rcvTotal)}</td></tr>
      </table>
    </div>
    <div class="financial-card supplement">
      <h3 style="text-align: center;">Supplement Total</h3>
      <div class="big-number">${formatCurrency(supplementIncrease)}</div>
      <table class="financial-table">
        <tr><td>Items:</td><td>${totals.itemCount}</td></tr>
      </table>
    </div>
  </div>

  <div class="section-header">
    <h2>Supplement Line Items by Trade</h2>
  </div>

  ${tradeTotals.map(({ trade, items, total }) => {
    const sourceLabel = (source: string) => {
      switch (source) {
        case 'price_list': return '<span class="source-badge price-list">Price List</span>';
        case 'xactimate_catalog': return '<span class="source-badge xactimate">Xactimate</span>';
        case 'parsed_scope': return '<span class="source-badge scope">Scope</span>';
        default: return '';
      }
    };
    return `
  <div class="trade-section">
    <div class="trade-header">
      <h4>${trade}</h4>
      <span class="trade-total">${formatCurrency(total)}</span>
    </div>
    <table class="trade-table">
      <thead>
        <tr>
          <th style="width: 45%;">Item</th>
          <th style="width: 10%;">Source</th>
          <th style="width: 15%;" class="text-right">Qty</th>
          <th style="width: 15%;" class="text-right">Unit Price</th>
          <th style="width: 15%;" class="text-right">Total</th>
        </tr>
      </thead>
      <tbody>
        ${items.map(item => `
        <tr>
          <td>
            <div class="item-name">${item.itemName}${item.lineNumber ? ` <span style="color: ${CSS_VARS.textMuted}; font-size: 8px;">(Ln ${item.lineNumber})</span>` : ''}</div>
            ${item.description ? `<div class="item-desc">${item.description}</div>` : ''}
          </td>
          <td>${sourceLabel(item.source)}</td>
          <td class="text-right">${item.quantity.toFixed(2)} ${item.unit}</td>
          <td class="text-right">${formatCurrency(item.unitPrice)}</td>
          <td class="text-right price">${formatCurrency(item.totalPrice)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  `;
  }).join('')}

  <div class="summary-section">
    <div class="summary-grid">
      <div class="summary-table">
        <div class="summary-row">
          <span class="label">Supplement Items</span>
          <span class="value">${totals.itemCount}</span>
        </div>
        ${rcvTotal > 0 ? `
        <div class="summary-row">
          <span class="label">Original RCV</span>
          <span class="value">${formatCurrency(rcvTotal)}</span>
        </div>
        ` : ''}
        <div class="summary-row total">
          <span class="label">Supplement Total</span>
          <span class="value">${formatCurrency(supplementIncrease)}</span>
        </div>
      </div>
      <div class="grand-total-box">
        <div class="label">Supplement Value</div>
        <div class="amount">${formatCurrency(supplementIncrease)}</div>
      </div>
    </div>
  </div>

  ${estimate.notes ? `
  <div class="notes-section">
    <h4>Supplement Notes & Justification</h4>
    <p>${estimate.notes}</p>
  </div>
  ` : ''}

  <div class="footer">
    <p>This supplement estimate is for informational purposes. Always verify against carrier documentation.</p>
    ${company?.name ? `<p>${company.name}${company.phone ? ` • ${company.phone}` : ''}</p>` : ''}
    <p style="margin-top: 8px; font-family: 'Montserrat', sans-serif; font-size: 8px; letter-spacing: 0.1em; text-transform: uppercase; color: #94a3b8;">Powered by Prism Intelligence</p>
  </div>
</body>
</html>
  `;
}
