import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../popup/components/ui/dialog';
import { Button } from '../popup/components/ui/button';
import { Crown, Star, Download, BookmarkIcon } from 'lucide-react';
import { track } from '../utils/analytics';

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UpgradeModal({ open, onOpenChange }: UpgradeModalProps) {
  const handleUpgrade = (plan: 'monthly' | 'yearly') => {
    // Track upgrade click
    track('upgrade_click', { plan });
    // Placeholder Stripe Checkout URL
    window.open(`https://checkout.stripe.com/pay/${plan}`, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm mx-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-warning" />
            Upgrade to Pro
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Unlimited saves + PDF export — Pro $1/mo or $10/yr
          </p>
          
          {/* Comparison Table */}
          <div className="bg-muted/30 rounded-lg p-3">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left py-2 font-medium">Feature</th>
                  <th className="text-center py-2 font-medium">Free</th>
                  <th className="text-center py-2 font-medium">Pro</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                <tr className="border-b border-border/20">
                  <td className="py-2">Saved recipes</td>
                  <td className="text-center py-2">Up to 10</td>
                  <td className="text-center py-2">Unlimited</td>
                </tr>
                <tr className="border-b border-border/20">
                  <td className="py-2">PDF export (printable)</td>
                  <td className="text-center py-2">–</td>
                  <td className="text-center py-2">✔︎</td>
                </tr>
                <tr>
                  <td className="py-2">Priority features</td>
                  <td className="text-center py-2">–</td>
                  <td className="text-center py-2">✔︎</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div className="flex gap-2">
            <Button 
              className="flex-1 save-pop" 
              onClick={() => handleUpgrade('monthly')}
            >
              $1/mo
            </Button>
            <Button 
              variant="outline" 
              className="flex-1" 
              onClick={() => handleUpgrade('yearly')}
            >
              $10/yr
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}