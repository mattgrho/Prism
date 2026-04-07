import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Palette, RotateCcw, Save, Eye, Upload, Wand2, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { getCompanyTheme, CompanyPdfTheme } from '@/lib/companyThemes';
import { Json } from '@/integrations/supabase/types';
import { extractColorsFromImage, generateThemeFromColors } from '@/lib/colorExtractor';

interface CompanyThemeEditorProps {
  companyId: string;
  companyName: string;
  logoUrl?: string | null;
}

interface CustomTheme {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  gradientStart?: string;
  gradientEnd?: string;
  darkBg?: string;
  lightBg?: string;
  borderColor?: string;
}

// Convert HSL string to hex for color picker
function hslToHex(hsl: string): string {
  const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
  if (!match) return '#000000';
  
  const h = parseInt(match[1]) / 360;
  const s = parseInt(match[2]) / 100;
  const l = parseInt(match[3]) / 100;
  
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };
  
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  
  const toHex = (x: number) => {
    const hex = Math.round(x * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Convert hex to HSL string
function hexToHsl(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return 'hsl(0, 0%, 0%)';
  
  const r = parseInt(result[1], 16) / 255;
  const g = parseInt(result[2], 16) / 255;
  const b = parseInt(result[3], 16) / 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

export function CompanyThemeEditor({ companyId, companyName, logoUrl }: CompanyThemeEditorProps) {
  const [customTheme, setCustomTheme] = useState<CustomTheme>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Get default theme based on company name
  const defaultTheme = getCompanyTheme(companyName);
  
  // Merged theme for preview
  const previewTheme: CompanyPdfTheme = {
    ...defaultTheme,
    ...Object.fromEntries(
      Object.entries(customTheme).filter(([_, v]) => v)
    ) as Partial<CompanyPdfTheme>,
  };

  useEffect(() => {
    const fetchCustomTheme = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('companies')
          .select('custom_pdf_theme')
          .eq('id', companyId)
          .single();
        
        if (error) throw error;
        if (data?.custom_pdf_theme) {
          setCustomTheme(data.custom_pdf_theme as CustomTheme);
        }
      } catch (error) {
        console.error('Error fetching custom theme:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCustomTheme();
  }, [companyId]);

  const handleColorChange = (key: keyof CustomTheme, hexValue: string) => {
    setCustomTheme(prev => ({
      ...prev,
      [key]: hexToHsl(hexValue),
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUploadedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExtractColors = async () => {
    const imageSource = uploadedImage || logoUrl;
    if (!imageSource) {
      toast.error('Please upload an image or ensure company has a logo');
      return;
    }

    setIsExtracting(true);
    try {
      const colors = await extractColorsFromImage(imageSource);
      const theme = generateThemeFromColors(colors);
      
      if (theme) {
        setCustomTheme(theme);
        toast.success('Colors extracted successfully! Review and save when ready.');
      } else {
        toast.error('Could not extract colors from image');
      }
    } catch (error) {
      console.error('Error extracting colors:', error);
      toast.error('Failed to extract colors from image');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const themeToSave: Json = Object.keys(customTheme).length > 0 
        ? (customTheme as unknown as Json)
        : null;
      const { error } = await supabase
        .from('companies')
        .update({ custom_pdf_theme: themeToSave })
        .eq('id', companyId);
      
      if (error) throw error;
      toast.success('Theme saved successfully');
    } catch (error) {
      console.error('Error saving theme:', error);
      toast.error('Failed to save theme');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setCustomTheme({});
    try {
      const { error } = await supabase
        .from('companies')
        .update({ custom_pdf_theme: null })
        .eq('id', companyId);
      
      if (error) throw error;
      toast.success('Theme reset to default');
    } catch (error) {
      console.error('Error resetting theme:', error);
      toast.error('Failed to reset theme');
    }
  };

  const colorFields: { key: keyof CustomTheme; label: string; description: string }[] = [
    { key: 'primaryColor', label: 'Primary Color', description: 'Main brand color for headers and accents' },
    { key: 'secondaryColor', label: 'Secondary Color', description: 'Supporting color for highlights' },
    { key: 'accentColor', label: 'Accent Color', description: 'Emphasis color for important elements' },
    { key: 'gradientStart', label: 'Gradient Start', description: 'Starting color for gradient headers' },
    { key: 'gradientEnd', label: 'Gradient End', description: 'Ending color for gradient headers' },
    { key: 'darkBg', label: 'Dark Background', description: 'Dark card backgrounds' },
    { key: 'lightBg', label: 'Light Background', description: 'Light section backgrounds' },
    { key: 'borderColor', label: 'Border Color', description: 'Border and divider color' },
  ];

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded w-1/3"></div>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Palette className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">PDF Theme Colors</CardTitle>
              <CardDescription>Customize the colors used in your PDF exports</CardDescription>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4 mr-1" />
              Reset
            </Button>
            <Button size="sm" onClick={handleSave} disabled={isSaving}>
              <Save className="h-4 w-4 mr-1" />
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Logo Upload & Color Extraction Section */}
        <div className="p-4 rounded-lg border border-dashed border-border bg-muted/30">
          <div className="flex items-start gap-4">
            {/* Image Preview */}
            <div className="flex-shrink-0">
              {(uploadedImage || logoUrl) ? (
                <div className="w-20 h-20 rounded-lg border border-border overflow-hidden bg-background flex items-center justify-center">
                  <img 
                    src={uploadedImage || logoUrl || ''} 
                    alt="Logo preview" 
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-lg border border-border bg-muted flex items-center justify-center">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
            </div>
            
            {/* Upload & Extract Controls */}
            <div className="flex-1 space-y-3">
              <div>
                <h4 className="font-medium text-sm text-foreground">Extract Colors from Logo</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload an image or use the existing company logo to automatically extract brand colors
                </p>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-1" />
                  Upload Image
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleExtractColors}
                  disabled={isExtracting || (!uploadedImage && !logoUrl)}
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      Extracting...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4 mr-1" />
                      Extract Colors
                    </>
                  )}
                </Button>
              </div>
              
              {uploadedImage && (
                <p className="text-xs text-primary">
                  ✓ Custom image uploaded - click "Extract Colors" to apply
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Color Pickers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {colorFields.map(({ key, label, description }) => {
            const currentValue = customTheme[key] || defaultTheme[key as keyof CompanyPdfTheme];
            const hexValue = typeof currentValue === 'string' ? hslToHex(currentValue) : '#000000';
            const isCustomized = !!customTheme[key];
            
            return (
              <div key={key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">{label}</Label>
                  {isCustomized && (
                    <span className="text-xs text-primary font-medium">Custom</span>
                  )}
                </div>
                <div className="flex gap-2 items-center">
                  <Input
                    type="color"
                    value={hexValue}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="w-14 h-10 p-1 cursor-pointer border-border"
                  />
                  <Input
                    type="text"
                    value={hexValue}
                    onChange={(e) => handleColorChange(key, e.target.value)}
                    className="flex-1 font-mono text-xs uppercase"
                    placeholder="#000000"
                  />
                </div>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
            );
          })}
        </div>

        {/* Preview Section */}
        <div className="mt-6 pt-6 border-t border-border">
          <div className="flex items-center gap-2 mb-4">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Theme Preview</span>
          </div>
          
          <div className="rounded-lg overflow-hidden border border-border">
            {/* Header Preview */}
            <div 
              className="p-4"
              style={{ 
                background: `linear-gradient(135deg, ${previewTheme.gradientStart}, ${previewTheme.gradientEnd})` 
              }}
            >
              <div className="flex items-center justify-between">
                <div className="text-white">
                  <h3 className="font-bold text-lg">{companyName}</h3>
                  <p className="text-white/80 text-sm">Sample Proposal</p>
                </div>
                <div 
                  className="px-4 py-2 rounded text-sm font-semibold"
                  style={{ 
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    color: 'white' 
                  }}
                >
                  PROPOSAL
                </div>
              </div>
            </div>
            
            {/* Content Preview */}
            <div 
              className="p-4"
              style={{ backgroundColor: previewTheme.lightBg }}
            >
              <div className="flex gap-4">
                <div 
                  className="flex-1 p-3 rounded-lg"
                  style={{ 
                    backgroundColor: 'white',
                    border: `1px solid ${previewTheme.borderColor}` 
                  }}
                >
                  <div 
                    className="text-xs font-semibold uppercase tracking-wide mb-2"
                    style={{ color: previewTheme.primaryColor }}
                  >
                    Customer Info
                  </div>
                  <p className="text-sm text-gray-700">John Smith</p>
                  <p className="text-xs text-gray-500">123 Main Street</p>
                </div>
                <div 
                  className="flex-1 p-3 rounded-lg text-white"
                  style={{ 
                    background: `linear-gradient(135deg, ${previewTheme.darkBg}, ${previewTheme.primaryColor})` 
                  }}
                >
                  <div className="text-xs font-semibold uppercase tracking-wide mb-2 opacity-80">
                    Total Due
                  </div>
                  <p className="text-xl font-bold">$12,500.00</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}