import { useState, useCallback, useEffect, useMemo } from 'react';
import { User } from '@supabase/supabase-js';
import { ArrowLeft, Save, Download, Loader2, FileText, Target, TrendingUp, TrendingDown, CheckCircle2, Settings2, Wrench, Building2, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

import { RetailProposal, RetailLineItem, EagleViewMeasurements } from '@/types/retail';
import { useRetailProposals } from '@/hooks/useRetailProposals';
import { usePriceList } from '@/hooks/usePriceList';
import { useLaborAdjustments, LaborCalculationResult } from '@/hooks/useLaborAdjustments';
import { useCompany, TradeTargetMargins } from '@/hooks/useCompany';
import { useRetailPdfExport } from './RetailPdfExport';
import { TRADE_CATEGORIES, initialTradeStatus, TradeCategory } from '@/lib/constants';

const MATERIAL_TYPES = ['Shingle', 'Metal', 'Tile'] as const;
const MISC_LABOR_OPTIONS = ['Re-deck', 'New Vent Install', 'Ridge Vent Install', 'Layer of Felt'] as const;

import { EagleViewUploader } from './EagleViewUploader';
import { MeasurementsPanel } from './MeasurementsPanel';
import { CustomerInfoPanel } from './CustomerInfoPanel';
import { RetailLineItemsTable } from './RetailLineItemsTable';
import { PriceListSelector } from './PriceListSelector';
import { RoofTemplatePicker } from './RoofTemplatePicker';
import { PropertyPhotoUpload } from '@/components/shared/PropertyPhotoUpload';
import { EstimateDatePicker } from '@/components/shared/EstimateDatePicker';
interface RetailProposalEditorProps {
  user: User;
  proposal: RetailProposal;
  onBack: () => void;
}

interface CompanyOption {
  id: string;
  name: string;
  logo_path: string | null;
}

export const RetailProposalEditor = ({ user, proposal: initialProposal, onBack }: RetailProposalEditorProps) => {
  const [proposal, setProposal] = useState<RetailProposal>(initialProposal);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);
  const [targetMarginPercent, setTargetMarginPercent] = useState(30);
  const [tradeTargetMargins, setTradeTargetMargins] = useState<TradeTargetMargins>({});
  const [selectedMaterialType, setSelectedMaterialType] = useState<string>('Shingle');
  const [selectedMiscLabor, setSelectedMiscLabor] = useState<string[]>([]);
  const [availableCompanies, setAvailableCompanies] = useState<CompanyOption[]>([]);
  const [selectedPdfCompanyId, setSelectedPdfCompanyId] = useState<string | null>(null);
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [propertyPhotoDataUrl, setPropertyPhotoDataUrl] = useState<string | null>(null);
  const [pendingExportAction, setPendingExportAction] = useState<'preview' | 'save-settings' | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [estimateDate, setEstimateDate] = useState<Date>(new Date());

  const { saveProposal } = useRetailProposals(user.id);
  const { currentPriceList, isLoading: priceListLoading, createDefaultPriceList } = usePriceList(userCompanyId);
  const { calculateLaborAdjustment, getBaseInstallPrice, getMiscLaborAddOns } = useLaborAdjustments(userCompanyId);
  const { company, logoUrl, updateTargetMargin, updateTradeTargetMargins } = useCompany(userCompanyId);
  
  // Fetch the selected PDF export company
  const { company: pdfCompany, logoUrl: pdfLogoUrl } = useCompany(selectedPdfCompanyId || userCompanyId);

  // Load company's target margins when company data is available
  useEffect(() => {
    if (company?.default_target_margin_percent !== undefined && company.default_target_margin_percent !== null) {
      setTargetMarginPercent(company.default_target_margin_percent);
    }
    if (company?.trade_target_margins) {
      setTradeTargetMargins(company.trade_target_margins);
    }
  }, [company?.default_target_margin_percent, company?.trade_target_margins]);

  // Save target margins to company when changed (debounced)
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (company && targetMarginPercent !== company.default_target_margin_percent) {
        updateTargetMargin(targetMarginPercent);
      }
    }, 1000);
    return () => clearTimeout(timeout);
  }, [targetMarginPercent, company, updateTargetMargin]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (company && JSON.stringify(tradeTargetMargins) !== JSON.stringify(company.trade_target_margins || {})) {
        updateTradeTargetMargins(tradeTargetMargins);
      }
    }, 1000);
    return () => clearTimeout(timeout);
  }, [tradeTargetMargins, company, updateTradeTargetMargins]);

  // Get target margin for a specific trade (falls back to global)
  const getTradeTargetMargin = useCallback((trade: string): number => {
    return tradeTargetMargins[trade] ?? targetMarginPercent;
  }, [tradeTargetMargins, targetMarginPercent]);

  const setTradeTargetMargin = useCallback((trade: string, value: number) => {
    setTradeTargetMargins(prev => ({ ...prev, [trade]: value }));
  }, []);

  // Fetch user's companies (for both operations and PDF export selection)
  useEffect(() => {
    const fetchUserCompanies = async () => {
      const { data: userCompanyData } = await supabase
        .from('user_companies')
        .select('company_id')
        .eq('user_id', user.id);

      if (userCompanyData && userCompanyData.length > 0) {
        const companyIds = userCompanyData.map(uc => uc.company_id);
        const { data: companiesData } = await supabase
          .from('companies')
          .select('id, name, logo_path')
          .in('id', companyIds);

        if (companiesData && companiesData.length > 0) {
          setAvailableCompanies(companiesData);
          setUserCompanyId(companiesData[0].id);
          setSelectedPdfCompanyId(companiesData[0].id);
          setProposal(prev => ({ ...prev, companyId: companiesData[0].id }));
        }
      }
    };
    fetchUserCompanies();
  }, [user.id]);

  // Calculate totals including cost and profit margin
  const totals = useMemo(() => {
    const includedItems = proposal.lineItems.filter(item => !item.excluded);
    const totalMaterialsCost = includedItems.filter(i => !i.isLabor).reduce((sum, i) => sum + (i.totalCost || 0), 0);
    const totalMaterialsPrice = includedItems.filter(i => !i.isLabor).reduce((sum, i) => sum + i.totalPrice, 0);
    const totalLaborCost = includedItems.filter(i => i.isLabor).reduce((sum, i) => sum + (i.totalCost || 0), 0);
    const totalLaborPrice = includedItems.filter(i => i.isLabor).reduce((sum, i) => sum + i.totalPrice, 0);
    
    const totalCost = totalMaterialsCost + totalLaborCost;
    const totalPrice = totalMaterialsPrice + totalLaborPrice;
    const profitMargin = totalPrice - totalCost;
    const profitMarginPercent = totalPrice > 0 ? (profitMargin / totalPrice) * 100 : 0;

    return { 
      totalMaterials: totalMaterialsPrice, 
      totalLabor: totalLaborPrice, 
      grandTotal: totalPrice,
      totalCost,
      profitMargin,
      profitMarginPercent
    };
  }, [proposal.lineItems]);

  // Calculate per-trade profit breakdown
  const perTradeProfits = useMemo(() => {
    const includedItems = proposal.lineItems.filter(item => !item.excluded);
    const trades = [...new Set(includedItems.map(i => i.trade))];
    
    return trades.map(trade => {
      const tradeItems = includedItems.filter(i => i.trade === trade);
      const cost = tradeItems.reduce((sum, i) => sum + (i.totalCost || 0), 0);
      const price = tradeItems.reduce((sum, i) => sum + i.totalPrice, 0);
      const profit = price - cost;
      const marginPercent = price > 0 ? (profit / price) * 100 : 0;
      
      return { trade, cost, price, profit, marginPercent };
    }).filter(t => t.price > 0);
  }, [proposal.lineItems]);

  // Toggle misc labor option
  const toggleMiscLabor = useCallback((option: string) => {
    setSelectedMiscLabor(prev => 
      prev.includes(option) 
        ? prev.filter(o => o !== option)
        : [...prev, option]
    );
  }, []);

  // Calculate comprehensive labor adjustment
  const laborCalc: LaborCalculationResult = useMemo(() => {
    return calculateLaborAdjustment(
      proposal.roofSquares || 0,
      proposal.predominantPitch,
      proposal.stories,
      selectedMaterialType,
      selectedMiscLabor
    );
  }, [proposal.roofSquares, proposal.predominantPitch, proposal.stories, selectedMaterialType, selectedMiscLabor, calculateLaborAdjustment]);

  // Total labor adjustment for display
  const laborAdjustment = laborCalc.totalLaborAdjustment;

  // PDF Export hook - uses selected PDF company for theming
  const { generatePdf } = useRetailPdfExport({
    proposal,
    company: pdfCompany,
    logoUrl: pdfLogoUrl,
    laborAdjustment,
    totals,
    propertyPhotoDataUrl,
    estimateDate,
  });

  const initiateExport = (action: 'preview' | 'save-settings') => {
    setPendingExportAction(action);
    setShowPhotoUpload(true);
  };

  const doSaveRetailPDFSettings = async (photoUrl: string | null) => {
    setIsSavingSettings(true);
    try {
      const photoPath = photoUrl ? `${user.id}/${proposal.id}.jpg` : null;
      await supabase
        .from('retail_proposals')
        .update({ property_photo_path: photoPath })
        .eq('id', proposal.id);
      toast.success('PDF settings saved! Your photo choice will be remembered.');
    } catch (error: any) {
      console.error('Error saving PDF settings:', error);
      toast.error('Failed to save settings: ' + error.message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handlePhotoConfirm = (photoDataUrl: string | null, preOpenedWindow?: Window | null) => {
    setPropertyPhotoDataUrl(photoDataUrl);
    setShowPhotoUpload(false);
    if (pendingExportAction === 'preview') {
      generatePdf(photoDataUrl, preOpenedWindow);
    } else if (pendingExportAction === 'save-settings') {
      doSaveRetailPDFSettings(photoDataUrl);
    }
    setPendingExportAction(null);
  };

  const handlePhotoSkip = (preOpenedWindow?: Window | null) => {
    setPropertyPhotoDataUrl(null);
    setShowPhotoUpload(false);
    if (pendingExportAction === 'preview') {
      generatePdf(null, preOpenedWindow);
    } else if (pendingExportAction === 'save-settings') {
      doSaveRetailPDFSettings(null);
    }
    setPendingExportAction(null);
  };

  // Handle EagleView measurements extracted
  const handleMeasurementsExtracted = useCallback((measurements: EagleViewMeasurements, rawText: string) => {
    setProposal(prev => ({
      ...prev,
      roofSquares: measurements.roofSquares,
      wasteFactor: measurements.wasteFactor,
      eavesLF: measurements.eavesLF,
      rakesLF: measurements.rakesLF,
      ridgesLF: measurements.ridgesLF,
      hipsLF: measurements.hipsLF,
      predominantPitch: measurements.predominantPitch,
      stories: measurements.stories,
      rawEagleviewText: rawText,
    }));
  }, []);

  // Handle measurements change
  const handleMeasurementsChange = useCallback((updates: Partial<EagleViewMeasurements>) => {
    setProposal(prev => ({ ...prev, ...updates }));
  }, []);

  // Handle customer info change
  const handleCustomerChange = useCallback((updates: Partial<Pick<RetailProposal, 'customerName' | 'customerAddress' | 'customerPhone' | 'customerEmail'>>) => {
    setProposal(prev => ({ ...prev, ...updates }));
  }, []);

  // Add item from price list
  const handleAddItem = useCallback((item: Omit<RetailLineItem, 'id'>) => {
    const newItem: RetailLineItem = {
      ...item,
      id: crypto.randomUUID(),
    };
    setProposal(prev => ({
      ...prev,
      lineItems: [...prev.lineItems, newItem],
    }));
    toast.success(`Added ${item.itemName}`);
  }, []);

  // Add blank custom item
  const handleAddBlankItem = useCallback(() => {
    const newItem: RetailLineItem = {
      id: crypto.randomUUID(),
      trade: 'Miscellaneous',
      itemName: '',
      quantity: 1,
      unit: 'each',
      unitCost: 0,
      unitPrice: 0,
      totalCost: 0,
      totalPrice: 0,
      isLabor: false,
    };
    setProposal(prev => ({
      ...prev,
      lineItems: [...prev.lineItems, newItem],
    }));
  }, []);

  // Apply template items (replaces existing)
  const handleApplyTemplate = useCallback((items: RetailLineItem[]) => {
    setProposal(prev => ({
      ...prev,
      lineItems: items,
    }));
  }, []);

  // Update line item
  const handleUpdateItem = useCallback((id: string, updates: Partial<RetailLineItem>) => {
    setProposal(prev => ({
      ...prev,
      lineItems: prev.lineItems.map(item =>
        item.id === id ? { ...item, ...updates } : item
      ),
    }));
  }, []);

  // Delete line item
  const handleDeleteItem = useCallback((id: string) => {
    setProposal(prev => ({
      ...prev,
      lineItems: prev.lineItems.filter(item => item.id !== id),
    }));
  }, []);

  // Save proposal
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    await saveProposal(proposal);
    setIsSaving(false);
  }, [proposal, saveProposal]);

  // Auto-save
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isProcessing && !isSaving) {
        saveProposal(proposal);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [proposal, isProcessing, isSaving, saveProposal]);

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
              value={proposal.title}
              onChange={(e) => setProposal(prev => ({ ...prev, title: e.target.value }))}
              className="text-lg font-semibold h-10 w-full sm:w-64"
              placeholder="Proposal Title"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Company selector for PDF theming */}
            {availableCompanies.length > 1 && (
              <Select value={selectedPdfCompanyId || ''} onValueChange={(val) => { setSelectedPdfCompanyId(val); setUserCompanyId(val); setProposal(prev => ({ ...prev, companyId: val })); }}>
                <SelectTrigger className="w-[160px] sm:w-[200px]">
                  <Building2 className="w-4 h-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="PDF Theme" />
                </SelectTrigger>
                <SelectContent>
                  {availableCompanies.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button variant="outline" onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 sm:mr-2" />}
              <span className="hidden sm:inline">Save</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button disabled={proposal.lineItems.length === 0 || isSavingSettings}>
                  {isSavingSettings ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="hidden sm:inline">Saving...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Export</span>
                      <ChevronDown className="w-4 h-4 ml-1" />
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
        </div>
      </div>

      <PropertyPhotoUpload
        open={showPhotoUpload}
        onClose={() => { setShowPhotoUpload(false); setPendingExportAction(null); }}
        onConfirm={handlePhotoConfirm}
        onSkip={handlePhotoSkip}
        entityId={proposal.id}
        userId={user.id}
        preOpenWindow={pendingExportAction === 'preview'}
      />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Measurements & Customer */}
          <div className="space-y-4">
            <EagleViewUploader
              onMeasurementsExtracted={handleMeasurementsExtracted}
              isProcessing={isProcessing}
              setIsProcessing={setIsProcessing}
            />

            <MeasurementsPanel
              measurements={{
                roofSquares: proposal.roofSquares,
                wasteFactor: proposal.wasteFactor,
                eavesLF: proposal.eavesLF,
                rakesLF: proposal.rakesLF,
                ridgesLF: proposal.ridgesLF,
                hipsLF: proposal.hipsLF,
                predominantPitch: proposal.predominantPitch,
                stories: proposal.stories,
              }}
              onChange={handleMeasurementsChange}
            />

            <RoofTemplatePicker
              measurements={{
                roofSquares: proposal.roofSquares,
                wasteFactor: proposal.wasteFactor,
                eavesLF: proposal.eavesLF,
                rakesLF: proposal.rakesLF,
                ridgesLF: proposal.ridgesLF,
                hipsLF: proposal.hipsLF,
                predominantPitch: proposal.predominantPitch,
                stories: proposal.stories,
              }}
              priceList={currentPriceList}
              onApplyTemplate={handleApplyTemplate}
              hasExistingItems={proposal.lineItems.length > 0}
              companyId={proposal.companyId || null}
            />

            <CustomerInfoPanel
              customer={{
                customerName: proposal.customerName,
                customerAddress: proposal.customerAddress,
                customerPhone: proposal.customerPhone,
                customerEmail: proposal.customerEmail,
              }}
              onChange={handleCustomerChange}
            />

            <Card>
              <CardContent className="pt-4">
                <EstimateDatePicker date={estimateDate} onDateChange={setEstimateDate} label="Proposal Date" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Wrench className="h-4 w-4" />
                  Labor Options
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Material Type Selection */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Material Type</Label>
                  <Select value={selectedMaterialType} onValueChange={setSelectedMaterialType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select material type" />
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_TYPES.map(type => {
                        const basePrice = getBaseInstallPrice(type);
                        return (
                          <SelectItem key={type} value={type}>
                            {type} {basePrice > 0 && `($${basePrice}/sq)`}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {laborCalc.baseInstallTotal > 0 && (
                    <div className="text-xs text-muted-foreground">
                      Base Install: ${laborCalc.baseInstallTotal.toFixed(2)}
                    </div>
                  )}
                </div>

                {/* Misc Labor Add-Ons */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Additional Labor</Label>
                  <div className="space-y-2">
                    {MISC_LABOR_OPTIONS.map(option => {
                      const miscAddOns = getMiscLaborAddOns();
                      const addon = miscAddOns.find(a => a.threshold === option);
                      const isSelected = selectedMiscLabor.includes(option);
                      return (
                        <div key={option} className="flex items-center space-x-2">
                          <Checkbox
                            id={`misc-${option}`}
                            checked={isSelected}
                            onCheckedChange={() => toggleMiscLabor(option)}
                          />
                          <label
                            htmlFor={`misc-${option}`}
                            className="text-sm cursor-pointer flex-1"
                          >
                            {option}
                            {addon && <span className="text-muted-foreground ml-1">(${addon.adder_per_unit}/sq)</span>}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                  {laborCalc.miscLaborTotal > 0 && (
                    <div className="text-xs text-muted-foreground mt-2">
                      Misc Labor: ${laborCalc.miscLaborTotal.toFixed(2)}
                    </div>
                  )}
                </div>

                {/* Labor Summary */}
                {laborAdjustment > 0 && (
                  <div className="border-t pt-3 space-y-1">
                    <div className="text-xs text-muted-foreground">
                      {laborCalc.pitchStoryAdder > 0 && (
                        <div>Pitch/Story Adder: ${laborCalc.pitchStoryAdder.toFixed(2)}</div>
                      )}
                      {laborCalc.baseInstallTotal > 0 && (
                        <div>Base Install ({selectedMaterialType}): ${laborCalc.baseInstallTotal.toFixed(2)}</div>
                      )}
                      {laborCalc.miscLaborBreakdown.map(item => (
                        <div key={item.threshold}>{item.threshold}: ${item.amount.toFixed(2)}</div>
                      ))}
                    </div>
                    <div className="text-sm font-semibold text-primary">
                      Total Labor Adjustment: ${laborAdjustment.toFixed(2)}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Center Column - Line Items */}
          <div className="lg:col-span-2 space-y-4">
            <Tabs defaultValue="items" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="items">Line Items</TabsTrigger>
                <TabsTrigger value="pricelist">Add from Price List</TabsTrigger>
              </TabsList>
              <TabsContent value="items" className="mt-4">
                <RetailLineItemsTable
                  lineItems={proposal.lineItems}
                  onUpdateItem={handleUpdateItem}
                  onDeleteItem={handleDeleteItem}
                  onAddBlankItem={handleAddBlankItem}
                />
              </TabsContent>
              <TabsContent value="pricelist" className="mt-4">
                <PriceListSelector
                  priceList={currentPriceList}
                  onAddItem={handleAddItem}
                  isLoading={priceListLoading}
                  onCreatePriceList={createDefaultPriceList}
                />
              </TabsContent>
            </Tabs>

            {/* Totals Summary */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-4">
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-sm text-muted-foreground">Materials</div>
                  <div className="text-xl font-semibold">${totals.totalMaterials.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Labor</div>
                  <div className="text-xl font-semibold">${totals.totalLabor.toFixed(2)}</div>
                </div>
                {laborAdjustment > 0 && (
                  <div>
                    <div className="text-sm text-muted-foreground">Labor Adjustment</div>
                    <div className="text-lg font-semibold text-amber-600">+${laborAdjustment.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground">Pitch/Story adder</div>
                  </div>
                )}
                <div className="bg-primary/10 rounded-lg p-2">
                  <div className="text-sm text-primary font-medium">Grand Total</div>
                  <div className="text-2xl font-bold text-primary">
                    ${(totals.grandTotal + laborAdjustment).toFixed(2)}
                  </div>
                </div>
              </div>
              
              {/* Profit Margin Section with Target */}
              <div className="border-t pt-4 space-y-3">
                {/* Target Margin Input */}
                <div className="flex items-center justify-center gap-3">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Target Margin:</span>
                  <Input
                    type="number"
                    value={targetMarginPercent}
                    onChange={(e) => setTargetMarginPercent(Number(e.target.value))}
                    className="w-20 h-8 text-center"
                    min={0}
                    max={100}
                  />
                  <span className="text-sm text-muted-foreground">%</span>
                  <span className="text-xs text-muted-foreground">(auto-saves)</span>
                </div>

                {/* Margin Stats */}
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <div className="text-sm text-muted-foreground">Total Cost</div>
                    <div className="text-lg font-semibold text-destructive">${totals.totalCost.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Total Price</div>
                    <div className="text-lg font-semibold">${(totals.grandTotal + laborAdjustment).toFixed(2)}</div>
                  </div>
                  <div className="bg-emerald-500/10 rounded-lg p-2">
                    <div className="text-sm font-medium text-emerald-600">Profit</div>
                    <div className="text-xl font-bold text-emerald-600">
                      ${(totals.profitMargin + laborAdjustment).toFixed(2)}
                    </div>
                  </div>
                  {(() => {
                    const actualMargin = (totals.grandTotal + laborAdjustment) > 0 
                      ? (((totals.profitMargin + laborAdjustment) / (totals.grandTotal + laborAdjustment)) * 100)
                      : 0;
                    const meetsTarget = actualMargin >= targetMarginPercent;
                    const marginDiff = actualMargin - targetMarginPercent;

                    return (
                      <div className={`rounded-lg p-2 ${meetsTarget ? 'bg-emerald-500/20' : 'bg-amber-500/20'}`}>
                        <div className={`text-sm font-medium flex items-center justify-center gap-1 ${meetsTarget ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {meetsTarget ? <CheckCircle2 className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                          Margin %
                        </div>
                        <div className={`text-xl font-bold ${meetsTarget ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {actualMargin.toFixed(1)}%
                        </div>
                        <div className={`text-xs flex items-center justify-center gap-1 ${meetsTarget ? 'text-emerald-600/80' : 'text-amber-600/80'}`}>
                          {meetsTarget ? (
                            <>
                              <TrendingUp className="h-3 w-3" />
                              +{marginDiff.toFixed(1)}% above target
                            </>
                          ) : (
                            <>
                              <TrendingDown className="h-3 w-3" />
                              {marginDiff.toFixed(1)}% below target
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Per-Trade Profit Breakdown with Progress Bars */}
                {perTradeProfits.length > 0 && (
                  <div className="border-t pt-3">
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <span className="text-sm font-medium text-muted-foreground">Profit by Trade</span>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6">
                            <Settings2 className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-72" align="center">
                          <div className="space-y-3">
                            <div className="text-sm font-medium">Per-Trade Target Margins</div>
                            <p className="text-xs text-muted-foreground">Set custom target margins for each trade. Leave empty to use global default ({targetMarginPercent}%).</p>
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                              {TRADE_CATEGORIES.map(trade => (
                                <div key={trade} className="flex items-center justify-between gap-2">
                                  <span className="text-xs truncate flex-1">{trade}</span>
                                  <div className="flex items-center gap-1">
                                    <Input
                                      type="number"
                                      value={tradeTargetMargins[trade] ?? ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') {
                                          setTradeTargetMargins(prev => {
                                            const next = { ...prev };
                                            delete next[trade];
                                            return next;
                                          });
                                        } else {
                                          setTradeTargetMargin(trade, Number(val));
                                        }
                                      }}
                                      placeholder={String(targetMarginPercent)}
                                      className="w-16 h-7 text-xs text-center"
                                      min={0}
                                      max={100}
                                    />
                                    <span className="text-xs text-muted-foreground">%</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {perTradeProfits.map(({ trade, cost, price, profit, marginPercent }) => {
                        const tradeTarget = getTradeTargetMargin(trade);
                        const meetsTarget = marginPercent >= tradeTarget;
                        const progressValue = Math.min((marginPercent / tradeTarget) * 100, 100);
                        
                        return (
                          <div 
                            key={trade} 
                            className={`rounded-lg p-3 ${meetsTarget ? 'bg-emerald-500/10' : 'bg-amber-500/10'}`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium truncate" title={trade}>{trade}</span>
                              <span className={`text-xs ${tradeTargetMargins[trade] !== undefined ? 'text-primary' : 'text-muted-foreground'}`}>
                                Target: {tradeTarget}%
                              </span>
                            </div>
                            
                            {/* Progress Bar */}
                            <div className="mb-2">
                              <Progress 
                                value={progressValue} 
                                className={`h-2 ${meetsTarget ? '[&>div]:bg-emerald-500' : '[&>div]:bg-amber-500'}`}
                              />
                            </div>
                            
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">
                                ${cost.toFixed(0)} → ${price.toFixed(0)}
                              </span>
                              <span className={`font-semibold flex items-center gap-1 ${meetsTarget ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {meetsTarget ? <CheckCircle2 className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                ${profit.toFixed(0)} ({marginPercent.toFixed(0)}%)
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Notes Section */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Notes (included in PDF)
              </label>
              <Textarea
                value={proposal.notes || ''}
                onChange={(e) => setProposal(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Add any notes, terms, or conditions for the proposal..."
                rows={3}
                className="resize-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};