import { useEffect } from "react";
import { useNavigate } from "react-router";

interface WaitlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source?: string;
  title?: string;
  description?: string;
}

/** Redirects to the full-screen /waitlist route when opened. */
export function WaitlistDialog({ open, onOpenChange, source }: WaitlistDialogProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      onOpenChange(false);
      navigate(source ? `/waitlist?source=${encodeURIComponent(source)}` : "/waitlist");
    }
  }, [open, navigate, source, onOpenChange]);

  return null;
}
