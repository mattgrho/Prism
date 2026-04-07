import { useState } from 'react';
import { INSURANCE_CARRIERS, InsuranceCarrier, getCarriersByCategory } from '@/lib/insuranceCarriers';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2 } from 'lucide-react';

interface KronosCarrierSelectorProps {
  selectedCarrierId: string;
  onCarrierChange: (carrierId: string) => void;
  disabled?: boolean;
}

export const KronosCarrierSelector = ({ selectedCarrierId, onCarrierChange, disabled }: KronosCarrierSelectorProps) => {
  const nationalCarriers = getCarriersByCategory('national');
  const regionalCarriers = getCarriersByCategory('regional');
  const specialtyCarriers = getCarriersByCategory('specialty');
  
  const selectedCarrier = INSURANCE_CARRIERS.find(c => c.id === selectedCarrierId);

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-foreground flex items-center gap-2">
        <Building2 className="w-4 h-4 text-primary" />
        Insurance Carrier
      </label>
      <Select value={selectedCarrierId} onValueChange={onCarrierChange} disabled={disabled}>
        <SelectTrigger className="w-full bg-background border-border text-foreground">
          <SelectValue placeholder="Select insurance carrier..." />
        </SelectTrigger>
        <SelectContent className="bg-popover border-border max-h-[300px]">
          <SelectGroup>
            <SelectLabel className="text-primary font-semibold">National Carriers</SelectLabel>
            {nationalCarriers.map((carrier) => (
              <SelectItem key={carrier.id} value={carrier.id} className="text-foreground hover:bg-primary/10">
                {carrier.name}
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel className="text-primary font-semibold">Regional Carriers</SelectLabel>
            {regionalCarriers.map((carrier) => (
              <SelectItem key={carrier.id} value={carrier.id} className="text-foreground hover:bg-primary/10">
                {carrier.name}
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel className="text-primary font-semibold">Specialty / Other</SelectLabel>
            {specialtyCarriers.map((carrier) => (
              <SelectItem key={carrier.id} value={carrier.id} className="text-foreground hover:bg-primary/10">
                {carrier.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
};
