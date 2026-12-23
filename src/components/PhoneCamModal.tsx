import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Loader2, RefreshCw, Smartphone, X } from "lucide-react";

interface PhoneCamModalProps {
  open: boolean;
  code: string;
  linkUrl: string;
  status: "waiting" | "connecting" | "connected" | "error";
  errorMsg: string | null;
  onClose: () => void;
  onRegenerateCode: () => void;
  onCopySuccess: () => void;
}

export default function PhoneCamModal({
  open,
  code,
  linkUrl,
  status,
  errorMsg,
  onClose,
  onRegenerateCode,
  onCopySuccess,
}: PhoneCamModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !linkUrl) return;
    let active = true;
    QRCode.toDataURL(linkUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: "#110d09",
        light: "#f6edda",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [open, linkUrl]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(linkUrl);
      setCopied(true);
      onCopySuccess();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Connect phone camera"
    >
      <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-[var(--gold)]/45 bg-[#14100c] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#241c10] text-[var(--gold)]">
              <Smartphone size={18} />
            </div>
            <div>
              <h3 className="display text-lg font-black leading-none">CONNECT PHONE CAMERA</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">Use your rear phone lens in 1080p or 4K</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close phone camera pairing"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 p-5 text-center">
          {/* QR Code */}
          <div className="mx-auto flex h-[210px] w-[210px] items-center justify-center rounded-2xl border border-[var(--gold)]/40 bg-[#f6edda] p-3">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Scan to link your phone camera" className="h-full w-full rounded-lg" />
            ) : (
              <Loader2 className="animate-spin text-black" size={28} />
            )}
          </div>

          <p className="text-xs leading-relaxed text-[var(--muted)]">
            1. Scan this QR code with your phone camera (or copy the link below).<br />
            2. On your phone, choose <strong>Rear Cam</strong> & <strong>1080p/4K</strong>, then tap <strong>Connect</strong>.
          </p>

          {/* Pairing Code */}
          <div className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-black/50 px-4 py-2.5">
            <div className="text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">Pairing Code</p>
              <p className="font-mono text-xl font-black tracking-[0.28em] text-[var(--gold)]">{code}</p>
            </div>
            <button
              type="button"
              onClick={onRegenerateCode}
              title="Generate a new pairing code"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-3 py-1.5 text-[11px] font-bold hover:border-[var(--gold)]"
            >
              <RefreshCw size={12} /> New
            </button>
          </div>

          {/* Copy Link */}
          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] py-2.5 text-xs font-black text-black hover:bg-[var(--gold-2)]"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Link Copied!" : "Copy Phone Link"}
          </button>

          {/* Live Status */}
          <div
            className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
              status === "connected"
                ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-200"
                : status === "error"
                  ? "border-red-500/40 bg-red-950/50 text-red-200"
                  : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--gold)]"
            }`}
          >
            {status === "connected"
              ? "Phone camera connected and live in your studio!"
              : status === "connecting"
                ? "Phone found — establishing direct HD video link…"
                : status === "error"
                  ? errorMsg || "Connection failed. Try generating a new code."
                  : "Waiting for your phone to connect…"}
          </div>

          {status === "connected" && (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full border border-[var(--gold)]/60 py-2 text-xs font-bold text-[var(--gold)] hover:bg-[#1f180f]"
            >
              Back to Studio Monitor
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
