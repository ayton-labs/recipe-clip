import React from 'react';
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogOverlay, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Crown, X } from 'lucide-react';
import { track } from '@/utils/analytics';
import { usePopupPortal } from './PopupPortalProvider';
import { cn } from '@/lib/utils';

interface ConstrainedUpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Custom DialogContent that uses our popup portal container
const ConstrainedDialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const { portalContainer } = usePopupPortal();
  
  return (
    <DialogPrimitive.Portal container={portalContainer}>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          // Original DialogContent classes
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
          // Constrain to popup bounds
          "max-w-sm max-h-[500px] overflow-y-auto",
          className,
        )}
        style={{ pointerEvents: 'auto' }} // Re-enable pointer events for content
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity data-[state=open]:bg-accent data-[state=open]:text-muted-foreground hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
ConstrainedDialogContent.displayName = "ConstrainedDialogContent";

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold leading-none tracking-tight", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

export function ConstrainedUpgradeModal({ open, onOpenChange }: ConstrainedUpgradeModalProps) {
  const handleUpgrade = (plan: 'monthly' | 'yearly') => {
    // Track upgrade click
    track('upgrade_click', { plan });
    // Placeholder Stripe Checkout URL
    window.open(`https://checkout.stripe.com/pay/${plan}`, '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ConstrainedDialogContent className="max-w-sm mx-4">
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
      </ConstrainedDialogContent>
    </Dialog>
  );
}