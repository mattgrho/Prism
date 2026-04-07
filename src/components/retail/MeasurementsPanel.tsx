import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Ruler, Home, TrendingUp } from 'lucide-react';
import { EagleViewMeasurements } from '@/types/retail';

interface MeasurementsPanelProps {
  measurements: Partial<EagleViewMeasurements>;
  onChange: (updates: Partial<EagleViewMeasurements>) => void;
}

export const MeasurementsPanel = ({ measurements, onChange }: MeasurementsPanelProps) => {
  const handleChange = (field: keyof EagleViewMeasurements, value: string) => {
    const numValue = field === 'predominantPitch' ? value : parseFloat(value) || 0;
    onChange({ [field]: numValue });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Ruler className="h-4 w-4" />
          Roof Measurements
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Roof Area */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Roof Squares (Tear-off)</Label>
            <Input
              type="number"
              step="0.1"
              value={measurements.roofSquares || ''}
              onChange={(e) => handleChange('roofSquares', e.target.value)}
              placeholder="0.0"
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Waste Factor %</Label>
            <Input
              type="number"
              step="1"
              value={measurements.wasteFactor || ''}
              onChange={(e) => handleChange('wasteFactor', e.target.value)}
              placeholder="10"
              className="h-9"
            />
          </div>
        </div>

        {/* Calculate shingle squares with waste */}
        {(measurements.roofSquares ?? 0) > 0 && (measurements.wasteFactor ?? 0) > 0 && (
          <div className="bg-primary/5 rounded-lg p-3 text-sm">
            <span className="text-muted-foreground">Shingles with waste: </span>
            <span className="font-semibold text-primary">
              {((measurements.roofSquares || 0) * (1 + (measurements.wasteFactor || 10) / 100)).toFixed(1)} sq
            </span>
          </div>
        )}

        {/* Linear Feet */}
        <div className="space-y-2">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Linear Feet Measurements
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Eaves LF</Label>
              <Input
                type="number"
                step="1"
                value={measurements.eavesLF || ''}
                onChange={(e) => handleChange('eavesLF', e.target.value)}
                placeholder="0"
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Rakes LF</Label>
              <Input
                type="number"
                step="1"
                value={measurements.rakesLF || ''}
                onChange={(e) => handleChange('rakesLF', e.target.value)}
                placeholder="0"
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Ridges LF</Label>
              <Input
                type="number"
                step="1"
                value={measurements.ridgesLF || ''}
                onChange={(e) => handleChange('ridgesLF', e.target.value)}
                placeholder="0"
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Hips LF</Label>
              <Input
                type="number"
                step="1"
                value={measurements.hipsLF || ''}
                onChange={(e) => handleChange('hipsLF', e.target.value)}
                placeholder="0"
                className="h-9"
              />
            </div>
          </div>
        </div>

        {/* Derived calculations */}
        {((measurements.eavesLF ?? 0) > 0 || (measurements.rakesLF ?? 0) > 0) && (
          <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Drip Edge (Eaves + Rakes):</span>
              <span className="font-medium">{((measurements.eavesLF || 0) + (measurements.rakesLF || 0)).toFixed(0)} LF</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Starter Strip (Eaves):</span>
              <span className="font-medium">{(measurements.eavesLF || 0).toFixed(0)} LF</span>
            </div>
            {((measurements.ridgesLF ?? 0) > 0 || (measurements.hipsLF ?? 0) > 0) && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ridge/Hip Cap:</span>
                <span className="font-medium">{((measurements.ridgesLF || 0) + (measurements.hipsLF || 0)).toFixed(0)} LF</span>
              </div>
            )}
          </div>
        )}

        {/* Pitch & Stories */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Predominant Pitch
            </Label>
            <Input
              type="text"
              value={measurements.predominantPitch || ''}
              onChange={(e) => handleChange('predominantPitch', e.target.value)}
              placeholder="6/12"
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <Home className="h-3 w-3" />
              Stories
            </Label>
            <Input
              type="number"
              min="1"
              max="4"
              step="1"
              value={measurements.stories || ''}
              onChange={(e) => handleChange('stories', e.target.value)}
              placeholder="1"
              className="h-9"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};