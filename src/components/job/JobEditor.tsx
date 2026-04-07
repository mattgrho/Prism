import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import { JobData, TRADE_CATEGORIES, safeNum, GroupedTrade } from '@/lib/constants';
import { JobParser } from './JobParser';
import { useJobs } from '@/hooks/useJobs';
import { useCustomTrades } from '@/hooks/useCustomTrades';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Download, Save, ChevronDown, Loader2, Building2 } from 'lucide-react';
import { CrmClientPrompt } from '@/components/shared/CrmClientPrompt';
import { EstimateDatePicker } from '@/components/shared/EstimateDatePicker';
import { PropertyPhotoUpload } from '@/components/shared/PropertyPhotoUpload';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { mergeCompanyTheme, CompanyPdfTheme, CSS_VARS } from '@/lib/companyThemes';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CompanyInfo {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_path: string | null;
  custom_pdf_theme: Partial<CompanyPdfTheme> | null;
}

interface JobEditorProps {
  user: User;
  jobData: JobData;
  setJobData: (data: JobData) => void;
  onBack: () => void;
}

export const JobEditor = ({ user, jobData, setJobData, onBack }: JobEditorProps) => {
  const [status, setStatus] = useState('');
  const [jobTitle, setJobTitle] = useState(jobData.title || `New Estimate - ${new Date().toLocaleDateString()}`);
  const { saveJob } = useJobs(user.id);
  const [userCompanies, setUserCompanies] = useState<CompanyInfo[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [customScopeSummary, setCustomScopeSummary] = useState<string | null>(null);
  const [defaultTemplateLoaded, setDefaultTemplateLoaded] = useState(false);
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [pendingExportAction, setPendingExportAction] = useState<'preview' | 'save-settings' | null>(null);
  const [propertyPhotoDataUrl, setPropertyPhotoDataUrl] = useState<string | null>(null);
  const [estimateDate, setEstimateDate] = useState<Date>(new Date());
  const [showCrmPrompt, setShowCrmPrompt] = useState(false);
  const [jobClientId, setJobClientId] = useState<string | null>(null);
  const crmPromptShown = useRef(false);

  // Fetch custom trades for the selected company
  const { customTrades } = useCustomTrades(selectedCompanyId);

  // Derived selected company
  const userCompany = useMemo(() => {
    if (!selectedCompanyId) return userCompanies[0] || null;
    return userCompanies.find(c => c.id === selectedCompanyId) || null;
  }, [userCompanies, selectedCompanyId]);

  // Fetch all user's companies
  useEffect(() => {
    const fetchUserCompanies = async () => {
      // Get all user's companies through user_companies join table
      const { data: userCompanyData } = await supabase
        .from('user_companies')
        .select('company_id')
        .eq('user_id', user.id);

      if (userCompanyData && userCompanyData.length > 0) {
        const companyIds = userCompanyData.map(uc => uc.company_id);
        const { data: companiesData } = await supabase
          .from('companies')
          .select('*')
          .in('id', companyIds);

        if (companiesData) {
          // Map data to proper types
          const mappedCompanies: CompanyInfo[] = companiesData.map(c => ({
            id: c.id,
            name: c.name,
            address: c.address,
            city: c.city,
            state: c.state,
            zip: c.zip,
            phone: c.phone,
            email: c.email,
            website: c.website,
            logo_path: c.logo_path,
            custom_pdf_theme: c.custom_pdf_theme as Partial<CompanyPdfTheme> | null,
          }));
          setUserCompanies(mappedCompanies);
          // Default to first company
          if (mappedCompanies.length > 0 && !selectedCompanyId) {
            setSelectedCompanyId(mappedCompanies[0].id);
          }
        }
      }
    };

    fetchUserCompanies();
  }, [user.id]);

  // Load default scope summary template for new estimates
  useEffect(() => {
    const loadDefaultTemplate = async () => {
      // Only load for new estimates (no existing job id) and only once
      if (jobData.id || defaultTemplateLoaded) return;
      
      try {
        // Get user's default template preference
        const { data: profileData } = await supabase
          .from('profiles')
          .select('default_scope_template_id')
          .eq('id', user.id)
          .single();
        
        if (profileData?.default_scope_template_id) {
          // Fetch the template content
          const { data: templateData } = await supabase
            .from('scope_summary_templates')
            .select('content')
            .eq('id', profileData.default_scope_template_id)
            .single();
          
          if (templateData?.content) {
            setCustomScopeSummary(templateData.content);
          }
        }
      } catch (error) {
        console.error('Error loading default template:', error);
      } finally {
        setDefaultTemplateLoaded(true);
      }
    };
    
    loadDefaultTemplate();
  }, [user.id, jobData.id, defaultTemplateLoaded]);

  // Derived Calculation Logic with O&P Rules:
  // - O&P is NOT depreciated - always included in full in ACV and RCV
  // - Rule 1: If O&P on line items, total ACV already includes O&P
  // - Rule 2: If O&P only on summary, distribute to trades proportionally
  // - Rule 3: O&P included in ALL totals (first payment, ACV, RCV)
  const {
    rcvTotal,
    depreciationTotal,
    acvTotal,
    deductible,
    adjustedRCVTotal,
    adjustedACVTotal,
    firstPaymentDue,
    acvMinusDeductible,
    totalOP,
    totalTax,
    groupedMaterials
  } = useMemo(() => {
    // --- STABILITY FIX: Safe Check and Immediate Default Return ---
    if (!jobData || !jobData.structuredResult) {
      return {
        rcvTotal: 0, depreciationTotal: 0, acvTotal: 0, deductible: 0,
        adjustedRCVTotal: 0, adjustedACVTotal: 0, firstPaymentDue: 0, acvMinusDeductible: 0,
        totalOP: 0, totalTax: 0, groupedMaterials: {} as Record<string, GroupedTrade>
      };
    }

    const result = jobData.structuredResult;
    const materials = result.materials || [];
    const tradeStatus = jobData.tradeInclusionStatus || {};

    let totalClaimRCV = safeNum(result.rcvTotal);
    let totalClaimDepreciation = safeNum(result.depreciationTotal);
    let policyDeductible = safeNum(result.deductible);
    let summaryOP = safeNum(result.totalOP);
    const opIncludedInLineItems = result.opIncludedInLineItems ?? false;
    
    // Tax from the estimate summary (if lump-summed)
    let summaryTax = safeNum(result.totalTax);
    const taxIncludedInLineItems = result.taxIncludedInLineItems ?? false;

    let calculatedRCVByLineItems = 0;
    let lineItemOPTotal = 0;
    let lineItemTaxTotal = 0;
    const grouped: Record<string, GroupedTrade> = {};

    // 1. Initialize Grouped Trades (standard + custom)
    const allTradeNames = [...TRADE_CATEGORIES, ...customTrades.map(ct => ct.name)];
    for (const trade of allTradeNames) {
      grouped[trade] = {
        rcvCost: 0,
        depreciationCost: 0,
        acvCost: 0,
        opCost: 0,
        taxCost: 0,
        included: tradeStatus[trade] || false,
        items: []
      };
    }

    // 2. Tally Costs, O&P, and Tax from line items (excluding individually excluded items)
    materials.forEach(item => {
      // Skip excluded items
      if (item.excluded) return;
      
      const rcv = safeNum(item.quantity) * safeNum(item.unitCost);
      const opAmount = safeNum(item.opAmount);
      const taxAmount = safeNum(item.taxAmount);
      calculatedRCVByLineItems += rcv;
      lineItemOPTotal += opAmount;
      lineItemTaxTotal += taxAmount;

      const trade = item.trade || 'Miscellaneous';

      if (grouped[trade]) {
        grouped[trade].rcvCost += rcv;
        grouped[trade].opCost += opAmount;
        grouped[trade].taxCost += taxAmount;
        grouped[trade].items.push(item);
      } else if (grouped['Miscellaneous']) {
        grouped['Miscellaneous'].rcvCost += rcv;
        grouped['Miscellaneous'].opCost += opAmount;
        grouped['Miscellaneous'].taxCost += taxAmount;
        grouped['Miscellaneous'].items.push(item);
      }
    });

    // 3. Determine total O&P to use
    // Rule 1 & 2: Use line item O&P if present, otherwise use summary O&P
    const effectiveOP = lineItemOPTotal > 0 ? lineItemOPTotal : summaryOP;
    
    // 4. Determine total Tax to use
    // Same rules as O&P: Use line item tax if present, otherwise use summary tax
    const effectiveTax = lineItemTaxTotal > 0 ? lineItemTaxTotal : summaryTax;

    // If O&P is from summary (not line items), distribute proportionally to trades
    if (lineItemOPTotal === 0 && summaryOP > 0 && calculatedRCVByLineItems > 0) {
      for (const trade of allTradeNames) {
        const tradeRCV = grouped[trade].rcvCost;
        const opShare = (tradeRCV / calculatedRCVByLineItems) * summaryOP;
        grouped[trade].opCost = opShare;
      }
    }
    
    // If Tax is from summary (not line items), distribute proportionally to trades
    // Calculate average tax percentage: avgTaxRate = totalTax / rcvTotal
    if (lineItemTaxTotal === 0 && summaryTax > 0 && calculatedRCVByLineItems > 0) {
      for (const trade of allTradeNames) {
        const tradeRCV = grouped[trade].rcvCost;
        const taxShare = (tradeRCV / calculatedRCVByLineItems) * summaryTax;
        grouped[trade].taxCost = taxShare;
      }
    }

    // 5. Calculate Depreciation and ACV per Trade (O&P and Tax are NOT depreciated)
    // Use per-line-item depreciation when available, otherwise fall back to ratio method
    
    // Check if we have per-item depreciation data
    let totalLineItemDepreciation = 0;
    materials.forEach(item => {
      if (item.excluded) return;
      totalLineItemDepreciation += safeNum(item.depreciationAmount);
    });
    
    const usePerItemDepreciation = totalLineItemDepreciation > 0;
    const depreciationRatio = (!usePerItemDepreciation && calculatedRCVByLineItems > 0) 
      ? (totalClaimDepreciation / calculatedRCVByLineItems) 
      : 0;

    // If using per-item depreciation, accumulate per trade
    if (usePerItemDepreciation) {
      for (const trade of allTradeNames) {
        let tradeDep = 0;
        (grouped[trade].items || []).forEach(item => {
          if (!item.excluded) {
            tradeDep += safeNum(item.depreciationAmount);
          }
        });
        grouped[trade].depreciationCost = tradeDep;
      }
    }
    
    let adjustedRCV = 0;
    let adjustedACV = 0;
    let adjustedOP = 0;
    let adjustedTax = 0;

    for (const trade of allTradeNames) {
      const tradeRCV = grouped[trade].rcvCost;
      const tradeOP = grouped[trade].opCost;
      const tradeTax = grouped[trade].taxCost;
      
      // If not using per-item depreciation, calculate via ratio
      if (!usePerItemDepreciation) {
        grouped[trade].depreciationCost = tradeRCV * depreciationRatio;
      }
      
      const tradeDepreciation = grouped[trade].depreciationCost;
      const tradeACVBase = tradeRCV - tradeDepreciation;
      
      // ACV includes base + O&P + Tax (since O&P and Tax are not depreciated)
      grouped[trade].acvCost = tradeACVBase + tradeOP + tradeTax;

      if (grouped[trade].included) {
        adjustedRCV += tradeRCV + tradeOP + tradeTax;
        adjustedACV += tradeACVBase + tradeOP + tradeTax;
        adjustedOP += tradeOP;
        adjustedTax += tradeTax;
      }
    }

    // 6. Final totals
    // Rule 3: O&P and Tax are included in ALL totals
    const finalAdjustedRCV = adjustedRCV;
    const finalAdjustedACV = adjustedACV;

    // First Payment = ACV of Included Trades (includes O&P and Tax)
    const payment = finalAdjustedACV;
    const remainingACV = finalAdjustedACV - policyDeductible;

    // Calculate total O&P and Tax (effective)
    const totalOPAmount = effectiveOP;
    const totalTaxAmount = effectiveTax;

    return {
      rcvTotal: totalClaimRCV,
      depreciationTotal: totalClaimDepreciation,
      acvTotal: totalClaimRCV - totalClaimDepreciation + effectiveOP + effectiveTax, // Include O&P and Tax in total ACV
      deductible: policyDeductible,
      adjustedRCVTotal: finalAdjustedRCV,
      adjustedACVTotal: finalAdjustedACV,
      firstPaymentDue: payment,
      acvMinusDeductible: remainingACV,
      totalOP: totalOPAmount,
      totalTax: totalTaxAmount,
      groupedMaterials: grouped
    };
  }, [jobData, customTrades]);

  // 2. Automatic Save Function
  const saveJobHandler = useCallback(async () => {
    const jobToSave: JobData = {
      ...jobData,
      title: jobTitle,
      lastSaved: new Date().toISOString(),
      userId: user.id,
    };

    const { error } = await saveJob(jobToSave);
    if (!error) {
      setStatus(`Saved: ${new Date().toLocaleTimeString()}`);
      // Silently sync line items to catalog in the background
      supabase.functions.invoke('sync-catalog-items', {
        body: { job_id: jobToSave.id },
      }).catch((err) => console.warn('Catalog sync failed:', err));

      // Prompt CRM client creation if no client linked (once per session)
      if (!jobClientId && !crmPromptShown.current) {
        crmPromptShown.current = true;
        // Check DB for existing client_id
        const { data: jobRow } = await supabase
          .from('jobs')
          .select('client_id')
          .eq('id', jobToSave.id)
          .single();
        if (!jobRow?.client_id) {
          setShowCrmPrompt(true);
        } else {
          setJobClientId(jobRow.client_id);
        }
      }
    } else {
      setStatus('Save Error!');
    }
  }, [jobData, jobTitle, saveJob, user.id, jobClientId]);

  // Auto-save effect
  useEffect(() => {
    const interval = setInterval(() => {
      saveJobHandler();
    }, 10000);

    return () => clearInterval(interval);
  }, [saveJobHandler]);

  // Generate dynamic scope summary based on inclusions/exclusions
  const generateScopeSummary = () => {
    const includedTrades: string[] = [];
    const excludedTrades: string[] = [];
    const excludedLineItems: string[] = [];
    
    // Check trade-level inclusions (standard + custom)
    const allTradeKeys = Object.keys(groupedMaterials);
    allTradeKeys.forEach(trade => {
      const group = groupedMaterials[trade];
      if (!group || group.rcvCost === 0) return;
      
      if (group.included) {
        includedTrades.push(trade);
      } else {
        excludedTrades.push(trade);
      }
    });
    
    // Check for individually excluded line items within included trades
    const materials = jobData.structuredResult?.materials || [];
    materials.forEach(item => {
      if (item.excluded) {
        excludedLineItems.push(item.item || 'Unknown item');
      }
    });
    
    // Build summary text
    let summary = '';
    
    if (includedTrades.length > 0) {
      summary += `SCOPE INCLUDED (Your Work): ${includedTrades.join(', ')}.\n\n`;
      summary += `Total for included scope: RCV $${adjustedRCVTotal.toFixed(2)}, ACV $${adjustedACVTotal.toFixed(2)}\n`;
      summary += `First Payment Due: $${firstPaymentDue.toFixed(2)}\n`;
      summary += `After Deductible ($${deductible.toFixed(2)}): $${acvMinusDeductible.toFixed(2)}`;
    }
    
    if (excludedTrades.length > 0) {
      summary += `\n\nSCOPE EXCLUDED (Subcontracted/Other): ${excludedTrades.join(', ')}.`;
    }
    
    if (excludedLineItems.length > 0) {
      summary += `\n\nINDIVIDUAL LINE ITEMS EXCLUDED: ${excludedLineItems.slice(0, 10).join('; ')}`;
      if (excludedLineItems.length > 10) {
        summary += ` ...and ${excludedLineItems.length - 10} more items.`;
      }
    }
    
    if (includedTrades.length === 0) {
      summary = 'No trades have been marked as included in your scope. Toggle trades on the right panel to include them in your scope.';
    }
    
    return summary;
  };

  // Generate PDF HTML content
  const generatePDFContent = (photoOverride?: string | null) => {
    const photoUrl = photoOverride !== undefined ? photoOverride : propertyPhotoDataUrl;
    // Get company-specific theme (merged with custom colors if set)
    const theme: CompanyPdfTheme = mergeCompanyTheme(userCompany?.name, userCompany?.custom_pdf_theme);
    
    
    // Build company header info
    const companyLogoUrl = userCompany?.logo_path 
      ? supabase.storage.from('company-logos').getPublicUrl(userCompany.logo_path).data.publicUrl 
      : null;
    
    const companyAddress = userCompany 
      ? [userCompany.address, userCompany.city, userCompany.state, userCompany.zip].filter(Boolean).join(', ')
      : null;

    const today = estimateDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Build HTML table rows grouped by trade
    const allTradeKeys = [...TRADE_CATEGORIES, ...customTrades.map(ct => ct.name)];
    const tradeSections = allTradeKeys.map(trade => {
      const group = groupedMaterials[trade];
      if (!group || group.rcvCost === 0) return '';

      const isIncluded = group.included;
      const statusText = isIncluded ? 'INCLUDED' : 'EXCLUDED';
      const statusBadgeBg = isIncluded ? theme.primaryColor : CSS_VARS.destructive;
      const costDisplay = safeNum(group.rcvCost);
      const acvDisplay = safeNum(group.acvCost);
      const depDisplay = safeNum(group.depreciationCost);
      const opDisplay = safeNum(group.opCost);
      const taxDisplay = safeNum(group.taxCost);

      // Filter out excluded line items from the display
      const visibleItems = (group.items || []).filter(item => !item.excluded);
      
      const itemRows = visibleItems.map(item => {
        const opAmount = safeNum(item.opAmount);
        const taxAmount = safeNum(item.taxAmount);
        const lineNumber = item.lineNumber || '';
        return `
          <tr class="item-row">
            <td class="line-num">${lineNumber}</td>
            <td class="item-name">${item.item}</td>
            <td class="text-right">${safeNum(item.quantity)}</td>
            <td class="text-right">$${safeNum(item.unitCost).toFixed(2)}</td>
            <td class="text-right">$${(safeNum(item.quantity) * safeNum(item.unitCost)).toFixed(2)}</td>
            <td class="text-right op-value">${opAmount > 0 ? '$' + opAmount.toFixed(2) : '—'}</td>
            <td class="text-right tax-value">${taxAmount > 0 ? '$' + taxAmount.toFixed(2) : '—'}</td>
          </tr>
        `;
      }).join('');

      const rcvWithTax = costDisplay + taxDisplay;

      return `
        <div class="trade-section ${isIncluded ? '' : 'excluded'}">
          <div class="trade-header" style="background: linear-gradient(135deg, ${isIncluded ? theme.gradientStart : CSS_VARS.destructive}, ${isIncluded ? theme.gradientEnd : 'hsl(0, 70%, 50%)'});">
            <div class="trade-title">
              <span class="trade-name">${trade}</span>
              <span class="status-badge" style="background: rgba(255,255,255,0.2);">${statusText}</span>
            </div>
            <div class="trade-summary">
              <span class="summary-item">RCV: $${rcvWithTax.toFixed(2)}</span>
              <span class="summary-item">DEP: $${depDisplay.toFixed(2)}</span>
              <span class="summary-item highlight">ACV: $${acvDisplay.toFixed(2)}</span>
              ${opDisplay > 0 ? `<span class="summary-item op">O&P: $${opDisplay.toFixed(2)}</span>` : ''}
            </div>
          </div>
          <table class="items-table">
            <thead>
              <tr>
                <th class="line-num-header">Ln#</th>
                <th>Item Description</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Unit Cost</th>
                <th class="text-right">Line RCV</th>
                <th class="text-right">O&P</th>
                <th class="text-right">Tax</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
          </table>
        </div>
      `;
    }).join('');

    // Use custom summary if edited, otherwise generate dynamic one
    const scopeSummary = customScopeSummary !== null ? customScopeSummary : generateScopeSummary();


    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${jobTitle} - Extracta Estimate Breakdown</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
          
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            font-size: 11px;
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
          
          /* Customer Info */
          .customer-bar {
            display: flex;
            gap: 24px;
            padding: 14px 18px;
            background: linear-gradient(135deg, ${theme.gradientStart}, ${theme.gradientEnd});
            border-radius: 8px;
            margin-bottom: 20px;
          }
          
          .customer-bar .info-group {
            flex: 1;
          }
          
          .customer-bar .label {
            font-size: 8px;
            font-weight: 600;
            color: rgba(255,255,255,0.85);
            text-transform: uppercase;
            letter-spacing: 0.06em;
            margin-bottom: 4px;
          }
          
          .customer-bar .value {
            font-size: 11px;
            color: white;
            font-weight: 500;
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
          
          /* Scope Summary */
          .scope-summary {
            background: ${theme.lightBg};
            border: 2px solid ${theme.borderColor};
            border-radius: 10px;
            padding: 18px 20px;
            margin-bottom: 24px;
          }
          
          .scope-summary h2 {
            font-size: 11px;
            font-weight: 700;
            color: ${theme.primaryColor};
            text-transform: uppercase;
            letter-spacing: 0.06em;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid ${theme.borderColor};
          }
          
          .scope-summary p {
            font-size: 11px;
            line-height: 1.7;
            color: ${CSS_VARS.textSecondary};
            white-space: pre-wrap;
          }
          
          /* Financial Cards */
          .financial-grid {
            display: flex;
            gap: 16px;
            margin-bottom: 28px;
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
          
          .financial-card.claim {
            background: linear-gradient(135deg, ${theme.darkBg}, ${theme.primaryColor});
            color: white;
          }
          
          .financial-card.payment {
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
          
          .financial-table .highlight {
            color: ${theme.accentColor};
            font-weight: 700;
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
          
          .financial-card .breakdown {
            margin-top: 12px;
            padding-top: 12px;
            border-top: 1px solid rgba(255,255,255,0.2);
            font-size: 10px;
            position: relative;
            z-index: 1;
          }
          
          .financial-card .breakdown-row {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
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
            margin-bottom: 18px;
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid ${theme.borderColor};
            break-inside: avoid;
          }
          
          .trade-section.excluded {
            opacity: 0.75;
          }
          
          .trade-header {
            padding: 12px 16px;
            color: white;
          }
          
          .trade-title {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-bottom: 6px;
          }
          
          .trade-name {
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.02em;
          }
          
          .status-badge {
            font-size: 8px;
            font-weight: 600;
            padding: 3px 8px;
            border-radius: 3px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          
          .trade-summary {
            display: flex;
            gap: 16px;
            font-size: 10px;
            opacity: 0.9;
          }
          
          .trade-summary .summary-item {
            font-weight: 500;
          }
          
          .trade-summary .highlight {
            font-weight: 700;
          }
          
          .trade-summary .op {
            color: ${theme.accentColor};
          }
          
          .items-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }
          
          .items-table th {
            text-align: left;
            padding: 10px 12px;
            background: ${theme.lightBg};
            font-size: 8px;
            font-weight: 600;
            color: ${CSS_VARS.textSecondary};
            text-transform: uppercase;
            letter-spacing: 0.04em;
            border-bottom: 1px solid ${theme.borderColor};
          }
          
          .items-table th.text-right {
            text-align: right;
          }
          
          .items-table th.line-num-header {
            width: 5%;
            text-align: center;
          }
          
          .items-table td {
            padding: 8px 12px;
            border-bottom: 1px solid ${CSS_VARS.borderLight};
          }
          
          .items-table .line-num {
            text-align: center;
            color: ${CSS_VARS.textMuted};
            font-size: 9px;
          }
          
          .items-table .text-right {
            text-align: right;
          }
          
          .items-table .op-value {
            color: ${theme.accentColor};
          }
          
          .items-table .tax-value {
            color: ${CSS_VARS.textMuted};
          }
          
          .items-table tr:last-child td {
            border-bottom: none;
          }
          
          
          /* Footer */
          .footer {
            margin-top: 20px;
            padding-top: 12px;
            border-top: 1px solid ${CSS_VARS.borderLight};
            text-align: center;
            font-size: 8px;
            color: ${CSS_VARS.textMuted};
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
            ${companyLogoUrl ? `<img src="${companyLogoUrl}" alt="${userCompany?.name}" class="company-logo" />` : ''}
            <div class="company-details">
              ${userCompany ? `<h1>${userCompany.name}</h1>` : ''}
              ${companyAddress ? `<p>${companyAddress}</p>` : ''}
              ${userCompany?.phone ? `<p>${userCompany.phone}</p>` : ''}
              ${userCompany?.email ? `<p>${userCompany.email}</p>` : ''}
            </div>
          </div>
          <div class="report-meta">
            <div class="report-badge">Extracta Estimate</div>
            <div class="report-title">${jobTitle}</div>
            <div class="report-date">${today} • ${user.email}</div>
          </div>
        </div>
        
        <div class="customer-bar">
          <div class="info-group">
            <div class="label">Customer</div>
            <div class="value">${jobData.structuredResult?.customerName || 'N/A'}</div>
          </div>
          <div class="info-group">
            <div class="label">Property Address</div>
            <div class="value">${jobData.structuredResult?.address || 'N/A'}</div>
          </div>
        </div>
        
        ${photoUrl ? `
        <div class="property-photo">
          <img src="${photoUrl}" alt="Property Photo" />
        </div>
        ` : ''}
        
        <div class="scope-summary">
          <h2>Scope of Work Summary</h2>
          <p>${scopeSummary}</p>
        </div>
        
        <div class="financial-grid">
          <div class="financial-card claim">
            <h3>Full Claim Financial Summary</h3>
            <table class="financial-table">
              <tr><td>RCV Total:</td><td>$${(rcvTotal + totalTax).toFixed(2)}${totalTax > 0 ? ' <span style="font-size: 9px; opacity: 0.7;">(incl. Tax)</span>' : ''}</td></tr>
              <tr><td>(-) Depreciation:</td><td>$${depreciationTotal.toFixed(2)}</td></tr>
              ${totalOP > 0 ? `<tr><td style="color: ${theme.accentColor};">O&P (Not Depreciated):</td><td style="color: ${theme.accentColor};">$${totalOP.toFixed(2)}</td></tr>` : ''}
              <tr class="divider"><td style="font-weight: 700;">ACV Total:</td><td style="font-weight: 700;">$${acvTotal.toFixed(2)}</td></tr>
              <tr><td class="highlight">Deductible:</td><td class="highlight">$${deductible.toFixed(2)}</td></tr>
            </table>
          </div>
          <div class="financial-card payment">
            <h3 style="text-align: center;">First Payment Due</h3>
            <div class="big-number">$${firstPaymentDue.toFixed(2)}</div>
            <div class="breakdown">
              <div class="breakdown-row"><span>ACV (Included Trades):</span><span>$${(adjustedACVTotal - (totalOP > 0 ? totalOP : 0) - (totalTax > 0 ? totalTax : 0)).toFixed(2)}</span></div>
              ${totalOP > 0 ? `<div class="breakdown-row"><span>(+) O&P:</span><span>$${totalOP.toFixed(2)}</span></div>` : ''}
              ${totalTax > 0 ? `<div class="breakdown-row"><span>(+) Tax:</span><span>$${totalTax.toFixed(2)}</span></div>` : ''}
              <div class="breakdown-row" style="border-top: 1px solid rgba(255,255,255,0.3); padding-top: 6px; margin-top: 4px;">
                <span style="font-weight: 700;">(-) Deductible:</span>
                <span style="color: hsl(0, 100%, 85%);">$${deductible.toFixed(2)}</span>
              </div>
              <div class="breakdown-row" style="font-weight: 700; color: ${theme.accentColor};">
                <span>Net Payment:</span>
                <span>$${acvMinusDeductible.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div class="section-header">
          <h2>Detailed Breakdown by Trade</h2>
        </div>
        
        ${tradeSections}
        
        
        <div class="footer">
          This estimate breakdown is for informational purposes only. Always verify numbers against carrier documentation.
        </div>
      </body>
      </html>
    `;
  };

  // Trigger photo upload dialog before export
  const initiateExport = (action: 'preview' | 'save-settings') => {
    setPendingExportAction(action);
    setShowPhotoUpload(true);
  };

  const handlePhotoConfirm = (photoDataUrl: string | null, preOpenedWindow?: Window | null) => {
    setPropertyPhotoDataUrl(photoDataUrl);
    setShowPhotoUpload(false);
    if (pendingExportAction === 'preview') {
      doPreviewPDF(photoDataUrl, preOpenedWindow);
    } else if (pendingExportAction === 'save-settings') {
      doSavePDFSettings(photoDataUrl);
    }
    setPendingExportAction(null);
  };

  const handlePhotoSkip = (preOpenedWindow?: Window | null) => {
    setPropertyPhotoDataUrl(null);
    setShowPhotoUpload(false);
    if (pendingExportAction === 'preview') {
      doPreviewPDF(null, preOpenedWindow);
    } else if (pendingExportAction === 'save-settings') {
      doSavePDFSettings(null);
    }
    setPendingExportAction(null);
  };

  // Preview PDF — opens in a new browser tab so users can save from there
  const doPreviewPDF = (photoUrl: string | null, preOpenedWindow?: Window | null) => {
    const htmlContent = generatePDFContent(photoUrl);

    // Use pre-opened window if available, otherwise open a new one
    const targetWindow = preOpenedWindow || window.open('', '_blank');
    if (targetWindow) {
      targetWindow.document.open();
      targetWindow.document.write(htmlContent);
      targetWindow.document.close();
    } else {
      toast.error('Popup blocked — please allow popups for this site');
      return;
    }

    setStatus('PDF preview opened.');
    toast.success('PDF opened in new tab — save from there');
  };

  // Save PDF settings (photo choice + photo path to DB so user doesn't redo it)
  const [isSavingPDF, setIsSavingPDF] = useState(false);
  
  const doSavePDFSettings = async (photoUrl: string | null) => {
    setIsSavingPDF(true);
    try {
      // Save the property photo path to the job record
      const photoPath = photoUrl ? `${user.id}/${jobData.id}.jpg` : null;
      
      await supabase
        .from('jobs')
        .update({ property_photo_path: photoPath })
        .eq('id', jobData.id);
      
      toast.success('PDF settings saved! Your photo choice will be remembered.');
      setStatus(`Settings saved: ${new Date().toLocaleTimeString()}`);
    } catch (error: any) {
      console.error('Error saving PDF settings:', error);
      toast.error('Failed to save settings: ' + error.message);
    } finally {
      setIsSavingPDF(false);
    }
  };

  const updateJobDataHandler = (newJobData: JobData) => {
    setJobData(newJobData);
  };

  return (
    <div className="dark p-4 md:p-8 w-full h-full flex flex-col bg-background">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 mb-6">
        <Input
          type="text"
          placeholder="Estimate Title"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          className="p-2 text-2xl font-bold border-b-4 rounded-md focus:outline-none focus:ring-2 w-full md:w-[60%] border-primary text-foreground"
        />
        <div className="flex flex-wrap gap-2 items-center">
          <EstimateDatePicker date={estimateDate} onDateChange={setEstimateDate} />
          <div className="text-sm text-muted-foreground italic hidden md:block">{status}</div>
          
          {/* Company Selector for PDF Export */}
          {userCompanies.length > 1 && (
            <Select value={selectedCompanyId || ''} onValueChange={setSelectedCompanyId}>
              <SelectTrigger className="w-[160px] md:w-[200px]">
                <Building2 className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Select company" />
              </SelectTrigger>
              <SelectContent>
                {userCompanies.map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <Button
            onClick={onBack}
            variant="outline"
            className="px-3 py-2 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">My Estimates</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="px-3 py-2 text-sm font-bold flex items-center gap-1.5 bg-primary"
                disabled={isSavingPDF}
              >
                {isSavingPDF ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="hidden sm:inline">Saving...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    <span className="hidden sm:inline">Export</span>
                    <ChevronDown className="w-4 h-4 text-foreground" />
                  </>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-card border shadow-lg z-50">
              <DropdownMenuItem onClick={() => initiateExport('preview')} className="cursor-pointer">
                <Download className="w-4 h-4 mr-2" />
                Preview PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => initiateExport('save-settings')} className="cursor-pointer">
                <Save className="w-4 h-4 mr-2" />
                Save PDF Settings
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <PropertyPhotoUpload
        open={showPhotoUpload}
        onClose={() => { setShowPhotoUpload(false); setPendingExportAction(null); }}
        onConfirm={handlePhotoConfirm}
        onSkip={handlePhotoSkip}
        entityId={jobData.id}
        userId={user.id}
        preOpenWindow={pendingExportAction === 'preview'}
      />

      <div className="flex-grow min-h-0">
        <JobParser
          jobData={jobData}
          updateJobData={updateJobDataHandler}
          adjustedRCVTotal={adjustedRCVTotal}
          firstPaymentDue={firstPaymentDue}
          adjustedACVTotal={adjustedACVTotal}
          acvMinusDeductible={acvMinusDeductible}
          deductible={deductible}
          groupedMaterials={groupedMaterials}
          scopeSummary={customScopeSummary !== null ? customScopeSummary : generateScopeSummary()}
          onScopeSummaryChange={setCustomScopeSummary}
          onResetScopeSummary={() => setCustomScopeSummary(null)}
          userId={user.id}
          companyId={selectedCompanyId}
          customTrades={customTrades}
        />
      </div>

      <CrmClientPrompt
        open={showCrmPrompt}
        onOpenChange={setShowCrmPrompt}
        userId={user.id}
        companyId={selectedCompanyId}
        prefillData={{
          customerName: jobData.structuredResult?.customerName,
          customerAddress: jobData.structuredResult?.address,
        }}
        onClientCreated={async (clientId) => {
          setJobClientId(clientId);
          // Link client to the job in DB
          await supabase
            .from('jobs')
            .update({ client_id: clientId })
            .eq('id', jobData.id);
        }}
        onSkip={() => setShowCrmPrompt(false)}
        moduleName="Extracta"
      />
    </div>
  );
};