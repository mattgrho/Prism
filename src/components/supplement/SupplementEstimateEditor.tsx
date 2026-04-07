import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { User } from '@supabase/supabase-js';
import { ArrowLeft, Save, Download, Loader2, FileText, ChevronDown, Building2, Shield } from 'lucide-react';
import { EstimateDatePicker } from '@/components/shared/EstimateDatePicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

import { SupplementEstimate, SupplementLineItem } from '@/types/supplement';
import { useSupplementEstimates } from '@/hooks/useSupplementEstimates';
import { usePriceList } from '@/hooks/usePriceList';
import { useXactimateCatalog } from '@/hooks/useXactimateCatalog';
import { useCompany } from '@/hooks/useCompany';
import { SupplementLineItemPicker } from './SupplementLineItemPicker';
import { SupplementLineItemsTable } from './SupplementLineItemsTable';
import { useSupplementPdfExport } from './SupplementPdfExport';
import { CustomerInfoPanel } from '@/components/retail/CustomerInfoPanel';
import { PropertyPhotoUpload } from '@/components/shared/PropertyPhotoUpload';
import { CrmClientPrompt } from '@/components/shared/CrmClientPrompt';
import { TradeCategory, safeNum } from '@/lib/constants';

interface SupplementEstimateEditorProps {
  user: User;
  estimate: SupplementEstimate;
  onBack: () => void;
}

interface CompanyOption {
  id: string;
  name: string;
  logo_path: string | null;
}

export const SupplementEstimateEditor = ({ user, estimate: initialEstimate, onBack }: SupplementEstimateEditorProps) => {
  const [estimate, setEstimate] = useState<SupplementEstimate>(initialEstimate);
  const [isSaving, setIsSaving] = useState(false);
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);
  const [availableCompanies, setAvailableCompanies] = useState<CompanyOption[]>([]);
  const [selectedPdfCompanyId, setSelectedPdfCompanyId] = useState<string | null>(null);
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [propertyPhotoDataUrl, setPropertyPhotoDataUrl] = useState<string | null>(null);
  const [pendingExportAction, setPendingExportAction] = useState<'preview' | 'save-settings' | null>(null);
  const [showCrmPrompt, setShowCrmPrompt] = useState(false);
  const crmPromptShown = useRef(false);
  const [estimateDate, setEstimateDate] = useState<Date>(new Date());

  const { saveEstimate } = useSupplementEstimates(user.id);
  const { currentPriceList, isLoading: priceListLoading, createDefaultPriceList } = usePriceList(userCompanyId);
  const { items: xactimateCatalog, isLoading: xactimateCatalogLoading } = useXactimateCatalog(userCompanyId);
  const { company: pdfCompany, logoUrl: pdfLogoUrl } = useCompany(selectedPdfCompanyId || userCompanyId);


  // Fetch user companies
  useEffect(() => {
    const fetch = async () => {
      const { data: ucData } = await supabase.from('user_companies').select('company_id').eq('user_id', user.id);
      if (ucData && ucData.length > 0) {
        const ids = ucData.map(uc => uc.company_id);
        const { data: companies } = await supabase.from('companies').select('id, name, logo_path').in('id', ids);
        if (companies && companies.length > 0) {
          setAvailableCompanies(companies);
          setUserCompanyId(companies[0].id);
          setSelectedPdfCompanyId(companies[0].id);
          setEstimate(prev => ({ ...prev, companyId: companies[0].id }));
        }
      }
    };
    fetch();
  }, [user.id]);

  // Parsed scope items from the original structured result
  const parsedScopeItems = useMemo(() => estimate.structuredResult?.materials || [], [estimate.structuredResult]);

  // Totals
  const totals = useMemo(() => {
    const included = estimate.lineItems.filter(i => !i.excluded);
    const total = included.reduce((s, i) => s + i.totalPrice, 0);
    return { total, itemCount: included.length };
  }, [estimate.lineItems]);

  const { generatePdf: supplementPdfExport } = useSupplementPdfExport({
    estimate,
    company: pdfCompany,
    logoUrl: pdfLogoUrl,
    totals,
    propertyPhotoDataUrl,
    estimateDate,
  });

  // Add item
  const handleAddItem = useCallback((item: Omit<SupplementLineItem, 'id'>) => {
    const newItem: SupplementLineItem = { ...item, id: crypto.randomUUID() };
    setEstimate(prev => ({ ...prev, lineItems: [...prev.lineItems, newItem] }));
    toast.success(`Added ${item.itemName}`);
  }, []);

  const handleAddBlankItem = useCallback(() => {
    const newItem: SupplementLineItem = {
      id: crypto.randomUUID(),
      trade: 'Miscellaneous',
      itemName: '',
      quantity: 1,
      unit: 'EA',
      unitPrice: 0,
      totalPrice: 0,
      source: 'parsed_scope',
    };
    setEstimate(prev => ({ ...prev, lineItems: [...prev.lineItems, newItem] }));
  }, []);

  const handleUpdateItem = useCallback((id: string, updates: Partial<SupplementLineItem>) => {
    setEstimate(prev => ({
      ...prev,
      lineItems: prev.lineItems.map(i => i.id === id ? { ...i, ...updates } : i),
    }));
  }, []);

  const handleDeleteItem = useCallback((id: string) => {
    setEstimate(prev => ({ ...prev, lineItems: prev.lineItems.filter(i => i.id !== id) }));
  }, []);

  const handleCustomerChange = useCallback((updates: Partial<Pick<SupplementEstimate, 'customerName' | 'customerAddress' | 'customerPhone' | 'customerEmail'>>) => {
    setEstimate(prev => ({ ...prev, ...updates }));
  }, []);

  // Save
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    await saveEstimate(estimate);
    setIsSaving(false);

    // Prompt CRM client creation if no client linked (once per session)
    if (!estimate.clientId && !crmPromptShown.current) {
      crmPromptShown.current = true;
      setShowCrmPrompt(true);
    }
  }, [estimate, saveEstimate]);

  // Auto-save every 30s
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isSaving) saveEstimate(estimate);
    }, 30000);
    return () => clearInterval(interval);
  }, [estimate, isSaving, saveEstimate]);

  // Export
  const initiateExport = (action: 'preview' | 'save-settings') => {
    setPendingExportAction(action);
    setShowPhotoUpload(true);
  };

  const handlePhotoConfirm = (photoDataUrl: string | null, preOpenedWindow?: Window | null) => {
    setPropertyPhotoDataUrl(photoDataUrl);
    setShowPhotoUpload(false);
    if (pendingExportAction === 'preview') {
      generateSupplementPdf(photoDataUrl, preOpenedWindow);
    }
    setPendingExportAction(null);
  };

  const handlePhotoSkip = (preOpenedWindow?: Window | null) => {
    setPropertyPhotoDataUrl(null);
    setShowPhotoUpload(false);
    if (pendingExportAction === 'preview') {
      generateSupplementPdf(null, preOpenedWindow);
    }
    setPendingExportAction(null);
  };

  const generateSupplementPdf = (photoDataUrl: string | null, preOpenedWindow?: Window | null) => {
    supplementPdfExport(photoDataUrl, preOpenedWindow);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Input
              value={estimate.title}
              onChange={(e) => setEstimate(prev => ({ ...prev, title: e.target.value }))}
              className="text-lg font-semibold h-10 w-full sm:w-64"
              placeholder="Supplement Title"
            />
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {availableCompanies.length > 1 && (
              <Select value={selectedPdfCompanyId || ''} onValueChange={setSelectedPdfCompanyId}>
                <SelectTrigger className="w-[160px] sm:w-[200px]">
                  <Building2 className="w-4 h-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="PDF Theme" />
                </SelectTrigger>
                <SelectContent>
                  {availableCompanies.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Button variant="outline" onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 sm:mr-2" />}
              <span className="hidden sm:inline">Save</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button disabled={estimate.lineItems.length === 0}>
                  <Download className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Export</span>
                  <ChevronDown className="w-4 h-4 ml-1" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-card border shadow-lg z-50">
                <DropdownMenuItem onClick={() => initiateExport('preview')} className="cursor-pointer">
                  <Download className="w-4 h-4 mr-2" />Preview PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => initiateExport('save-settings')} className="cursor-pointer">
                  <Save className="w-4 h-4 mr-2" />Save PDF Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <PropertyPhotoUpload
        open={showPhotoUpload}
        onClose={() => { setShowPhotoUpload(false); setPendingExportAction(null); }}
        onConfirm={handlePhotoConfirm}
        onSkip={handlePhotoSkip}
        entityId={estimate.id}
        userId={user.id}
        preOpenWindow={pendingExportAction === 'preview'}
      />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="space-y-4">
            <CustomerInfoPanel
              customer={{
                customerName: estimate.customerName,
                customerAddress: estimate.customerAddress,
                customerPhone: estimate.customerPhone,
                customerEmail: estimate.customerEmail,
              }}
              onChange={handleCustomerChange}
            />

            <Card>
              <CardContent className="pt-4">
                <EstimateDatePicker date={estimateDate} onDateChange={setEstimateDate} label="Estimate Date" />
              </CardContent>
            </Card>

            {/* Insurance Info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Insurance Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Insurance Carrier</Label>
                  <Input value={estimate.insuranceCarrier || ''} onChange={(e) => setEstimate(prev => ({ ...prev, insuranceCarrier: e.target.value }))} placeholder="State Farm, Allstate, etc." className="h-9" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Claim #</Label>
                    <Input value={estimate.claimNumber || ''} onChange={(e) => setEstimate(prev => ({ ...prev, claimNumber: e.target.value }))} placeholder="CLM-12345" className="h-9" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Policy #</Label>
                    <Input value={estimate.policyNumber || ''} onChange={(e) => setEstimate(prev => ({ ...prev, policyNumber: e.target.value }))} placeholder="POL-12345" className="h-9" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Item Picker */}
            <SupplementLineItemPicker
              priceList={currentPriceList}
              priceListLoading={priceListLoading}
              onCreatePriceList={createDefaultPriceList}
              xactimateCatalog={xactimateCatalog}
              xactimateCatalogLoading={xactimateCatalogLoading}
              parsedScopeItems={parsedScopeItems}
              onAddItem={handleAddItem}
            />
          </div>

          {/* Center + Right - Line Items */}
          <div className="lg:col-span-2 space-y-4">
            <SupplementLineItemsTable
              lineItems={estimate.lineItems}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onAddBlankItem={handleAddBlankItem}
            />

            {/* Totals */}
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-sm text-muted-foreground">Items</div>
                  <div className="text-xl font-semibold">{totals.itemCount}</div>
                </div>
                <div className="bg-primary/10 rounded-lg p-2">
                  <div className="text-sm text-primary font-medium">Supplement Total</div>
                  <div className="text-2xl font-bold text-primary">${totals.total.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Original RCV</div>
                  <div className="text-xl font-semibold">${(estimate.structuredResult?.rcvTotal || 0).toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Notes (included in PDF)
              </label>
              <Textarea
                value={estimate.notes || ''}
                onChange={(e) => setEstimate(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Add notes, justifications, or scope descriptions..."
                rows={3}
                className="resize-none"
              />
            </div>
          </div>
        </div>
      </div>

      <CrmClientPrompt
        open={showCrmPrompt}
        onOpenChange={setShowCrmPrompt}
        userId={user.id}
        companyId={userCompanyId}
        prefillData={{
          customerName: estimate.customerName,
          customerAddress: estimate.customerAddress,
          customerPhone: estimate.customerPhone,
          customerEmail: estimate.customerEmail,
          insuranceCarrier: estimate.insuranceCarrier,
          claimNumber: estimate.claimNumber,
        }}
        onClientCreated={async (clientId) => {
          setEstimate(prev => ({ ...prev, clientId }));
          await supabase
            .from('supplement_estimates')
            .update({ client_id: clientId })
            .eq('id', estimate.id);
        }}
        onSkip={() => setShowCrmPrompt(false)}
        moduleName="Axiom"
      />
    </div>
  );
};
