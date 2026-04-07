import { useState, useMemo } from 'react';
import { LayoutTemplate, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

import { ROOF_TEMPLATES, RoofTemplate, applyRoofTemplate, applyCustomRoofTemplate } from '@/lib/roofTemplates';
import { useRoofTemplates, CustomRoofTemplate } from '@/hooks/useRoofTemplates';
import { EagleViewMeasurements, RetailLineItem, PriceList } from '@/types/retail';

interface RoofTemplatePickerProps {
  measurements: Partial<EagleViewMeasurements>;
  priceList: PriceList | null;
  onApplyTemplate: (items: RetailLineItem[]) => void;
  hasExistingItems: boolean;
  companyId: string | null;
}

export const RoofTemplatePicker = ({
  measurements,
  priceList,
  onApplyTemplate,
  hasExistingItems,
  companyId,
}: RoofTemplatePickerProps) => {
  const { templates: customTemplates } = useRoofTemplates(companyId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(ROOF_TEMPLATES[0]?.id || '');
  const [replaceMode, setReplaceMode] = useState<'replace' | 'append'>('replace');

  // Merge built-in and custom templates into a unified list for the picker
  const allTemplates = useMemo(() => {
    const builtIn = ROOF_TEMPLATES.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      itemNames: t.items.map((i) => i.itemName),
      itemCount: t.items.length,
      isCustom: false as const,
    }));
    const custom = customTemplates.map((t) => ({
      id: `custom-${t.id}`,
      name: t.name,
      description: t.description,
      itemNames: t.items.map((i) => i.itemName),
      itemCount: t.items.length,
      isCustom: true as const,
    }));
    return [...builtIn, ...custom];
  }, [customTemplates]);

  const hasMeasurements =
    (measurements.roofSquares ?? 0) > 0 &&
    ((measurements.eavesLF ?? 0) > 0 || (measurements.rakesLF ?? 0) > 0);

  const handleApply = () => {
    const selected = allTemplates.find((t) => t.id === selectedTemplateId);
    if (!selected || !hasMeasurements) return;

    const fullMeasurements: EagleViewMeasurements = {
      roofSquares: measurements.roofSquares || 0,
      wasteFactor: measurements.wasteFactor || 10,
      eavesLF: measurements.eavesLF || 0,
      rakesLF: measurements.rakesLF || 0,
      ridgesLF: measurements.ridgesLF || 0,
      hipsLF: measurements.hipsLF || 0,
      predominantPitch: measurements.predominantPitch || '',
      stories: measurements.stories || 1,
    };

    const priceItems = priceList?.items || [];
    let items: RetailLineItem[];

    if (selected.isCustom) {
      const realId = selected.id.replace('custom-', '');
      const customTpl = customTemplates.find((t) => t.id === realId);
      if (!customTpl) return;
      items = applyCustomRoofTemplate(customTpl, fullMeasurements, priceItems);
    } else {
      const builtInTpl = ROOF_TEMPLATES.find((t) => t.id === selected.id);
      if (!builtInTpl) return;
      items = applyRoofTemplate(builtInTpl, fullMeasurements, priceItems);
    }

    onApplyTemplate(items);
    setDialogOpen(false);
    toast.success(`Applied "${selected.name}" — ${items.length} items added`);
  };

  if (!hasMeasurements) return null;

  return (
    <>
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4 text-primary" />
            Roof Templates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">
            Auto-fill line items using your measurements and price list.
          </p>
          <Button
            variant="default"
            size="sm"
            className="w-full"
            onClick={() => setDialogOpen(true)}
          >
            <LayoutTemplate className="h-4 w-4 mr-2" />
            Apply Roof Template
            <ChevronRight className="h-4 w-4 ml-auto" />
          </Button>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LayoutTemplate className="h-5 w-5 text-primary" />
              Choose a Roof Template
            </DialogTitle>
            <DialogDescription>
              Select a template to auto-populate line items with quantities calculated from your EagleView measurements.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[400px] pr-4">
            <RadioGroup
              value={selectedTemplateId}
              onValueChange={setSelectedTemplateId}
              className="space-y-3"
            >
              {allTemplates.map((template) => {
                const uniqueNames = [...new Set(template.itemNames)];
                return (
                  <label
                    key={template.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedTemplateId === template.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <RadioGroupItem value={template.id} className="mt-1" />
                    <div className="flex-1 space-y-1">
                      <div className="font-medium text-sm flex items-center gap-1.5">
                        {template.name}
                        {template.isCustom && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0">Custom</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{template.description}</p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {uniqueNames.slice(0, 6).map((name) => (
                          <Badge key={name} variant="secondary" className="text-[10px] px-1.5 py-0">
                            {name}
                          </Badge>
                        ))}
                        {uniqueNames.length > 6 && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            +{uniqueNames.length - 6} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </RadioGroup>

            {/* Measurement preview */}
            {selectedTemplateId && (
              <div className="mt-4 rounded-lg bg-muted/50 p-3 space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">Quantities will be calculated from:</div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <div>Roof Squares: <span className="font-semibold">{measurements.roofSquares || 0}</span></div>
                  <div>Waste: <span className="font-semibold">{measurements.wasteFactor || 10}%</span></div>
                  <div>Eaves: <span className="font-semibold">{measurements.eavesLF || 0} LF</span></div>
                  <div>Rakes: <span className="font-semibold">{measurements.rakesLF || 0} LF</span></div>
                  <div>Ridges: <span className="font-semibold">{measurements.ridgesLF || 0} LF</span></div>
                  <div>Hips: <span className="font-semibold">{measurements.hipsLF || 0} LF</span></div>
                </div>
              </div>
            )}
          </ScrollArea>

          {hasExistingItems && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div className="text-xs">
                <span className="font-medium">You already have line items.</span> Applying a template will replace all existing items.
              </div>
            </div>
          )}

          {!priceList && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div className="text-xs">
                No price list found. Items will be added with $0 prices — you can update them manually.
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleApply} disabled={!selectedTemplateId}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Apply Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
