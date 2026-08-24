import { ArrowRight } from "lucide-react";
import { type ComponentProps } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";

interface WaitlistButtonProps {
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  source?: string;
  className?: string;
  showArrow?: boolean;
}

/** A button that navigates to the full-screen /waitlist route. */
export function WaitlistButton({
  label = "Join the waitlist",
  variant,
  size,
  source,
  className,
  showArrow,
}: WaitlistButtonProps) {
  const navigate = useNavigate();
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={() => navigate(source ? `/waitlist?source=${encodeURIComponent(source)}` : "/waitlist")}
    >
      {label}
      {showArrow && <ArrowRight className="ml-2 size-4" />}
    </Button>
  );
}
