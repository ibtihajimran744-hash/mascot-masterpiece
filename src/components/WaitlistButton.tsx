import { ArrowRight } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { WaitlistDialog } from "./WaitlistDialog";

interface WaitlistButtonProps {
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  source?: string;
  className?: string;
  showArrow?: boolean;
}

/** A button that opens the waitlist dialog — the pre-launch CTA everywhere. */
export function WaitlistButton({
  label = "Join the waitlist",
  variant,
  size,
  source,
  className,
  showArrow,
}: WaitlistButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        {label}
        {showArrow && <ArrowRight className="ml-2 size-4" />}
      </Button>
      <WaitlistDialog open={open} onOpenChange={setOpen} source={source} />
    </>
  );
}
