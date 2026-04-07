import { useCallback } from 'react';
import { RetailProposal, RetailLineItem } from '@/types/retail';
import { CompanyInfo } from '@/hooks/useCompany';
import { TradeCategory } from '@/lib/constants';
import { toast } from 'sonner';
import { mergeCompanyTheme, CompanyPdfTheme, CSS_VARS } from '@/lib/companyThemes';

interface RetailPdfExportProps {
  proposal: RetailProposal;
  company: CompanyInfo | null;
  logoUrl: string | null;
  laborAdjustment: number;
  totals: {
    totalMaterials: number;
    totalLabor: number;
    grandTotal: number;
  };
  propertyPhotoDataUrl?: string | null;
  estimateDate?: Date;
}

export function useRetailPdfExport({
  proposal,
  company,
  logoUrl,
  laborAdjustment,
  totals,
  propertyPhotoDataUrl,
  estimateDate,
}: RetailPdfExportProps) {
  const generatePdf = useCallback(async (overridePhotoDataUrl?: string | null, preOpenedWindow?: Window | null) => {
    const photoToUse = overridePhotoDataUrl !== undefined ? overridePhotoDataUrl : propertyPhotoDataUrl;
    try {
      // Group line items by trade
      const includedItems = proposal.lineItems.filter(item => !item.excluded);
      const groupedByTrade = includedItems.reduce((acc, item) => {
        if (!acc[item.trade]) {
          acc[item.trade] = [];
        }
        acc[item.trade].push(item);
        return acc;
      }, {} as Record<TradeCategory, RetailLineItem[]>);

      // Calculate trade totals (price only - not cost)
      const tradeTotals = Object.entries(groupedByTrade).map(([trade, items]) => ({
        trade: trade as TradeCategory,
        items,
        total: items.reduce((sum, i) => sum + i.totalPrice, 0),
      }));

      const grandTotalWithAdjustment = totals.grandTotal + laborAdjustment;

      // Build PDF HTML
      const html = buildPdfHtml({
        proposal,
        company,
        logoUrl,
        groupedByTrade,
        tradeTotals,
        laborAdjustment,
        grandTotalWithAdjustment,
        totals,
        propertyPhotoDataUrl: photoToUse,
        estimateDate,
      });

      // Use pre-opened window if available, otherwise open a new one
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
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF');
    }
  }, [proposal, company, logoUrl, laborAdjustment, totals, propertyPhotoDataUrl, estimateDate]);

  return { generatePdf };
}

interface BuildPdfParams {
  proposal: RetailProposal;
  company: CompanyInfo | null;
  logoUrl: string | null;
  groupedByTrade: Record<TradeCategory, RetailLineItem[]>;
  tradeTotals: {
    trade: TradeCategory;
    items: RetailLineItem[];
    total: number;
  }[];
  laborAdjustment: number;
  grandTotalWithAdjustment: number;
  totals: {
    totalMaterials: number;
    totalLabor: number;
    grandTotal: number;
  };
  propertyPhotoDataUrl?: string | null;
  estimateDate?: Date;
}

function buildPdfHtml(params: BuildPdfParams): string {
  const {
    proposal,
    company,
    logoUrl,
    tradeTotals,
    laborAdjustment,
    grandTotalWithAdjustment,
    totals,
    propertyPhotoDataUrl,
    estimateDate,
  } = params;

  // Get company-specific theme (merged with custom colors if set)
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

  const depositAmount = grandTotalWithAdjustment * 0.5;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${proposal.title} - Proposal</title>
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
    }
    
    /* Modern Header with Gradient Accent */
    .header {
      position: relative;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    
    .header::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: linear-gradient(90deg, ${theme.gradientStart}, ${theme.gradientEnd});
      border-radius: 2px;
    }
    
    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    
    .company-info {
      display: flex;
      align-items: flex-start;
      gap: 16px;
    }
    
    .company-logo {
      max-width: 140px;
      max-height: 70px;
      object-fit: contain;
      border-radius: 6px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }
    
    .company-details h1 {
      font-size: 18px;
      font-weight: 700;
      color: ${theme.primaryColor};
      margin-bottom: 4px;
      letter-spacing: -0.02em;
    }
    
    .company-details p {
      font-size: 9px;
      color: ${CSS_VARS.textSecondary};
      margin-bottom: 1px;
    }
    
    .proposal-badge {
      text-align: right;
    }
    
    .proposal-label {
      display: inline-block;
      background: linear-gradient(135deg, ${theme.gradientStart}, ${theme.gradientEnd});
      color: white;
      padding: 6px 16px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    
    .proposal-title {
      font-size: 13px;
      font-weight: 600;
      color: ${CSS_VARS.textPrimary};
      margin-bottom: 2px;
    }
    
    .proposal-date {
      font-size: 9px;
      color: ${CSS_VARS.textSecondary};
    }
    
    /* Customer & Property Cards */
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
    
    .property-stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    
    .stat-item {
      text-align: center;
      padding: 8px;
      background: ${CSS_VARS.background};
      border-radius: 6px;
    }
    
    .stat-label {
      font-size: 7px;
      color: ${CSS_VARS.textMuted};
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 2px;
    }
    
    .stat-value {
      font-size: 13px;
      font-weight: 700;
      color: ${theme.primaryColor};
    }
    
    /* Measurements Bar */
    .measurements-bar {
      display: flex;
      gap: 12px;
      padding: 12px 16px;
      background: ${theme.lightBgAlt};
      border-radius: 8px;
      margin-bottom: 20px;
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
    
    .measurement-chip {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: ${CSS_VARS.background};
      border: 1px solid ${theme.borderColor};
      border-radius: 20px;
    }
    
    .measurement-chip .label {
      font-size: 8px;
      color: ${CSS_VARS.textMuted};
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    
    .measurement-chip .value {
      font-size: 11px;
      font-weight: 600;
      color: ${theme.primaryColor};
    }
    
    /* Section Headers */
    .section-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 20px 0 12px;
    }
    
    .section-header h2 {
      font-size: 12px;
      font-weight: 700;
      color: ${theme.primaryColor};
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    
    .section-header::after {
      content: '';
      flex: 1;
      height: 1px;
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
    
    /* Payment Terms */
    .payment-terms {
      margin-top: 20px;
      background: ${theme.lightBg};
      border: 1px solid ${theme.borderColor};
      border-radius: 8px;
      padding: 16px;
    }
    
    .payment-terms h4 {
      font-size: 9px;
      font-weight: 700;
      color: ${theme.primaryColor};
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 12px;
    }
    
    .payment-item {
      display: flex;
      justify-content: space-between;
      padding: 8px 12px;
      background: ${CSS_VARS.background};
      border-radius: 6px;
      margin-bottom: 8px;
    }
    
    .payment-item:last-child {
      margin-bottom: 0;
    }
    
    .payment-item .desc {
      font-size: 9px;
      color: ${CSS_VARS.textSecondary};
    }
    
    .payment-item .desc strong {
      color: ${CSS_VARS.textPrimary};
    }
    
    .payment-item .amount {
      font-size: 11px;
      font-weight: 700;
      color: ${theme.primaryColor};
    }
    
    /* Change Orders */
    .change-orders {
      margin-top: 16px;
      background: linear-gradient(135deg, hsl(42, 50%, 97%), hsl(42, 40%, 94%));
      border: 1px solid hsl(42, 50%, 80%);
      border-radius: 8px;
      padding: 14px 16px;
    }
    
    .change-orders h4 {
      font-size: 9px;
      font-weight: 700;
      color: hsl(42, 60%, 35%);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 8px;
    }
    
    .change-orders p {
      font-size: 9px;
      color: hsl(42, 40%, 30%);
      line-height: 1.6;
      margin-bottom: 8px;
    }
    
    .change-orders .disclaimer {
      font-size: 8px;
      font-style: italic;
      color: hsl(42, 35%, 40%);
      padding-top: 8px;
      border-top: 1px dashed hsl(42, 50%, 75%);
      margin-bottom: 0;
    }
    
    /* Notes Section */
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
      }
      
      .trade-section {
        break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-content">
      <div class="company-info">
        ${logoUrl ? `<img src="${logoUrl}" alt="Company Logo" class="company-logo" crossorigin="anonymous">` : ''}
        <div class="company-details">
          <h1>${company?.name || 'Your Company'}</h1>
          ${companyAddress ? `<p>${companyAddress}</p>` : ''}
          ${company?.phone ? `<p>${company.phone}</p>` : ''}
          ${company?.email ? `<p>${company.email}</p>` : ''}
          ${company?.website ? `<p>${company.website}</p>` : ''}
        </div>
      </div>
      <div class="proposal-badge">
        <div class="proposal-label">Proposal</div>
        <div class="proposal-title">${proposal.title}</div>
        <div class="proposal-date">${today}</div>
      </div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-card">
      <h3>Customer Information</h3>
      <div class="name">${proposal.customerName || 'Customer Name'}</div>
      ${proposal.customerAddress ? `<p>${proposal.customerAddress}</p>` : ''}
      ${proposal.customerPhone ? `<p>${proposal.customerPhone}</p>` : ''}
      ${proposal.customerEmail ? `<p>${proposal.customerEmail}</p>` : ''}
    </div>
    <div class="info-card">
      <h3>Property Details</h3>
      <div class="property-stats">
        <div class="stat-item">
          <div class="stat-label">Pitch</div>
          <div class="stat-value">${proposal.predominantPitch || 'N/A'}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Stories</div>
          <div class="stat-value">${proposal.stories || 'N/A'}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Squares</div>
          <div class="stat-value">${proposal.roofSquares?.toFixed(1) || 'N/A'}</div>
        </div>
      </div>
    </div>
  </div>

  ${propertyPhotoDataUrl ? `
  <div class="property-photo">
    <img src="${propertyPhotoDataUrl}" alt="Property Photo" />
  </div>
  ` : ''}

  ${proposal.roofSquares ? `
  <div class="measurements-bar">
    <div class="measurement-chip">
      <span class="label">Roof Area</span>
      <span class="value">${proposal.roofSquares.toFixed(1)} sq</span>
    </div>
    ${proposal.eavesLF ? `
    <div class="measurement-chip">
      <span class="label">Eaves</span>
      <span class="value">${proposal.eavesLF.toFixed(0)} LF</span>
    </div>
    ` : ''}
    ${proposal.ridgesLF ? `
    <div class="measurement-chip">
      <span class="label">Ridges</span>
      <span class="value">${proposal.ridgesLF.toFixed(0)} LF</span>
    </div>
    ` : ''}
    ${proposal.hipsLF ? `
    <div class="measurement-chip">
      <span class="label">Hips</span>
      <span class="value">${proposal.hipsLF.toFixed(0)} LF</span>
    </div>
    ` : ''}
    ${proposal.rakesLF ? `
    <div class="measurement-chip">
      <span class="label">Rakes</span>
      <span class="value">${proposal.rakesLF.toFixed(0)} LF</span>
    </div>
    ` : ''}
  </div>
  ` : ''}

  <div class="section-header">
    <h2>Scope of Work</h2>
  </div>

  ${tradeTotals.map(({ trade, items, total }) => `
  <div class="trade-section">
    <div class="trade-header">
      <h4>${trade}</h4>
      <span class="trade-total">${formatCurrency(total)}</span>
    </div>
    <table class="trade-table">
      <thead>
        <tr>
          <th style="width: 55%;">Item</th>
          <th style="width: 20%;" class="text-right">Quantity</th>
          <th style="width: 25%;" class="text-right">Total</th>
        </tr>
      </thead>
      <tbody>
        ${items.map(item => `
        <tr>
          <td>
            <div class="item-name">${item.itemName}</div>
            ${item.description ? `<div class="item-desc">${item.description}</div>` : ''}
          </td>
          <td class="text-right">${item.quantity.toFixed(2)} ${item.unit}</td>
          <td class="text-right price">${formatCurrency(item.totalPrice)}</td>
        </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  `).join('')}

  <div class="summary-section">
    <div class="summary-grid">
      <div class="summary-table">
        <div class="summary-row">
          <span class="label">Materials Subtotal</span>
          <span class="value">${formatCurrency(totals.totalMaterials)}</span>
        </div>
        <div class="summary-row">
          <span class="label">Labor Subtotal</span>
          <span class="value">${formatCurrency(totals.totalLabor)}</span>
        </div>
        ${laborAdjustment > 0 ? `
        <div class="summary-row">
          <span class="label">Labor Adjustment (Pitch/Stories)</span>
          <span class="value">${formatCurrency(laborAdjustment)}</span>
        </div>
        ` : ''}
        <div class="summary-row total">
          <span class="label">Grand Total</span>
          <span class="value">${formatCurrency(grandTotalWithAdjustment)}</span>
        </div>
      </div>
      <div class="grand-total-box">
        <div class="label">Total Investment</div>
        <div class="amount">${formatCurrency(grandTotalWithAdjustment)}</div>
      </div>
    </div>
  </div>

  <div class="payment-terms">
    <h4>Payment Terms</h4>
    <div class="payment-item">
      <span class="desc"><strong>Deposit (50%)</strong> — Due on or before project start date</span>
      <span class="amount">${formatCurrency(depositAmount)}</span>
    </div>
    <div class="payment-item">
      <span class="desc"><strong>Final Balance (50%)</strong> — Including change orders, due upon completion</span>
      <span class="amount">${formatCurrency(grandTotalWithAdjustment - depositAmount)}</span>
    </div>
  </div>

  <div class="change-orders">
    <h4>Change Orders</h4>
    <p>A change order is a written modification to the original contract that may be required when unforeseen conditions are discovered during the project, or when additional work is requested beyond the original scope.</p>
    <p class="disclaimer"><strong>Disclaimer:</strong> Change orders will be proposed at the contractor's discretion and will only be executed upon written approval of both parties. No additional work will be performed without mutual agreement on scope and pricing.</p>
  </div>

  ${proposal.notes ? `
  <div class="notes-section">
    <h4>Additional Notes</h4>
    <p>${proposal.notes}</p>
  </div>
  ` : ''}


  <div class="footer">
    <p>This proposal is valid for 30 days from the date above. Thank you for your business!</p>
    ${company?.name ? `<p>${company.name} • ${company.phone || ''}</p>` : ''}
    <p style="margin-top: 8px; font-family: 'Montserrat', sans-serif; font-size: 8px; letter-spacing: 0.1em; text-transform: uppercase; color: #94a3b8;">Powered by Prism Intelligence</p>
  </div>
</body>
</html>
  `;
}
