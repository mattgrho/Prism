import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCustomTrades } from '@/hooks/useCustomTrades';
import { Plus, Trash2, Palette } from 'lucide-react';
import { TRADE_CATEGORIES } from '@/lib/constants';

interface CustomTradesManagerProps {
  companyId: string;
}

// Preset color palettes for custom trades
const COLOR_PRESETS = [
  { label: 'Teal', bg: 'hsl(180 60% 94%)', text: 'hsl(180 50% 30%)', border: 'hsl(180 45% 72%)' },
  { label: 'Indigo', bg: 'hsl(240 60% 95%)', text: 'hsl(240 50% 35%)', border: 'hsl(240 45% 78%)' },
  { label: 'Rose', bg: 'hsl(350 70% 95%)', text: 'hsl(350 55% 35%)', border: 'hsl(350 50% 78%)' },
  { label: 'Lime', bg: 'hsl(90 60% 94%)', text: 'hsl(90 50% 28%)', border: 'hsl(90 45% 70%)' },
  { label: 'Amber', bg: 'hsl(40 80% 93%)', text: 'hsl(40 65% 30%)', border: 'hsl(40 55% 70%)' },
  { label: 'Cyan', bg: 'hsl(195 70% 94%)', text: 'hsl(195 60% 28%)', border: 'hsl(195 50% 70%)' },
  { label: 'Violet', bg: 'hsl(270 60% 95%)', text: 'hsl(270 50% 35%)', border: 'hsl(270 45% 78%)' },
  { label: 'Emerald', bg: 'hsl(155 60% 94%)', text: 'hsl(155 50% 28%)', border: 'hsl(155 45% 70%)' },
];

export const CustomTradesManager = ({ companyId }: CustomTradesManagerProps) => {
  const { customTrades, isLoading, addCustomTrade, deleteCustomTrade } = useCustomTrades(companyId);
  const [newTradeName, setNewTradeName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    const name = newTradeName.trim();
    if (!name) return;

    // Check against standard trades
    if (TRADE_CATEGORIES.includes(name as any)) {
      return;
    }

    setIsAdding(true);
    const preset = COLOR_PRESETS[selectedPreset];
    const success = await addCustomTrade(name, { bg: preset.bg, text: preset.text, border: preset.border });
    if (success) {
      setNewTradeName('');
      setSelectedPreset((selectedPreset + 1) % COLOR_PRESETS.length);
    }
    setIsAdding(false);
  };

  return (
    <div className="bg-card p-6 rounded-lg border border-border shadow-lg">
      <div className="flex items-center gap-2 mb-4">
        <Palette className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-display font-semibold text-foreground">Custom Trade Categories</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Add custom trade categories for separate structures, upgrades, or specialized work. 
        These appear alongside standard trades in all estimate breakdowns for your company.
      </p>

      {/* Add New Trade */}
      <div className="flex gap-2 mb-4">
        <Input
          placeholder="Trade name (e.g., Separate Structure, Upgrade)"
          value={newTradeName}
          onChange={(e) => setNewTradeName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className="flex-1"
        />
        <Button
          onClick={handleAdd}
          disabled={isAdding || !newTradeName.trim()}
          variant="gold"
          className="px-4"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Trade
        </Button>
      </div>

      {/* Color Preset Selector */}
      <div className="flex items-center gap-2 mb-6">
        <span className="text-xs text-muted-foreground">Color:</span>
        {COLOR_PRESETS.map((preset, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedPreset(idx)}
            className={`w-6 h-6 rounded-full border-2 transition-all ${
              selectedPreset === idx ? 'ring-2 ring-primary ring-offset-2' : ''
            }`}
            style={{
              backgroundColor: preset.bg,
              borderColor: preset.border,
            }}
            title={preset.label}
          />
        ))}
      </div>

      {/* Standard Trades Reference */}
      <div className="mb-4 p-3 rounded-lg bg-muted/50 border border-border">
        <p className="text-xs font-semibold text-muted-foreground mb-2">Standard Trades (built-in):</p>
        <div className="flex flex-wrap gap-1">
          {TRADE_CATEGORIES.map(trade => (
            <span key={trade} className="px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground">
              {trade}
            </span>
          ))}
        </div>
      </div>

      {/* Custom Trades List */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : customTrades.length === 0 ? (
        <p className="text-sm text-muted-foreground">No custom trades added yet.</p>
      ) : (
        <ul className="space-y-2">
          {customTrades.map(trade => (
            <li key={trade.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
              <div className="flex items-center gap-3">
                <span
                  className="px-3 py-1 rounded text-sm font-semibold"
                  style={{
                    backgroundColor: trade.color_bg,
                    color: trade.color_text,
                    border: `1px solid ${trade.color_border}`,
                  }}
                >
                  {trade.name}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => deleteCustomTrade(trade.id)}
                className="text-destructive hover:text-destructive h-8 w-8 p-0"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
