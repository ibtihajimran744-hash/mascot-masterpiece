import { useRef, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Copy, Download, Share2 } from "lucide-react";
import { SchoolMonogram } from "@/components/SchoolMonogram";

interface ShareCardData {
  type:
    | "challenge_invitation"
    | "challenge_active"
    | "challenge_completed"
    | "challenge_victory"
    | "challenge_draw"
    | "school_achievement"
    | "founding_school";
  title: string;
  schoolName: string;
  opponentName?: string;
  result?: "challenger_won" | "opponent_won" | "draw";
  achievementLabel?: string;
  score?: { home: number; away: number };
  date?: number;
  publicUrl: string;
}

function formatDate(ts?: number): string {
  if (!ts) return "";
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: ShareCardData,
) {
  // Background
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, w, h);

  // Top accent bar
  ctx.fillStyle = "#6c3aef";
  ctx.fillRect(0, 0, w, 6);

  // Card container
  const pad = 48;
  const cardW = w - pad * 2;
  const cardH = h - pad * 2 - 6;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, pad, pad + 6, cardW, cardH, 16);
  ctx.fill();
  ctx.strokeStyle = "#e5e5e5";
  ctx.lineWidth = 1;
  roundRect(ctx, pad, pad + 6, cardW, cardH, 16);
  ctx.stroke();

  let y = pad + 36;

  // Zorbi logo text
  ctx.fillStyle = "#6c3aef";
  ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("ZORBI", pad + 24, y);
  y += 36;

  // Title
  ctx.fillStyle = "#1a1a1a";
  ctx.font = "bold 24px system-ui, -apple-system, sans-serif";
  wrapText(ctx, data.title, pad + 24, y, cardW - 48, 30);
  y += 40;

  if (data.type === "challenge_completed" || data.type === "challenge_victory" || data.type === "challenge_draw") {
    // Score display
    if (data.score && data.opponentName) {
      ctx.fillStyle = "#1a1a1a";
      ctx.font = "16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";

      // School A
      ctx.textAlign = "left";
      ctx.fillText(data.schoolName, pad + 24, y);

      // Score
      ctx.textAlign = "center";
      ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
      ctx.fillText(`${data.score.home} - ${data.score.away}`, w / 2, y);

      // School B
      ctx.textAlign = "right";
      ctx.font = "16px system-ui, -apple-system, sans-serif";
      ctx.fillText(data.opponentName, w - pad - 24, y);

      ctx.textAlign = "left";
      y += 36;

      // Result badge
      let resultText = "Draw";
      let resultColor = "#6b7280";
      if (data.result === "challenger_won") {
        resultText = "Victory";
        resultColor = "#059669";
      } else if (data.result === "opponent_won") {
        resultText = "Defeat";
        resultColor = "#dc2626";
      }
      ctx.fillStyle = resultColor;
      ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(resultText, w / 2, y);
      ctx.textAlign = "left";
      y += 24;
    }
  } else if (data.type === "school_achievement" || data.type === "founding_school") {
    // Achievement display
    ctx.fillStyle = "#6c3aef";
    ctx.font = "bold 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(data.achievementLabel ?? "Achievement", pad + 24, y);
    y += 30;

    ctx.fillStyle = "#666666";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText(data.schoolName, pad + 24, y);
    y += 24;
  } else {
    // Challenge invitation or active
    ctx.fillStyle = "#666666";
    ctx.font = "14px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${data.schoolName} vs ${data.opponentName ?? "TBD"}`, pad + 24, y);
    y += 24;
  }

  if (data.date) {
    y += 8;
    ctx.fillStyle = "#999999";
    ctx.font = "12px system-ui, -apple-system, sans-serif";
    ctx.fillText(formatDate(data.date), pad + 24, y);
    y += 20;
  }

  // Footer
  const footerY = pad + cardH - 32;
  ctx.fillStyle = "#cccccc";
  ctx.font = "11px system-ui, -apple-system, sans-serif";
  ctx.fillText("Powered by Zorbi", pad + 24, footerY);

  // URL
  ctx.fillStyle = "#6c3aef";
  ctx.textAlign = "right";
  ctx.font = "11px system-ui, -apple-system, sans-serif";
  ctx.fillText(data.publicUrl, w - pad - 24, footerY);
  ctx.textAlign = "left";
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  for (const word of words) {
    const test = line + word + " ";
    const metrics = ctx.measureText(test);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line.trim(), x, currentY);
      line = word + " ";
      currentY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
}

interface ShareCardProps {
  data: ShareCardData;
}

export function ShareCard({ data }: ShareCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState(false);

  const renderCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = 2;
    canvas.width = 1200 * dpr;
    canvas.height = 630 * dpr;
    ctx.scale(dpr, dpr);

    drawCard(ctx, 1200, 630, data);
    setRendered(true);
  }, [data]);

  const handleDownload = () => {
    if (!rendered) renderCard();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `zorbi-${data.type}-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(data.publicUrl);
    toast.success("Link copied to clipboard");
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: data.title,
          text: `${data.schoolName}${data.opponentName ? ` vs ${data.opponentName}` : ""} — Powered by Zorbi`,
          url: data.publicUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      await handleCopyLink();
    }
  };

  return (
    <div className="space-y-4">
      <canvas
        ref={canvasRef}
        className="w-full rounded-xl border border-border/80"
        style={{ aspectRatio: "1200/630", maxWidth: 600 }}
        onLoad={() => {
          if (!rendered) renderCard();
        }}
      />

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="cursor-pointer"
          onClick={() => {
            renderCard();
            handleDownload();
          }}
        >
          <Download className="mr-1.5 size-3.5" />
          Download
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="cursor-pointer"
          onClick={handleCopyLink}
        >
          <Copy className="mr-1.5 size-3.5" />
          Copy link
        </Button>
        {"share" in navigator && (
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={handleShare}
          >
            <Share2 className="mr-1.5 size-3.5" />
            Share
          </Button>
        )}
      </div>
    </div>
  );
}
