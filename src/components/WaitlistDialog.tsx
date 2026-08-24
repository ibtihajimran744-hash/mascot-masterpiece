import { BlobLogo } from "@/components/mascot/BlobLogo";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { WaitlistOnboarding } from "./WaitlistOnboarding";

interface WaitlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source?: string;
  title?: string;
  description?: string;
}

export function WaitlistDialog({
  open,
  onOpenChange,
  source,
}: WaitlistDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto" showCloseButton={true}>
        <div className="flex flex-col items-center pt-2">
          <span className="flex size-12 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
            <BlobLogo className="size-7" />
          </span>
          <h2 className="mt-3 text-lg font-bold tracking-tight">Let's personalize your place in Zorbi ✨</h2>
          <p className="mt-1 text-xs text-muted-foreground">Takes about 60–90 seconds.</p>
        </div>
        <div className="mt-2">
          <WaitlistOnboarding source={source} onSuccess={() => {}} />
        </div>
        <p className="text-center text-[11px] leading-4 text-muted-foreground">
          No spam. We'll only email you about launch and opportunities.
        </p>
      </DialogContent>
    </Dialog>
  );
}
