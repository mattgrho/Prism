import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User } from 'lucide-react';

interface CustomerInfo {
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
}

interface CustomerInfoPanelProps {
  customer: CustomerInfo;
  onChange: (updates: Partial<CustomerInfo>) => void;
}

export const CustomerInfoPanel = ({ customer, onChange }: CustomerInfoPanelProps) => {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <User className="h-4 w-4" />
          Customer Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1.5">
            <Label className="text-xs">Customer Name</Label>
            <Input
              value={customer.customerName || ''}
              onChange={(e) => onChange({ customerName: e.target.value })}
              placeholder="John Smith"
              className="h-9"
            />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label className="text-xs">Property Address</Label>
            <Input
              value={customer.customerAddress || ''}
              onChange={(e) => onChange({ customerAddress: e.target.value })}
              placeholder="123 Main St, City, State 12345"
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Phone</Label>
            <Input
              type="tel"
              value={customer.customerPhone || ''}
              onChange={(e) => onChange({ customerPhone: e.target.value })}
              placeholder="(555) 123-4567"
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Email</Label>
            <Input
              type="email"
              value={customer.customerEmail || ''}
              onChange={(e) => onChange({ customerEmail: e.target.value })}
              placeholder="customer@email.com"
              className="h-9"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};