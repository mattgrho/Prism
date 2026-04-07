import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface LaborAdjustmentRecord {
  id: string;
  company_id: string;
  adjustment_type: 'pitch' | 'stories' | 'base_install' | 'misc_labor';
  threshold: string;
  adder_per_unit: number;
  unit: string;
}

export interface LaborCalculationResult {
  pitchStoryAdder: number;
  baseInstallTotal: number;
  miscLaborTotal: number;
  miscLaborBreakdown: { threshold: string; amount: number }[];
  totalLaborAdjustment: number;
  selectedMaterial: string | null;
}

export function useLaborAdjustments(companyId: string | null) {
  const [adjustments, setAdjustments] = useState<LaborAdjustmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!companyId) {
      setAdjustments([]);
      setIsLoading(false);
      return;
    }

    fetchAdjustments();
  }, [companyId]);

  const fetchAdjustments = async () => {
    if (!companyId) return;

    setIsLoading(true);
    const { data, error } = await supabase
      .from('labor_adjustments')
      .select('*')
      .eq('company_id', companyId);

    if (error) {
      console.error('Error fetching labor adjustments:', error);
    } else {
      setAdjustments((data || []) as LaborAdjustmentRecord[]);
    }
    setIsLoading(false);
  };

  // Get base install price for a material type
  const getBaseInstallPrice = (materialType: string): number => {
    const baseInstall = adjustments.find(
      a => a.adjustment_type === 'base_install' && a.threshold === materialType
    );
    return baseInstall?.adder_per_unit || 0;
  };

  // Get all misc labor add-ons
  const getMiscLaborAddOns = (): LaborAdjustmentRecord[] => {
    return adjustments.filter(a => a.adjustment_type === 'misc_labor');
  };

  // Calculate comprehensive labor adjustment
  const calculateLaborAdjustment = (
    roofSquares: number,
    predominantPitch: string | undefined,
    stories: number | undefined,
    materialType?: string,
    selectedMiscLabor?: string[]
  ): LaborCalculationResult => {
    const result: LaborCalculationResult = {
      pitchStoryAdder: 0,
      baseInstallTotal: 0,
      miscLaborTotal: 0,
      miscLaborBreakdown: [],
      totalLaborAdjustment: 0,
      selectedMaterial: materialType || null,
    };

    if (!roofSquares || roofSquares === 0) return result;

    let pitchAdder = 0;
    let storyAdder = 0;

    // Find pitch adjustment
    if (predominantPitch) {
      const pitchNum = parsePitch(predominantPitch);
      const pitchAdjustments = adjustments.filter(a => a.adjustment_type === 'pitch');
      
      for (const adj of pitchAdjustments) {
        const thresholdNum = parsePitch(adj.threshold);
        if (pitchNum >= thresholdNum) {
          pitchAdder = Math.max(pitchAdder, adj.adder_per_unit);
        }
      }
    }

    // Find story adjustment (cumulative with pitch)
    if (stories && stories >= 2) {
      const storyAdjustments = adjustments.filter(a => a.adjustment_type === 'stories');
      
      for (const adj of storyAdjustments) {
        const thresholdNum = parseInt(adj.threshold.replace('+', ''));
        if (stories >= thresholdNum) {
          storyAdder += adj.adder_per_unit;
        }
      }
    }

    result.pitchStoryAdder = (pitchAdder + storyAdder) * roofSquares;

    // Calculate base install if material type specified
    if (materialType) {
      const basePrice = getBaseInstallPrice(materialType);
      result.baseInstallTotal = basePrice * roofSquares;
    }

    // Calculate misc labor add-ons
    if (selectedMiscLabor && selectedMiscLabor.length > 0) {
      const miscAdjustments = getMiscLaborAddOns();
      for (const miscType of selectedMiscLabor) {
        const adj = miscAdjustments.find(a => a.threshold === miscType);
        if (adj) {
          const amount = adj.adder_per_unit * roofSquares;
          result.miscLaborBreakdown.push({ threshold: miscType, amount });
          result.miscLaborTotal += amount;
        }
      }
    }

    result.totalLaborAdjustment = result.pitchStoryAdder + result.baseInstallTotal + result.miscLaborTotal;

    return result;
  };

  // Simple calculation for backward compatibility (pitch + stories only)
  const calculateSimpleLaborAdjustment = (
    roofSquares: number,
    predominantPitch: string | undefined,
    stories: number | undefined
  ): number => {
    const result = calculateLaborAdjustment(roofSquares, predominantPitch, stories);
    return result.pitchStoryAdder;
  };

  return {
    adjustments,
    isLoading,
    calculateLaborAdjustment,
    calculateSimpleLaborAdjustment,
    getBaseInstallPrice,
    getMiscLaborAddOns,
    refetch: fetchAdjustments,
  };
}

// Helper to parse pitch like "7/12" to a number
function parsePitch(pitch: string): number {
  const match = pitch.match(/(\d+)\/12/);
  if (match) {
    return parseInt(match[1]);
  }
  // Handle "12/12+" case
  if (pitch.includes('+')) {
    return 13;
  }
  return parseInt(pitch) || 0;
}
