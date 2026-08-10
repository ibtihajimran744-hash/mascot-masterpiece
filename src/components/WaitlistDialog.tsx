import { BlobLogo } from "@/components/mascot/BlobLogo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WaitlistForm } from "./WaitlistForm";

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
  title = "Join the Zorbi waitlist",
  description = "Be first in line when Zorbi launches. No account needed — just your email.",
}: WaitlistDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl border border-[#5b7fd4]/30 bg-[#5b7fd4]/10">
            <BlobLogo className="size-8" />
          </span>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <WaitlistForm source={source} align="center" />
        <p className="text-center text-[11px] leading-4 text-muted-foreground">
          No spam, no account required. We'll only email you about launch.
        </p>
      </DialogContent>
    </Dialog>
  );
}
