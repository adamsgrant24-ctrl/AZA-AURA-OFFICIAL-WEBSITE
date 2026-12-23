import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Instagram,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  X,
  Youtube,
} from "lucide-react";
import type { SavedClipRecord } from "../lib/recordingsDb";

interface ClipsLibraryProps {
  clips: SavedClipRecord[];
  mp4ExportAvailable: boolean;
  onUpdateClip: (id: string, patch: { title?: string; caption?: string }) => Promise<void>;
  onDeleteClip: (id: string) => Promise<void>;
  onNotice: (notice: { kind: "info" | "success" | "error"; text: string }) => void;
}

const DEFAULT_TAGS = "\n\n#AzaAura #FeelTheAura #CapeTown #Streetwear #DonAzaKhem";

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function safeFileSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "aza-aura-clip"
  );
}

export default function ClipsLibrary({
  clips,
  mp4ExportAvailable,
  onUpdateClip,
  onDeleteClip,
  onNotice,
}: ClipsLibraryProps) {
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeClip = useMemo(
    () => clips.find((c) => c.id === activeClipId) || null,
    [clips, activeClipId],
  );

  // Create and revoke object URL cleanly for preview modal
  const activePreviewUrl = useMemo(() => {
    if (!activeClip) return null;
    return URL.createObjectURL(activeClip.videoBlob);
  }, [activeClip]);

  useEffect(() => {
    return () => {
      if (activePreviewUrl) URL.revokeObjectURL(activePreviewUrl);
    };
  }, [activePreviewUrl]);

  const handleDownloadOriginal = (clip: SavedClipRecord) => {
    const ext = clip.mimeType.includes("mp4") ? "mp4" : "webm";
    const url = URL.createObjectURL(clip.videoBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFileSlug(clip.title)}.${ext}`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    onNotice({ kind: "success", text: `Downloaded "${clip.title}".` });
  };

  const handleExportMp4 = async (clip: SavedClipRecord) => {
    if (clip.mimeType.includes("mp4")) {
      handleDownloadOriginal(clip);
      return;
    }
    setConvertingId(clip.id);
    try {
      const res = await fetch("/api/video/to-mp4", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": clip.videoBlob.type || "video/webm",
        },
        body: clip.videoBlob,
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        onNotice({
          kind: "error",
          text: err.error || "Could not export MP4. You can still download the WebM clip.",
        });
        return;
      }
      const mp4Blob = await res.blob();
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeFileSlug(clip.title)}.mp4`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      onNotice({ kind: "success", text: `MP4 exported for "${clip.title}" — ready for YouTube & Instagram.` });
    } catch {
      onNotice({ kind: "error", text: "Network error while exporting MP4." });
    } finally {
      setConvertingId(null);
    }
  };

  const handleCopyCaption = async (clip: SavedClipRecord) => {
    const text = (clip.caption || clip.title).trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(clip.id);
      window.setTimeout(() => setCopiedId(null), 1800);
      onNotice({ kind: "success", text: "Caption copied to clipboard." });
    } catch {
      onNotice({ kind: "error", text: "Could not copy caption." });
    }
  };

  return (
    <div id="saved-clips" className="mt-8 scroll-mt-24 rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-4">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--gold)]">
            <Film size={14} /> Saved For Later Posting
          </p>
          <h3 className="display mt-1 text-2xl font-black">
            YOUR RECORDED CLIPS <span className="text-[var(--gold)]">({clips.length})</span>
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)] sm:text-sm">
            Stored safely on this device across refreshes. Preview, write captions, and export as MP4 ready for YouTube Shorts, videos, and Instagram Reels.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="https://studio.youtube.com/channel/UC/videos/upload?d=ud"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-bold hover:border-[var(--gold)]"
          >
            <Youtube size={14} className="text-red-400" /> Upload to YouTube <ExternalLink size={11} />
          </a>
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-bold hover:border-[var(--gold)]"
          >
            <Instagram size={14} className="text-pink-400" /> Post on Instagram <ExternalLink size={11} />
          </a>
        </div>
      </div>

      {clips.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[var(--line)] bg-black/30 px-6 py-10 text-center">
          <Film className="mx-auto text-[var(--gold)]/80" size={28} />
          <p className="mt-3 font-bold">No recorded clips yet.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Start your camera above, choose 16:9 for YouTube or 9:16 for Reels, and click <strong>Record</strong> to save videos for later posting.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clips.map((clip) => (
            <article
              key={clip.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]"
            >
              {/* Thumbnail */}
              <button
                onClick={() => setActiveClipId(clip.id)}
                className="group relative flex h-44 w-full items-center justify-center overflow-hidden bg-black text-left"
              >
                {clip.posterDataUrl ? (
                  <img
                    src={clip.posterDataUrl}
                    alt={clip.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Film size={32} className="text-[var(--muted)]" />
                )}
                <div className="absolute inset-0 bg-black/30 transition group-hover:bg-black/45" />
                <span className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-[var(--gold)] text-black shadow-lg transition group-hover:scale-110">
                  <Play size={20} className="ml-0.5" />
                </span>
                <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
                  {formatClock(clip.durationSec)}
                </span>
                <span className="absolute left-2 top-2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--gold)]">
                  {clip.aspect} · {clip.resolution}
                </span>
              </button>

              {/* Metadata & Caption Editor */}
              <div className="flex flex-1 flex-col gap-3 p-4">
                <input
                  type="text"
                  value={clip.title}
                  onChange={(e) => onUpdateClip(clip.id, { title: e.target.value })}
                  aria-label="Clip title"
                  className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-bold text-[var(--cream)] hover:border-[var(--line)] focus:border-[var(--gold)] focus:bg-black/40 focus:outline-none"
                />

                <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                  <span>{formatSize(clip.sizeBytes)}</span>
                  <span>{new Date(clip.createdAt).toLocaleString()}</span>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[var(--muted)]">Post Caption & Tags</span>
                    <button
                      onClick={() =>
                        onUpdateClip(clip.id, {
                          caption: clip.caption.includes("#AzaAura")
                            ? clip.caption
                            : `${clip.caption}${DEFAULT_TAGS}`.trim(),
                        })
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[var(--gold)] hover:underline"
                    >
                      <Sparkles size={11} /> Add Brand Tags
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={clip.caption}
                    onChange={(e) => onUpdateClip(clip.id, { caption: e.target.value })}
                    placeholder="Write caption for YouTube or Instagram…"
                    className="w-full resize-none rounded-xl border border-[var(--line)] bg-black/40 px-2.5 py-2 text-xs text-white placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
                  />
                </div>

                {/* Actions */}
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  {mp4ExportAvailable && (
                    <button
                      onClick={() => handleExportMp4(clip)}
                      disabled={convertingId === clip.id}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--gold)] px-3 py-2 text-xs font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-60"
                    >
                      {convertingId === clip.id ? (
                        <>
                          <Loader2 size={13} className="animate-spin" /> Exporting MP4…
                        </>
                      ) : (
                        <>
                          <Download size={13} /> Download MP4
                        </>
                      )}
                    </button>
                  )}

                  <button
                    onClick={() => handleDownloadOriginal(clip)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-2 text-xs font-semibold hover:border-[var(--gold)]"
                    title="Download original file immediately"
                  >
                    <Download size={13} /> {clip.mimeType.includes("mp4") ? "Save" : "WebM"}
                  </button>

                  <button
                    onClick={() => handleCopyCaption(clip)}
                    className="inline-flex items-center justify-center rounded-full border border-[var(--line)] px-2.5 py-2 text-xs hover:border-[var(--gold)]"
                    title="Copy caption"
                    aria-label="Copy caption"
                  >
                    {copiedId === clip.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  </button>

                  <button
                    onClick={() => setConfirmDeleteId(clip.id)}
                    className="inline-flex items-center justify-center rounded-full border border-[var(--line)] px-2.5 py-2 text-xs text-[var(--muted)] hover:border-red-400 hover:text-red-300"
                    title="Delete clip"
                    aria-label="Delete clip"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {activeClip && activePreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${activeClip.title}`}
        >
          <div className="flex w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[#14100c] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-3.5">
              <div>
                <h4 className="font-bold text-[var(--cream)]">{activeClip.title}</h4>
                <p className="text-xs text-[var(--muted)]">
                  {activeClip.aspect} · {activeClip.resolution} · {formatClock(activeClip.durationSec)} · {formatSize(activeClip.sizeBytes)}
                </p>
              </div>
              <button
                onClick={() => setActiveClipId(null)}
                aria-label="Close preview"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex max-h-[68vh] items-center justify-center bg-black p-2">
              <video
                src={activePreviewUrl}
                controls
                autoPlay
                playsInline
                className={`max-h-[64vh] rounded-xl ${activeClip.aspect === "9:16" ? "w-auto" : "w-full"}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] px-5 py-3.5">
              <button
                onClick={() => handleCopyCaption(activeClip)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2 text-xs font-semibold hover:border-[var(--gold)]"
              >
                <Copy size={13} /> Copy Caption
              </button>
              <div className="flex flex-wrap gap-2">
                {mp4ExportAvailable && (
                  <button
                    onClick={() => handleExportMp4(activeClip)}
                    disabled={convertingId === activeClip.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gold)] px-4 py-2 text-xs font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-60"
                  >
                    {convertingId === activeClip.id ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Exporting MP4…
                      </>
                    ) : (
                      <>
                        <Download size={13} /> Download MP4
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={() => handleDownloadOriginal(activeClip)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-4 py-2 text-xs font-semibold hover:border-[var(--gold)]"
                >
                  <Download size={13} /> Download {activeClip.mimeType.includes("mp4") ? "MP4" : "WebM"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[var(--line)] bg-[#14100c] p-6 shadow-2xl">
            <h4 className="display text-lg font-black">Delete this clip?</h4>
            <p className="mt-2 text-sm text-[var(--muted)]">
              This removes the recording from your browser permanently. Download it first if you still need it.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-full border border-[var(--line)] px-4 py-2 text-xs font-semibold hover:border-[var(--gold)]"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const target = confirmDeleteId;
                  setConfirmDeleteId(null);
                  if (activeClipId === target) setActiveClipId(null);
                  await onDeleteClip(target);
                }}
                className="rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
              >
                Delete Clip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
