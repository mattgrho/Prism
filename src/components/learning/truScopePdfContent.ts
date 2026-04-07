export const generateArcanePdf = () => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const origin = window.location.origin;
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>What is Prism?</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Montserrat', sans-serif; color: #0A0A0A; padding: 48px; line-height: 1.7; max-width: 800px; margin: 0 auto; }
    h1 { font-size: 28px; font-weight: 800; color: #1F4ED8; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px; }
    h2 { font-size: 18px; font-weight: 700; color: #1F4ED8; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 32px; margin-bottom: 12px; border-bottom: 2px solid #3B82F6; padding-bottom: 4px; }
    h3 { font-size: 14px; font-weight: 700; color: #1F4ED8; text-transform: uppercase; letter-spacing: 1px; margin-top: 20px; margin-bottom: 8px; }
    p { font-size: 12px; margin-bottom: 10px; }
    ul, ol { font-size: 12px; margin-left: 20px; margin-bottom: 12px; }
    li { margin-bottom: 4px; }
    .subtitle { font-size: 13px; color: #666; margin-bottom: 24px; }
    .disclaimer-box { background: #F4F7FF; border: 1px solid #ddd; border-radius: 6px; padding: 16px; margin-top: 12px; margin-bottom: 12px; }
    .disclaimer-box p { font-size: 11px; color: #333; }
    .warning { background: #FEF2F2; border: 1px solid #FECACA; border-radius: 6px; padding: 12px; margin-top: 8px; }
    .warning p { font-size: 11px; color: #991B1B; }
    .footer { margin-top: 40px; border-top: 1px solid #ddd; padding-top: 16px; font-size: 10px; color: #999; text-align: center; }
    @media print {
      body { padding: 24px; }
      h2 { page-break-after: avoid; }
    }
  </style>
</head>
<body>
  <div style="text-align: center; margin-bottom: 24px;">
    <img src="${origin}/prism-logo-dark.png" alt="Prism Logo" style="height: 64px; margin-bottom: 12px;" />
  </div>
  <h1>What is Prism?</h1>
  <p class="subtitle">A comprehensive guide to the Prism platform for roofing and restoration professionals</p>

  <h2>Platform Overview</h2>
  <p>Prism is an independent contractor tool designed to help roofing and restoration professionals parse, analyze, and manage insurance estimates and retail proposals with speed and accuracy. It is not affiliated with any insurance carrier, adjuster network, or legal service.</p>
  <p>The platform breaks down complex Xactimate-style estimates into organized, trade-by-trade summaries—giving contractors a clear view of what's included, what's excluded, and where the numbers stand.</p>

  <h3>Why Prism Matters</h3>
  <ul>
    <li>Reduces hours of manual estimate review to minutes</li>
    <li>Provides structured, professional-grade PDF reports</li>
    <li>Helps identify missing line items and potential supplement opportunities</li>
    <li>Keeps your data organized and accessible per-company</li>
    <li>Empowers better conversations with homeowners and adjusters</li>
  </ul>

  <h2>Module 1: Extracta — Insurance Estimate Parser</h2>
  <p>Extracta is the core parsing engine. It takes raw insurance estimate text (from Xactimate or similar tools) and converts it into an organized, trade-by-trade breakdown.</p>
  <h3>How to Use</h3>
  <ol>
    <li>Create a new estimate from the Extracta tab</li>
    <li>Upload a PDF or paste raw estimate text</li>
    <li>Click "Parse" to extract line items and totals automatically</li>
    <li>Review the structured breakdown — toggle trades, edit items, adjust scope</li>
    <li>Customize the scope summary statement</li>
    <li>Export a branded PDF report</li>
  </ol>
  <h3>Key Features</h3>
  <ul>
    <li>Automatic trade categorization (Roof, Gutters, Siding, Solar, etc.)</li>
    <li>Multi-structure detection for complex estimates</li>
    <li>RCV, ACV, depreciation, O&P, and tax breakdowns</li>
    <li>Drag-and-drop line item reordering</li>
    <li>Company-branded PDF exports with property photos</li>
  </ul>

  <h2>Module 2: Axiom — Retail and Supplement Proposal Builder</h2>
  <p>Axiom helps you build professional retail proposals from scratch or from EagleView reports, using your company's price lists.</p>
  <h3>How to Use</h3>
  <ol>
    <li>Create a new proposal from the Axiom tab</li>
    <li>Enter customer information (name, address, phone, email)</li>
    <li>Add roof measurements via EagleView upload or manual entry</li>
    <li>Select a price list and customize line items</li>
    <li>Optionally upload an insurance scope for supplement comparison</li>
    <li>Export a professional PDF proposal</li>
  </ol>
  <h3>Key Features</h3>
  <ul>
    <li>EagleView report parsing for automatic measurements</li>
    <li>Company-managed price lists with material and labor items</li>
    <li>Waste factor calculations</li>
    <li>Change order disclaimers in exports</li>
    <li>Insurance scope upload for supplement workflow</li>
  </ul>

  <h2>Module 3: Kratos GPT — AI Assistant</h2>
  <p>Kratos GPT is an AI-powered consulting tool that provides guidance on claim scope, carrier practices, and coverage questions.</p>
  <h3>Available Modes</h3>
  <ul>
    <li><strong>Adjuster Mode:</strong> Simulates adjuster perspectives to help anticipate objections</li>
    <li><strong>Contractor Consultant:</strong> Provides contractor-focused advice on scope and negotiation</li>
    <li><strong>Coverage Analysis:</strong> Analyzes policy language and coverage questions</li>
  </ul>
  <div class="warning">
    <p><strong>⚠ Important:</strong> Kratos GPT provides general guidance only. It does not constitute legal, coverage, or claims advice. Always verify information against actual policy documents and carrier guidelines.</p>
  </div>

  <h2>Module 4: Prometheus — AI Supplement Generator</h2>
  <p>Prometheus is an autonomous AI supplement agent that analyzes carrier estimates and generates complete supplement packages with justification language, UPPA risk monitoring, and a mandatory RCV-increase-only failsafe.</p>
  <h3>How to Use</h3>
  <ol>
    <li>Select a previously parsed Extracta job and choose the insurance carrier</li>
    <li>Optionally upload an EagleView PDF to verify roof measurements (quantities only adjust upward)</li>
    <li>Click "Generate Supplement" — Prometheus analyzes gaps, builds line items, and writes justifications</li>
    <li>Review original estimate items alongside new supplement items</li>
    <li>Use the Revision Chat to request changes or upload contractor bids</li>
    <li>Export a branded combined PDF with original + supplement items</li>
  </ol>
  <h3>Key Features</h3>
  <ul>
    <li><strong>RCV Failsafe:</strong> The estimate total can only go up, never down — any reduction is automatically rejected</li>
    <li><strong>EagleView Verification:</strong> Cross-checks quantities against measurement reports</li>
    <li><strong>Revision Chat:</strong> Iteratively refine the supplement with natural language feedback</li>
    <li><strong>Contractor Bid Upload:</strong> Upload a bid PDF to replace trade items with the bid amount and justification</li>
    <li><strong>History Tab:</strong> Revisit, re-export, or load saved supplements into Kratos GPT as context</li>
    <li><strong>Training Data (Admin):</strong> Upload "before and after" estimate pairs to improve supplement strategies</li>
    <li><strong>UPPA Risk Monitoring:</strong> Flags potential Unfair Property Practices Act concerns</li>
  </ul>
  <div class="warning">
    <p><strong>⚠ Important:</strong> Prometheus generates supplement recommendations based on AI analysis. All outputs should be reviewed by a qualified professional before submission to carriers. Prometheus does not guarantee supplement approval.</p>
  </div>

  <h2>Data Privacy & Security</h2>
  <h3>Personal Information in Parsed Documents</h3>
  <p>When you upload insurance estimates, those documents may contain personally identifiable information (PII) such as homeowner names, addresses, phone numbers, policy numbers, and claim numbers.</p>
  <ul>
    <li>Prism extracts this data only to populate your estimates and proposals</li>
    <li>Data is stored in your company's secure, isolated database environment</li>
    <li>Only users within your company can access your estimates</li>
    <li>You are responsible for ensuring proper authorization to process documents containing third-party PII</li>
  </ul>

  <h3>Best Practices</h3>
  <ul>
    <li>Delete estimates and proposals you no longer need to minimize stored PII</li>
    <li>Do not share login credentials with unauthorized individuals</li>
    <li>Company administrators can manage user access and remove users</li>
    <li>Exported PDFs are generated locally in your browser and are not stored on our servers</li>
  </ul>

  <h2>Disclaimers</h2>
  <div class="disclaimer-box">
    <p><strong>No Legal or Coverage Advice:</strong> Prism is an independent tool and does not provide legal, insurance, or coverage advice. All outputs are for informational purposes only. Always verify numbers and coverage determinations against carrier documentation and consult with licensed professionals.</p>
  </div>
  <div class="disclaimer-box">
    <p><strong>No Carrier Affiliation:</strong> Prism is not affiliated with, endorsed by, or connected to any insurance carrier, adjusting firm, or third-party administrator.</p>
  </div>
  <div class="disclaimer-box">
    <p><strong>Accuracy Disclaimer:</strong> While Prism strives for accurate parsing and calculations, automated extraction from PDF documents may occasionally produce errors. Users are responsible for reviewing and verifying all extracted data.</p>
  </div>
  <div class="disclaimer-box">
    <p><strong>Data Responsibility:</strong> By using Prism, you acknowledge that you are responsible for the data you upload, the accuracy of the information you enter, and compliance with all applicable data protection laws and regulations.</p>
  </div>

  <div class="footer">
    <p>Prism &mdash; Independent Contractor Estimating Platform &mdash; This document is for informational purposes only.</p>
    <p>&copy; 2026 Prism Intelligence LLC. All rights reserved.</p>
    <p>Generated on ${new Date().toLocaleDateString()}</p>
  </div>
</body>
</html>`;

  printWindow.document.write(html);
  printWindow.document.close();
};
