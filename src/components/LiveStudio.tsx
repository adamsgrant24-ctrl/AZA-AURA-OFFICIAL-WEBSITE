import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Check,
  Copy,
  Disc,
  ExternalLink,
  FlipHorizontal,
  Instagram,
  Link2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  Film,
  Pause,
  Play,
  Timer,
  Type,
  Unlink,
  Video,
  Youtube,
  AlertCircle,
  Sparkles,
  Image as ImageIcon,
  Info,
  Upload,
  Smartphone,
} from "lucide-react";
import { isTrustedOAuthOrigin } from "../lib/oauthOrigin";
import {
  deleteSavedClip,
  listSavedClips,
  saveClip,
  updateClipMeta,
  type SavedClipRecord,
} from "../lib/recordingsDb";
import ClipsLibrary from "./ClipsLibrary";
import PhoneCamModal from "./PhoneCamModal";
import { getOrCreatePersonSegmenter, updatePersonAlphaMask } from "../lib/personSegmenter";
import type { ImageSegmenter } from "@mediapipe/tasks-vision";
import type { FeaturedMerchItem } from "../types/merch";

interface LiveStudioProps {
  merchItems: FeaturedMerchItem[];
  youtubeChannelUrl: string;
  instagramProfileUrl: string;
  focusTick?: number;
}

type ResolutionPresetId = "4k" | "1080p" | "720p";
type AspectMode = "16:9" | "9:16";
type GradePresetId = "natural" | "golden" | "noir" | "vivid";
type PlatformState = "idle" | "connecting" | "live" | "error" | "stopped";
type SidebarTab = "destinations" | "overlays" | "camera";

interface PlatformStatus {
  platform: "youtube" | "instagram";
  state: PlatformState;
  message?: string;
}

interface ActiveBroadcastMeta {
  broadcastId: string;
  title: string;
  watchUrl: string;
  privacyStatus: string;
  lifeCycleStatus: string;
  createdAt: string;
  hasServerKey: boolean;
}

interface AuthStatusResponse {
  relayAvailable: boolean;
  callbackUrl: string;
  youtube: {
    configured: boolean;
    connected: boolean;
    accountName?: string;
    accountHandle?: string;
    avatarUrl?: string;
    subscriberCount?: number;
    activeBroadcast?: ActiveBroadcastMeta | null;
  };
  instagram: {
    configured: boolean;
    connected: boolean;
    accountName?: string;
    accountHandle?: string;
    avatarUrl?: string;
    followersCount?: number;
    hasBusinessAccount?: boolean;
  };
}

interface InstagramLiveItem {
  id: string;
  caption?: string;
  permalink?: string;
  status?: string;
  timestamp?: string;
}

type BackdropMode = "virtual" | "chroma" | "frame" | "standby" | "off";
type BackdropPresetId = "obsidian" | "penthouse" | "showroom" | "aura-stage" | "custom";

const STUDIO_BACKDROPS: {
  id: Exclude<BackdropPresetId, "custom">;
  label: string;
  subtitle: string;
  src: string;
}[] = [
  {
    id: "obsidian",
    label: "Obsidian Gold",
    subtitle: "Acoustic studio wall",
    src: "/src/assets/images/obsidian_gold_studio_1798056470182.jpg",
  },
  {
    id: "penthouse",
    label: "Cape Town Loft",
    subtitle: "Table Mountain twilight",
    src: "/src/assets/images/cpt_penthouse_night_1798056471678.jpg",
  },
  {
    id: "showroom",
    label: "Noir Showroom",
    subtitle: "Luxury merch boutique",
    src: "/src/assets/images/noir_showroom_backdrop_1798056472085.jpg",
  },
  {
    id: "aura-stage",
    label: "Gold Aura Stage",
    subtitle: "Molten gold bokeh",
    src: "/src/assets/images/gold_aura_stage_1798056469571.jpg",
  },
];

const RESOLUTION_PRESETS: Record<
  ResolutionPresetId,
  { label: string; shortLabel: string; width: number; height: number; bitrateKbps: number }
> = {
  "4k": { label: "4K UHD (2160p)", shortLabel: "4K", width: 3840, height: 2160, bitrateKbps: 12000 },
  "1080p": { label: "Full HD (1080p)", shortLabel: "1080p", width: 1920, height: 1080, bitrateKbps: 8000 },
  "720p": { label: "HD (720p)", shortLabel: "720p", width: 1280, height: 720, bitrateKbps: 4500 },
};

const GRADE_PRESETS: Record<
  GradePresetId,
  { label: string; brightness: number; contrast: number; saturate: number; sepia: number }
> = {
  natural: { label: "Natural", brightness: 102, contrast: 103, saturate: 104, sepia: 0 },
  golden: { label: "Golden CPT", brightness: 105, contrast: 108, saturate: 118, sepia: 16 },
  noir: { label: "Obsidian Noir", brightness: 98, contrast: 124, saturate: 12, sepia: 6 },
  vivid: { label: "Studio Vivid", brightness: 106, contrast: 114, saturate: 128, sepia: 0 },
};

function formatClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function formatRand(n: number): string {
  return `R${n.toLocaleString("en-ZA")}`;
}

function pickRecorderMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=h264,opus",
    "video/webm",
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function pickLocalClipMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=h264,opus",
    "video/webm",
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4",
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function captureCanvasPoster(canvas: HTMLCanvasElement | null): string {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return "";
  try {
    const maxW = 480;
    const scale = Math.min(1, maxW / canvas.width);
    const thumb = document.createElement("canvas");
    thumb.width = Math.max(1, Math.round(canvas.width * scale));
    thumb.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = thumb.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL("image/jpeg", 0.78);
  } catch {
    return "";
  }
}

function safeHref(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}

export default function LiveStudio({
  merchItems,
  youtubeChannelUrl,
  instagramProfileUrl,
  focusTick = 0,
}: LiveStudioProps) {
  // Tabs & UI state
  const [activeTab, setActiveTab] = useState<SidebarTab>("destinations");
  const [studioHighlighted, setStudioHighlighted] = useState(false);
  const [notice, setNotice] = useState<{ kind: "info" | "success" | "error"; text: string } | null>(null);
  const [copiedCallback, setCopiedCallback] = useState(false);

  // Device & capture settings
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [selectedAudioId, setSelectedAudioId] = useState<string>("");
  const [resolutionId, setResolutionId] = useState<ResolutionPresetId>("1080p");
  const [fps, setFps] = useState<30 | 60>(30);
  const [aspectMode, setAspectMode] = useState<AspectMode>("16:9");
  const [mirrored, setMirrored] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [actualCaptureLabel, setActualCaptureLabel] = useState<string>("");
  const [cameraSource, setCameraSource] = useState<"local" | "phone" | null>(null);

  // Phone Camera (WebRTC) pairing state
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneStatus, setPhoneStatus] = useState<"waiting" | "connecting" | "connected" | "error">("waiting");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneFacingMode, setPhoneFacingMode] = useState<"environment" | "user">("environment");

  // Audio controls
  const [muted, setMuted] = useState(false);
  const [micGain, setMicGain] = useState(1);
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [echoCancellation, setEchoCancellation] = useState(true);
  const [audioLevel, setAudioLevel] = useState(0);

  // Look, Enhancement & Studio Backdrops
  const [gradeId, setGradeId] = useState<GradePresetId>("golden");
  const [brightness, setBrightness] = useState(105);
  const [contrast, setContrast] = useState(108);
  const [saturation, setSaturation] = useState(118);
  const [proEnhance, setProEnhance] = useState(true);
  const [clarity, setClarity] = useState(35);
  const [lowLightBoost, setLowLightBoost] = useState(10);
  const [backdropMode, setBackdropMode] = useState<BackdropMode>("virtual");
  const [backdropId, setBackdropId] = useState<BackdropPresetId>("obsidian");
  const [customBackdropUrl, setCustomBackdropUrl] = useState<string | null>(null);
  const [backdropBlur, setBackdropBlur] = useState(2);
  const [backdropDim, setBackdropDim] = useState(14);
  const [cutoutTightness, setCutoutTightness] = useState(58);
  const [edgeSoftness, setEdgeSoftness] = useState(38);
  const [aiBgStatus, setAiBgStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [aiBgError, setAiBgError] = useState<string | null>(null);
  const [chromaSensitivity, setChromaSensitivity] = useState(55);
  const [vignette, setVignette] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [showOnAirBug, setShowOnAirBug] = useState(true);
  const [showLowerThird, setShowLowerThird] = useState(true);
  const [lowerThirdTitle, setLowerThirdTitle] = useState("DON AZA-KHEM");
  const [lowerThirdSub, setLowerThirdSub] = useState("Live from Cape Town · Feel the Aura");
  const [showMerchCard, setShowMerchCard] = useState(false);
  const [selectedMerchId, setSelectedMerchId] = useState(merchItems[0]?.id || "");

  // Account & OAuth state
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [connectingProvider, setConnectingProvider] = useState<"youtube" | "instagram" | null>(null);
  const [igLiveMedia, setIgLiveMedia] = useState<InstagramLiveItem[]>([]);
  const [igLiveNote, setIgLiveNote] = useState<string | null>(null);
  const [checkingIgLive, setCheckingIgLive] = useState(false);

  // YouTube Broadcast creation
  const [ytTitle, setYtTitle] = useState("AZA AURA Live — Feel the Aura");
  const [ytPrivacy, setYtPrivacy] = useState<"public" | "unlisted" | "private">("public");
  const [creatingBroadcast, setCreatingBroadcast] = useState(false);
  const [transitioningBroadcast, setTransitioningBroadcast] = useState(false);

  // Stream destination configuration (keys kept ONLY in React memory)
  const [ytEnabled, setYtEnabled] = useState(true);
  const [ytMode, setYtMode] = useState<"linked" | "key">("key");
  const [ytStreamUrl, setYtStreamUrl] = useState("rtmps://a.rtmps.youtube.com/live2");
  const [ytStreamKey, setYtStreamKey] = useState("");
  const [igEnabled, setIgEnabled] = useState(true);
  const [igStreamUrl, setIgStreamUrl] = useState("rtmps://live-upload.instagram.com:443/rtmp/");
  const [igStreamKey, setIgStreamKey] = useState("");

  // Live relay & recording state
  const [isLive, setIsLive] = useState(false);
  const [isStartingLive, setIsStartingLive] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [liveBytesIn, setLiveBytesIn] = useState(0);
  const [platformStatuses, setPlatformStatuses] = useState<PlatformStatus[]>([]);
  const [confirmEndModal, setConfirmEndModal] = useState<"stream" | "yt_broadcast" | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [useCountdown, setUseCountdown] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [clips, setClips] = useState<SavedClipRecord[]>([]);

  // Refs for media pipeline
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const composedStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const merchImgCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const backdropImgCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const chromaCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const segmenterRef = useRef<ImageSegmenter | null>(null);
  const segInputCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const segMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const segPersonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasSegMaskRef = useRef(false);
  const lastSegTsRef = useRef(0);
  const lastSegWallRef = useRef(0);
  const customBackdropInputRef = useRef<HTMLInputElement | null>(null);
  const customBackdropUrlRef = useRef<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const liveRecorderRef = useRef<MediaRecorder | null>(null);
  const localRecorderRef = useRef<MediaRecorder | null>(null);
  const localChunksRef = useRef<Blob[]>([]);
  const countdownTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);
  const recordPosterRef = useRef("");
  const recordAspectRef = useRef<AspectMode>("16:9");
  const recordResolutionRef = useRef("1080p");
  const phoneWsRef = useRef<WebSocket | null>(null);
  const phonePcRef = useRef<RTCPeerConnection | null>(null);
  const phoneStreamRef = useRef<MediaStream | null>(null);
  const phoneAudioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Keep fresh overlay settings in a ref so the 60fps canvas loop never restarts
  const overlayRef = useRef({
    mirrored,
    gradeId,
    brightness,
    contrast,
    saturation,
    proEnhance,
    clarity,
    lowLightBoost,
    backdropMode,
    backdropId,
    customBackdropUrl,
    backdropBlur,
    backdropDim,
    cutoutTightness,
    edgeSoftness,
    chromaSensitivity,
    vignette,
    showWatermark,
    showOnAirBug,
    showLowerThird,
    lowerThirdTitle,
    lowerThirdSub,
    showMerchCard,
    selectedMerchId,
    isLive,
    liveSeconds,
    aspectMode,
    merchItems,
  });
  useEffect(() => {
    overlayRef.current = {
      mirrored,
      gradeId,
      brightness,
      contrast,
      saturation,
      proEnhance,
      clarity,
      lowLightBoost,
      backdropMode,
      backdropId,
      customBackdropUrl,
      backdropBlur,
      backdropDim,
      cutoutTightness,
      edgeSoftness,
      chromaSensitivity,
      vignette,
      showWatermark,
      showOnAirBug,
      showLowerThird,
      lowerThirdTitle,
      lowerThirdSub,
      showMerchCard,
      selectedMerchId,
      isLive,
      liveSeconds,
      aspectMode,
      merchItems,
    };
  }, [
    mirrored,
    gradeId,
    brightness,
    contrast,
    saturation,
    proEnhance,
    clarity,
    lowLightBoost,
    backdropMode,
    backdropId,
    customBackdropUrl,
    backdropBlur,
    backdropDim,
    cutoutTightness,
    edgeSoftness,
    chromaSensitivity,
    vignette,
    showWatermark,
    showOnAirBug,
    showLowerThird,
    lowerThirdTitle,
    lowerThirdSub,
    showMerchCard,
    selectedMerchId,
    isLive,
    liveSeconds,
    aspectMode,
    merchItems,
  ]);

  // Lazily load real-time AI person segmentation when Virtual Green Screen mode is active
  useEffect(() => {
    if (backdropMode !== "virtual" || segmenterRef.current) return;
    let cancelled = false;
    setAiBgStatus("loading");
    setAiBgError(null);
    getOrCreatePersonSegmenter()
      .then((seg) => {
        if (cancelled) return;
        segmenterRef.current = seg;
        setAiBgStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setAiBgStatus("error");
        setAiBgError("Could not load automatic background remover. Try Green Cloth or Studio Frame.");
      });
    return () => {
      cancelled = true;
    };
  }, [backdropMode]);

  useEffect(() => {
    customBackdropUrlRef.current = customBackdropUrl;
  }, [customBackdropUrl]);

  // Preload merch images for crisp zero-flicker canvas overlay rendering
  useEffect(() => {
    for (const item of merchItems) {
      if (!merchImgCacheRef.current[item.id]) {
        const img = new Image();
        img.src = item.image;
        merchImgCacheRef.current[item.id] = img;
      }
    }
  }, [merchItems]);

  // Preload studio backdrop images for instant switching
  useEffect(() => {
    for (const b of STUDIO_BACKDROPS) {
      if (!backdropImgCacheRef.current[b.id]) {
        const img = new Image();
        img.src = b.src;
        backdropImgCacheRef.current[b.id] = img;
      }
    }
  }, []);

  useEffect(() => {
    if (!customBackdropUrl) return;
    const img = new Image();
    img.src = customBackdropUrl;
    backdropImgCacheRef.current.custom = img;
  }, [customBackdropUrl]);

  const targetDimensions = useMemo(() => {
    const preset = RESOLUTION_PRESETS[resolutionId];
    if (aspectMode === "9:16") {
      // Flip dimensions cleanly while keeping Instagram Live crisp (up to 1080x1920)
      const h = Math.min(1920, preset.width);
      const w = Math.round((h * 9) / 16);
      return { width: w % 2 === 0 ? w : w - 1, height: h % 2 === 0 ? h : h - 1, bitrateKbps: Math.min(preset.bitrateKbps, 5500) };
    }
    return { width: preset.width, height: preset.height, bitrateKbps: preset.bitrateKbps };
  }, [resolutionId, aspectMode]);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/status", { credentials: "include" });
      if (!res.ok) return;
      const data = (await res.json()) as AuthStatusResponse;
      setAuthStatus(data);
      if (data.youtube.connected && data.youtube.activeBroadcast?.hasServerKey) {
        setYtMode("linked");
      }
    } catch {
      // Silent retry on next interaction
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (!focusTick) return;
    setStudioHighlighted(true);
    const id = window.setTimeout(() => setStudioHighlighted(false), 1600);
    return () => window.clearTimeout(id);
  }, [focusTick]);

  // Update mute/gain smoothly without restarting camera
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        muted ? 0 : micGain,
        audioCtxRef.current.currentTime,
        0.04,
      );
    }
  }, [muted, micGain]);

  // Stop polling helper
  const stopOAuthPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  // OAuth postMessage listener with strict same-origin validation
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
        stopOAuthPolling();
        popupRef.current = null;
        const provider = event.data?.provider as "youtube" | "instagram" | null;
        setConnectingProvider(null);
        setNotice({
          kind: "success",
          text:
            provider === "youtube"
              ? "YouTube channel connected. You can now create a live broadcast directly from this studio."
              : "Instagram account connected.",
        });
        fetchAuthStatus();
      } else if (event.data?.type === "OAUTH_AUTH_ERROR") {
        stopOAuthPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        setNotice({
          kind: "error",
          text: String(event.data?.error || "Account connection failed. Please try again."),
        });
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      stopOAuthPolling();
    };
  }, [fetchAuthStatus]);

  const handleConnectAccount = async (provider: "youtube" | "instagram") => {
    setNotice(null);
    setConnectingProvider(provider);
    try {
      const endpoint = provider === "youtube" ? "/api/auth/youtube/url" : "/api/auth/instagram/url";
      const res = await fetch(endpoint, { credentials: "include" });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setConnectingProvider(null);
        setNotice({
          kind: "error",
          text: data.error || `Could not start ${provider} sign-in.`,
        });
        return;
      }

      const popup = window.open(data.url, "oauth_popup", "width=600,height=720");
      if (!popup) {
        setConnectingProvider(null);
        setNotice({
          kind: "error",
          text: "Pop-ups were blocked by your browser. Allow pop-ups for this site and try again.",
        });
        return;
      }
      popupRef.current = popup;
      stopOAuthPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopOAuthPolling();
        popupRef.current = null;
        setConnectingProvider(null);
        await fetchAuthStatus();
      }, 500);
    } catch {
      setConnectingProvider(null);
      setNotice({ kind: "error", text: "Unable to connect right now. Check your network and try again." });
    }
  };

  const handleDisconnectAccount = async (provider: "youtube" | "instagram") => {
    try {
      const res = await fetch("/api/auth/disconnect", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      if (res.ok) {
        if (provider === "youtube") {
          setYtMode("key");
        } else {
          setIgLiveMedia([]);
          setIgLiveNote(null);
        }
        setNotice({
          kind: "info",
          text: `Disconnected ${provider === "youtube" ? "YouTube" : "Instagram"}.`,
        });
        await fetchAuthStatus();
      }
    } catch {
      setNotice({ kind: "error", text: "Could not disconnect account." });
    }
  };

  const handleCreateYouTubeBroadcast = async () => {
    setNotice(null);
    setCreatingBroadcast(true);
    try {
      const res = await fetch("/api/youtube/broadcast", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: ytTitle, privacyStatus: ytPrivacy }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; broadcast?: ActiveBroadcastMeta };
      if (!res.ok || !data.broadcast) {
        setNotice({ kind: "error", text: data.error || "Could not create YouTube broadcast." });
        return;
      }
      setYtMode("linked");
      setYtEnabled(true);
      setNotice({
        kind: "success",
        text: `YouTube broadcast "${data.broadcast.title}" created and linked directly to your camera.`,
      });
      await fetchAuthStatus();
    } catch {
      setNotice({ kind: "error", text: "Network error while creating YouTube broadcast." });
    } finally {
      setCreatingBroadcast(false);
    }
  };

  const handleTransitionYouTubeBroadcast = async (status: "testing" | "live" | "complete") => {
    setTransitioningBroadcast(true);
    setNotice(null);
    try {
      const res = await fetch("/api/youtube/broadcast/transition", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; lifeCycleStatus?: string };
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Could not update YouTube broadcast status." });
        return;
      }
      setNotice({ kind: "success", text: `YouTube broadcast status updated to ${data.lifeCycleStatus || status}.` });
      await fetchAuthStatus();
    } catch {
      setNotice({ kind: "error", text: "Could not reach YouTube API." });
    } finally {
      setTransitioningBroadcast(false);
      setConfirmEndModal(null);
    }
  };

  const handleCheckIgLive = async () => {
    setCheckingIgLive(true);
    setIgLiveNote(null);
    try {
      const res = await fetch("/api/instagram/live-media", { credentials: "include" });
      const data = (await res.json().catch(() => ({}))) as {
        liveMedia?: InstagramLiveItem[];
        note?: string;
        error?: string;
      };
      if (!res.ok) {
        setNotice({ kind: "error", text: data.error || "Could not check Instagram Live status." });
        return;
      }
      setIgLiveMedia(data.liveMedia || []);
      setIgLiveNote(data.note || (data.liveMedia?.length ? null : "No active Instagram Live session detected right now."));
    } catch {
      setNotice({ kind: "error", text: "Network error checking Instagram Live." });
    } finally {
      setCheckingIgLive(false);
    }
  };

  // Enumerate cameras & mics
  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter((d) => d.kind === "videoinput");
    const mics = devices.filter((d) => d.kind === "audioinput");
    setVideoDevices(cams);
    setAudioDevices(mics);
    setSelectedVideoId((prev) => prev || cams[0]?.deviceId || "");
    setSelectedAudioId((prev) => prev || mics[0]?.deviceId || "");
  }, []);

  const disconnectPhoneCam = useCallback((resetNotice = true) => {
    if (phonePcRef.current) {
      phonePcRef.current.ontrack = null;
      phonePcRef.current.onicecandidate = null;
      phonePcRef.current.onconnectionstatechange = null;
      phonePcRef.current.close();
      phonePcRef.current = null;
    }
    if (phoneWsRef.current) {
      try {
        phoneWsRef.current.close();
      } catch {
        // ignore
      }
      phoneWsRef.current = null;
    }
    if (phoneStreamRef.current) {
      phoneStreamRef.current.getTracks().forEach((t) => t.stop());
      phoneStreamRef.current = null;
    }
    phoneAudioSourceRef.current = null;
    setPhoneStatus("waiting");
    setPhoneError(null);
    setCameraSource((prev) => (prev === "phone" ? null : prev));
    if (resetNotice) {
      setNotice({ kind: "info", text: "Phone camera disconnected." });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (phonePcRef.current) {
      phonePcRef.current.ontrack = null;
      phonePcRef.current.onicecandidate = null;
      phonePcRef.current.onconnectionstatechange = null;
      phonePcRef.current.close();
      phonePcRef.current = null;
    }
    if (phoneWsRef.current) {
      try {
        phoneWsRef.current.close();
      } catch {
        // ignore
      }
      phoneWsRef.current = null;
    }
    phoneStreamRef.current = null;
    phoneAudioSourceRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
      gainNodeRef.current = null;
      analyserRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
    composedStreamRef.current = null;
    setCameraActive(false);
    setCameraSource(null);
    setPhoneStatus("waiting");
    setAudioLevel(0);
    setActualCaptureLabel("");
  }, []);

  // Draw composed broadcast frame on canvas with high-quality scaling, enhancement & backdrops
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const st = overlayRef.current;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = cw / (st.aspectMode === "9:16" ? 720 : 1280);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Clear obsidian canvas
    ctx.fillStyle = "#080604";
    ctx.fillRect(0, 0, cw, ch);

    const drawCoverImage = (img: HTMLImageElement, blurPx: number, dimPct: number) => {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (iw <= 0 || ih <= 0) return;
      const imgRatio = iw / ih;
      const cRatio = cw / ch;
      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;
      if (imgRatio > cRatio) {
        sw = ih * cRatio;
        sx = (iw - sw) / 2;
      } else {
        sh = iw / cRatio;
        sy = (ih - sh) / 2;
      }
      ctx.save();
      if (blurPx > 0) {
        ctx.filter = `blur(${(blurPx * scale).toFixed(1)}px)`;
        // Slight overscan hides blurred edges
        const pad = blurPx * 3 * scale;
        ctx.drawImage(img, sx, sy, sw, sh, -pad, -pad, cw + pad * 2, ch + pad * 2);
      } else {
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      }
      ctx.restore();
      if (dimPct > 0) {
        ctx.fillStyle = `rgba(6,4,3,${Math.min(0.85, dimPct / 100)})`;
        ctx.fillRect(0, 0, cw, ch);
      }
    };

    const backdropImg = backdropImgCacheRef.current[st.backdropId];
    const hasReadyBackdrop = Boolean(backdropImg && backdropImg.complete && backdropImg.naturalWidth > 0);
    if (st.backdropMode !== "off" && hasReadyBackdrop && backdropImg) {
      drawCoverImage(backdropImg, st.backdropBlur, st.backdropDim);
    }

    // Build enhanced camera CSS filter
    const presetSepia = GRADE_PRESETS[st.gradeId].sepia;
    const enhanceBright = st.lowLightBoost * 0.45 + (st.proEnhance ? 4 : 0);
    const enhanceContrast = (st.clarity * 0.22) + (st.proEnhance ? 6 : 0);
    const enhanceSat = st.proEnhance ? 5 : 0;
    const cameraFilter = `brightness(${Math.round(st.brightness + enhanceBright)}%) contrast(${Math.round(st.contrast + enhanceContrast)}%) saturate(${Math.round(st.saturation + enhanceSat)}%) sepia(${presetSepia}%)`;

    // Draw live video according to selected backdrop mode
    const hasVideo = Boolean(video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0);
    if (hasVideo && video && st.backdropMode !== "standby") {
      const vw = video.videoWidth;
      const vh = video.videoHeight;

      const drawVideoInRect = (dx: number, dy: number, dw: number, dh: number) => {
        const videoRatio = vw / vh;
        const rectRatio = dw / dh;
        let sx = 0;
        let sy = 0;
        let sw = vw;
        let sh = vh;
        if (videoRatio > rectRatio) {
          sw = vh * rectRatio;
          sx = (vw - sw) / 2;
        } else {
          sh = vw / rectRatio;
          sy = (vh - sh) / 2;
        }
        ctx.save();
        ctx.filter = cameraFilter;
        if (st.mirrored) {
          ctx.translate(dx + dw, dy);
          ctx.scale(-1, 1);
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, dw, dh);
        } else {
          ctx.drawImage(video, sx, sy, sw, sh, dx, dy, dw, dh);
        }
        ctx.restore();
      };

      if (st.backdropMode === "frame" && hasReadyBackdrop) {
        // Framed gold-bordered presenter window over crisp luxury backdrop
        const frameW = Math.round(cw * (st.aspectMode === "9:16" ? 0.88 : 0.78));
        const frameH = Math.round(ch * (st.aspectMode === "9:16" ? 0.72 : 0.78));
        const fx = Math.round((cw - frameW) / 2);
        const fy = Math.round((ch - frameH) / 2 - 8 * scale);
        const radius = Math.round(24 * scale);

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.68)";
        ctx.shadowBlur = 36 * scale;
        ctx.shadowOffsetY = 14 * scale;
        ctx.fillStyle = "#080604";
        ctx.beginPath();
        ctx.roundRect(fx, fy, frameW, frameH, radius);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(fx, fy, frameW, frameH, radius);
        ctx.clip();
        drawVideoInRect(fx, fy, frameW, frameH);
        ctx.restore();

        // Crisp brushed gold bezel
        ctx.save();
        ctx.strokeStyle = "rgba(227,185,89,0.75)";
        ctx.lineWidth = Math.max(2, 2.5 * scale);
        ctx.beginPath();
        ctx.roundRect(fx, fy, frameW, frameH, radius);
        ctx.stroke();
        ctx.restore();
      } else if (st.backdropMode === "virtual" && hasReadyBackdrop) {
        // Real-time AI person cutout — completely hides real room/environment with NO green cloth needed
        const seg = segmenterRef.current;
        if (seg) {
          if (!segInputCanvasRef.current) segInputCanvasRef.current = document.createElement("canvas");
          if (!segMaskCanvasRef.current) segMaskCanvasRef.current = document.createElement("canvas");
          if (!segPersonCanvasRef.current) segPersonCanvasRef.current = document.createElement("canvas");

          const videoRatio = vw / vh;
          const cRatio = cw / ch;
          let sx = 0;
          let sy = 0;
          let sw = vw;
          let sh = vh;
          if (videoRatio > cRatio) {
            sw = vh * cRatio;
            sx = (vw - sw) / 2;
          } else {
            sh = vw / cRatio;
            sy = (vh - sh) / 2;
          }

          // Update alpha mask up to ~30fps (cached between frames for silky smooth output)
          const nowWall = performance.now();
          if (!hasSegMaskRef.current || nowWall - lastSegWallRef.current >= 32) {
            const safeTs = Math.max(lastSegTsRef.current + 1, Math.round(nowWall));
            lastSegTsRef.current = safeTs;
            lastSegWallRef.current = nowWall;
            try {
              const updated = updatePersonAlphaMask(
                seg,
                video,
                safeTs,
                segMaskCanvasRef.current,
                st.cutoutTightness,
                st.edgeSoftness,
                st.mirrored,
                { sx, sy, sw, sh },
                segInputCanvasRef.current,
              );
              if (updated) hasSegMaskRef.current = true;
            } catch {
              // keep last valid mask if a single frame fails
            }
          }

          if (hasSegMaskRef.current && segMaskCanvasRef.current && segPersonCanvasRef.current) {
            const personCanvas = segPersonCanvasRef.current;
            if (personCanvas.width !== cw || personCanvas.height !== ch) {
              personCanvas.width = cw;
              personCanvas.height = ch;
            }
            const pctx = personCanvas.getContext("2d");
            if (pctx) {
              pctx.save();
              pctx.clearRect(0, 0, cw, ch);
              pctx.imageSmoothingEnabled = true;
              pctx.imageSmoothingQuality = "high";
              pctx.filter = cameraFilter;
              if (st.mirrored) {
                pctx.translate(cw, 0);
                pctx.scale(-1, 1);
              }
              pctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
              pctx.restore();

              // Apply smooth feathered person mask so background is 100% hidden
              pctx.save();
              pctx.globalCompositeOperation = "destination-in";
              const featherPx = Math.max(0.5, (st.edgeSoftness / 100) * 3.5 * scale);
              pctx.filter = `blur(${featherPx.toFixed(1)}px)`;
              pctx.drawImage(segMaskCanvasRef.current, 0, 0, cw, ch);
              pctx.restore();

              ctx.drawImage(personCanvas, 0, 0, cw, ch);
            }
          }
        }
        // While the AI model is still loading, keep the real room hidden behind the backdrop
      } else if (st.backdropMode === "chroma" && hasReadyBackdrop) {
        // Fast real-time green screen keying on an offscreen buffer
        if (!chromaCanvasRef.current) {
          chromaCanvasRef.current = document.createElement("canvas");
        }
        const off = chromaCanvasRef.current;
        const kw = Math.min(640, cw);
        const kh = Math.max(1, Math.round((kw * ch) / cw));
        if (off.width !== kw || off.height !== kh) {
          off.width = kw;
          off.height = kh;
        }
        const octx = off.getContext("2d", { willReadFrequently: true });
        if (octx) {
          const videoRatio = vw / vh;
          const cRatio = kw / kh;
          let sx = 0;
          let sy = 0;
          let sw = vw;
          let sh = vh;
          if (videoRatio > cRatio) {
            sw = vh * cRatio;
            sx = (vw - sw) / 2;
          } else {
            sh = vw / cRatio;
            sy = (vh - sh) / 2;
          }
          octx.save();
          octx.clearRect(0, 0, kw, kh);
          octx.filter = cameraFilter;
          if (st.mirrored) {
            octx.translate(kw, 0);
            octx.scale(-1, 1);
          }
          octx.drawImage(video, sx, sy, sw, sh, 0, 0, kw, kh);
          octx.restore();

          const imgData = octx.getImageData(0, 0, kw, kh);
          const data = imgData.data;
          const threshold = 22 + st.chromaSensitivity * 0.9;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const greenness = g - Math.max(r, b);
            if (g > 60 && greenness > threshold) {
              data[i + 3] = 0;
            } else if (g > 55 && greenness > threshold - 18) {
              const alphaFactor = Math.max(0, Math.min(1, (threshold - greenness) / 18));
              data[i + 3] = Math.round(data[i + 3] * alphaFactor);
            }
          }
          octx.putImageData(imgData, 0, 0);
          ctx.drawImage(off, 0, 0, cw, ch);
        }
      } else {
        drawVideoInRect(0, 0, cw, ch);
      }
    }

    // Subtle cinema vignette & warm studio rim highlight
    if (st.proEnhance) {
      const keyGrad = ctx.createRadialGradient(cw * 0.5, ch * 0.25, cw * 0.08, cw * 0.5, ch * 0.45, Math.max(cw, ch) * 0.72);
      keyGrad.addColorStop(0, "rgba(255,228,175,0.06)");
      keyGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = keyGrad;
      ctx.fillRect(0, 0, cw, ch);
    }

    if (st.vignette) {
      const grad = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.36, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(8,6,4,0.48)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    }

    // Top-left: ON AIR / READY bug
    if (st.showOnAirBug) {
      const pad = 26 * scale;
      const badgeH = 38 * scale;
      const text = st.isLive ? `LIVE · ${formatClock(st.liveSeconds)}` : "STUDIO READY";
      ctx.save();
      ctx.font = `800 ${Math.round(15 * scale)}px Archivo, system-ui, sans-serif`;
      const tw = ctx.measureText(text).width;
      const bw = tw + 46 * scale;
      ctx.fillStyle = st.isLive ? "rgba(185,28,28,0.92)" : "rgba(12,9,6,0.78)";
      ctx.beginPath();
      ctx.roundRect(pad, pad, bw, badgeH, 999);
      ctx.fill();
      ctx.strokeStyle = st.isLive ? "rgba(255,120,120,0.45)" : "rgba(227,185,89,0.5)";
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      ctx.stroke();

      ctx.fillStyle = st.isLive ? "#ffffff" : "#e3b959";
      ctx.beginPath();
      ctx.arc(pad + 19 * scale, pad + badgeH / 2, 5.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      ctx.fillText(text, pad + 32 * scale, pad + badgeH / 2 + 1 * scale);
      ctx.restore();
    }

    // Top-right: AZA AURA gold watermark
    if (st.showWatermark) {
      const pad = 26 * scale;
      ctx.save();
      ctx.font = `900 ${Math.round(24 * scale)}px Archivo, system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 12 * scale;
      ctx.fillStyle = "#f6edda";
      ctx.fillText("AZA", cw - pad - ctx.measureText(" AURA").width, pad);
      ctx.fillStyle = "#e3b959";
      ctx.fillText("AURA", cw - pad, pad);
      ctx.font = `600 ${Math.round(10 * scale)}px "Space Grotesk", system-ui, sans-serif`;
      ctx.fillStyle = "rgba(246,237,218,0.85)";
      ctx.fillText("CAPE TOWN TO THE WORLD", cw - pad, pad + 26 * scale);
      ctx.restore();
    }

    // Bottom-left: Lower-third banner
    if (st.showLowerThird && (st.lowerThirdTitle.trim() || st.lowerThirdSub.trim())) {
      const pad = 26 * scale;
      const boxW = Math.min(cw - pad * 2, (st.aspectMode === "9:16" ? 560 : 520) * scale);
      const boxH = 74 * scale;
      const bx = pad;
      const by = ch - pad - boxH - (st.aspectMode === "9:16" && st.showMerchCard ? 124 * scale : 0);

      ctx.save();
      ctx.fillStyle = "rgba(10,8,6,0.82)";
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 14 * scale);
      ctx.fill();
      ctx.fillStyle = "#e3b959";
      ctx.beginPath();
      ctx.roundRect(bx, by, 6 * scale, boxH, [14 * scale, 0, 0, 14 * scale]);
      ctx.fill();

      ctx.textBaseline = "top";
      ctx.fillStyle = "#f6edda";
      ctx.font = `900 ${Math.round(22 * scale)}px Archivo, system-ui, sans-serif`;
      ctx.fillText(st.lowerThirdTitle.trim().slice(0, 36), bx + 20 * scale, by + 13 * scale);

      ctx.fillStyle = "#e3b959";
      ctx.font = `600 ${Math.round(13.5 * scale)}px "Space Grotesk", system-ui, sans-serif`;
      ctx.fillText(st.lowerThirdSub.trim().slice(0, 56), bx + 20 * scale, by + 44 * scale);
      ctx.restore();
    }

    // Merch Drop Spotlight overlay
    if (st.showMerchCard) {
      const item = st.merchItems.find((m) => m.id === st.selectedMerchId) || st.merchItems[0];
      if (item) {
        const pad = 26 * scale;
        const cardW = (st.aspectMode === "9:16" ? 420 : 350) * scale;
        const cardH = 104 * scale;
        const cx = st.aspectMode === "9:16" ? pad : cw - pad - cardW;
        const cy = ch - pad - cardH;

        ctx.save();
        ctx.fillStyle = "rgba(14,11,8,0.88)";
        ctx.beginPath();
        ctx.roundRect(cx, cy, cardW, cardH, 16 * scale);
        ctx.fill();
        ctx.strokeStyle = "rgba(227,185,89,0.6)";
        ctx.lineWidth = Math.max(1, 1.5 * scale);
        ctx.stroke();

        const thumbSize = 80 * scale;
        const img = merchImgCacheRef.current[item.id];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(cx + 12 * scale, cy + 12 * scale, thumbSize, thumbSize, 10 * scale);
          ctx.clip();
          ctx.drawImage(img, cx + 12 * scale, cy + 12 * scale, thumbSize, thumbSize);
          ctx.restore();
        }

        const tx = cx + 106 * scale;
        ctx.fillStyle = "#e3b959";
        ctx.font = `700 ${Math.round(10.5 * scale)}px Archivo, system-ui, sans-serif`;
        ctx.fillText("SHOP THIS DROP", tx, cy + 17 * scale);

        ctx.fillStyle = "#f6edda";
        ctx.font = `800 ${Math.round(14.5 * scale)}px "Space Grotesk", system-ui, sans-serif`;
        const shortName = item.name.length > 26 ? `${item.name.slice(0, 25)}…` : item.name;
        ctx.fillText(shortName, tx, cy + 36 * scale);

        ctx.fillStyle = "#e3b959";
        ctx.font = `900 ${Math.round(18 * scale)}px Archivo, system-ui, sans-serif`;
        ctx.fillText(formatRand(item.price), tx, cy + 62 * scale);

        ctx.fillStyle = "rgba(246,237,218,0.72)";
        ctx.font = `500 ${Math.round(10 * scale)}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillText("DM @aza_khem2026", tx + 78 * scale, cy + 68 * scale);
        ctx.restore();
      }
    }

    // Update live audio VU meter
    if (analyserRef.current) {
      const buf = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      setAudioLevel(Math.min(100, Math.round(rms * 260)));
    }

    rafRef.current = requestAnimationFrame(drawFrame);
  }, []);

  // Keep canvas internal resolution aligned with selected preset
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = targetDimensions.width;
    canvas.height = targetDimensions.height;
  }, [targetDimensions]);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Your browser does not support camera streaming.");
      return;
    }
    setCameraLoading(true);
    setCameraError(null);
    stopCamera();

    const preset = RESOLUTION_PRESETS[resolutionId];
    const videoConstraints: MediaTrackConstraints = {
      ...(selectedVideoId ? { deviceId: { ideal: selectedVideoId } } : {}),
      width: { ideal: preset.width },
      height: { ideal: preset.height },
      frameRate: { ideal: fps },
    };
    const audioConstraints: MediaTrackConstraints = {
      ...(selectedAudioId ? { deviceId: { ideal: selectedAudioId } } : {}),
      echoCancellation,
      noiseSuppression,
      autoGainControl: true,
    };

    try {
      let stream: MediaStream;
      let micFallbackUsed = false;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: audioConstraints,
        });
      } catch (firstErr) {
        const name = firstErr instanceof Error ? firstErr.name : "";
        if (name === "NotAllowedError" || name === "SecurityError") {
          throw firstErr;
        }
        // Retry with basic relaxed video + audio constraints (handles stale deviceId / resolution mismatch)
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
          setSelectedVideoId("");
          setSelectedAudioId("");
        } catch (secondErr) {
          const secondName = secondErr instanceof Error ? secondErr.name : "";
          if (secondName === "NotAllowedError" || secondName === "SecurityError") {
            throw secondErr;
          }
          // Retry video-only in case this device has a camera without a microphone
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          micFallbackUsed = true;
          setSelectedVideoId("");
          setSelectedAudioId("");
        }
      }

      mediaStreamRef.current = stream;

      const vTrack = stream.getVideoTracks()[0];
      if (vTrack && typeof vTrack.applyConstraints === "function") {
        // Ask hardware camera for continuous focus, exposure & white balance when supported
        vTrack
          .applyConstraints({
            advanced: [
              { focusMode: "continuous" } as MediaTrackConstraintSet,
              { exposureMode: "continuous" } as MediaTrackConstraintSet,
              { whiteBalanceMode: "continuous" } as MediaTrackConstraintSet,
            ],
          })
          .catch(() => undefined);
      }
      const settings = vTrack?.getSettings();
      if (settings?.width && settings?.height) {
        setActualCaptureLabel(
          `${settings.width}×${settings.height}${settings.frameRate ? ` · ${Math.round(settings.frameRate)} fps` : ""}`,
        );
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }

      // Build Web Audio pipeline + silent keep-alive bed so RTMP/MP4 always has continuous audio
      let audioCtx: AudioContext;
      try {
        audioCtx = new AudioContext({ sampleRate: 44100 });
      } catch {
        audioCtx = new AudioContext();
      }
      const dest = audioCtx.createMediaStreamDestination();
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = muted ? 0 : micGain;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      if (stream.getAudioTracks().length > 0) {
        const micSource = audioCtx.createMediaStreamSource(stream);
        micSource.connect(gainNode);
        gainNode.connect(analyser);
        gainNode.connect(dest);
      }

      // Silent keep-alive prevents FFmpeg/RTMP drops when mic is muted or missing
      const silentBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
      const keepAlive = audioCtx.createBufferSource();
      keepAlive.buffer = silentBuffer;
      keepAlive.loop = true;
      keepAlive.connect(dest);
      keepAlive.start();

      audioCtxRef.current = audioCtx;
      gainNodeRef.current = gainNode;
      analyserRef.current = analyser;

      // Combine canvas video + processed audio into single broadcast stream
      if (canvasRef.current) {
        canvasRef.current.width = targetDimensions.width;
        canvasRef.current.height = targetDimensions.height;
        const canvasStream = canvasRef.current.captureStream(fps);
        const mixed = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...dest.stream.getAudioTracks(),
        ]);
        composedStreamRef.current = mixed;
      }

      setCameraActive(true);
      setCameraSource("local");
      await refreshDevices();
      if (micFallbackUsed) {
        setNotice({
          kind: "info",
          text: "Camera started without a microphone. Connect a mic if you want voice audio in your recording.",
        });
      }
      rafRef.current = requestAnimationFrame(drawFrame);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      const msg =
        name === "NotAllowedError" || name === "SecurityError"
          ? "Camera or microphone permission was denied. Allow access in your browser address bar and retry."
          : name === "NotFoundError" || name === "DevicesNotFoundError"
            ? "No camera was found on this device. Connect a webcam, or click Connect Phone Camera below to stream crisp HD/4K video straight from your phone."
            : name === "NotReadableError" || name === "TrackStartError"
              ? "Your camera is currently busy in another app or tab. Close it there and try again."
              : err instanceof Error
                ? err.message
                : "Could not access your camera.";
      setCameraError(msg);
      stopCamera();
    } finally {
      setCameraLoading(false);
    }
  }, [
    resolutionId,
    selectedVideoId,
    selectedAudioId,
    fps,
    echoCancellation,
    noiseSuppression,
    muted,
    micGain,
    targetDimensions,
    stopCamera,
    refreshDevices,
    drawFrame,
  ]);

  // Attach incoming WebRTC phone MediaStream into the same broadcast canvas + audio pipeline
  const attachPhoneStream = useCallback(
    async (stream: MediaStream) => {
      // Stop any previous local webcam without killing our active phone WS/PC
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
        gainNodeRef.current = null;
        analyserRef.current = null;
        phoneAudioSourceRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }

      let audioCtx: AudioContext;
      try {
        audioCtx = new AudioContext({ sampleRate: 44100 });
      } catch {
        audioCtx = new AudioContext();
      }
      const dest = audioCtx.createMediaStreamDestination();
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = muted ? 0 : micGain;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      if (stream.getAudioTracks().length > 0) {
        const src = audioCtx.createMediaStreamSource(stream);
        src.connect(gainNode);
        gainNode.connect(analyser);
        gainNode.connect(dest);
        phoneAudioSourceRef.current = src;
      }

      const silentBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
      const keepAlive = audioCtx.createBufferSource();
      keepAlive.buffer = silentBuffer;
      keepAlive.loop = true;
      keepAlive.connect(dest);
      keepAlive.start();

      audioCtxRef.current = audioCtx;
      gainNodeRef.current = gainNode;
      analyserRef.current = analyser;

      if (canvasRef.current) {
        canvasRef.current.width = targetDimensions.width;
        canvasRef.current.height = targetDimensions.height;
        const canvasStream = canvasRef.current.captureStream(fps);
        composedStreamRef.current = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...dest.stream.getAudioTracks(),
        ]);
      }

      setCameraError(null);
      setCameraActive(true);
      setCameraSource("phone");
      setPhoneStatus("connected");
      setNotice({
        kind: "success",
        text: "Phone camera connected! You can now record or go live with your phone's crisp lens.",
      });
      rafRef.current = requestAnimationFrame(drawFrame);
    },
    [drawFrame, fps, micGain, muted, targetDimensions],
  );

  const generatePairingCode = () => {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    const arr = new Uint8Array(6);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(arr);
      for (let i = 0; i < 6; i++) out += alphabet[arr[i] % alphabet.length];
    } else {
      for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  };

  const startPhoneCamHostSession = useCallback(
    (code: string) => {
      disconnectPhoneCam(false);
      setPhoneCode(code);
      setPhoneStatus("waiting");
      setPhoneError(null);

      const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/phone-cam`);
      phoneWsRef.current = ws;

      const setupHostPeer = () => {
        if (phonePcRef.current) {
          phonePcRef.current.close();
          phonePcRef.current = null;
        }
        const pc = new RTCPeerConnection({
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
          ],
        });
        phonePcRef.current = pc;
        const incomingStream = new MediaStream();
        phoneStreamRef.current = incomingStream;

        pc.ontrack = (ev) => {
          if (!incomingStream.getTrackById(ev.track.id)) {
            incomingStream.addTrack(ev.track);
          }
          if (ev.track.kind === "video") {
            void attachPhoneStream(incomingStream);
          } else if (
            ev.track.kind === "audio" &&
            audioCtxRef.current &&
            gainNodeRef.current &&
            !phoneAudioSourceRef.current
          ) {
            try {
              const src = audioCtxRef.current.createMediaStreamSource(new MediaStream([ev.track]));
              src.connect(gainNodeRef.current);
              phoneAudioSourceRef.current = src;
            } catch {
              // ignore if audio context closed
            }
          }
        };

        pc.onicecandidate = (ev) => {
          if (ev.candidate && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ice", candidate: ev.candidate }));
          }
        };

        pc.onconnectionstatechange = () => {
          if (pc.connectionState === "connecting") {
            setPhoneStatus("connecting");
          } else if (pc.connectionState === "connected") {
            setPhoneStatus("connected");
          } else if (pc.connectionState === "failed") {
            setPhoneStatus("error");
            setPhoneError("Direct video connection failed. Try again on the same Wi-Fi network.");
          } else if (pc.connectionState === "disconnected") {
            setPhoneStatus("waiting");
          }
        };

        return pc;
      };

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "join", code, role: "host" }));
      };

      ws.onmessage = async (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
          if (msg["type"] === "peer-joined" && msg["role"] === "phone") {
            setPhoneStatus("connecting");
          } else if (msg["type"] === "peer-left" && msg["role"] === "phone") {
            setPhoneStatus("waiting");
            setCameraSource((prev) => {
              if (prev === "phone") {
                if (rafRef.current !== null) {
                  cancelAnimationFrame(rafRef.current);
                  rafRef.current = null;
                }
                setCameraActive(false);
                setActualCaptureLabel("");
                setNotice({ kind: "info", text: "Phone camera disconnected." });
                return null;
              }
              return prev;
            });
          } else if (msg["type"] === "offer" && msg["sdp"]) {
            setPhoneStatus("connecting");
            const pc = setupHostPeer();
            await pc.setRemoteDescription(new RTCSessionDescription(msg["sdp"] as RTCSessionDescriptionInit));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "answer", sdp: pc.localDescription }));
            }
          } else if (msg["type"] === "ice" && msg["candidate"] && phonePcRef.current) {
            await phonePcRef.current
              .addIceCandidate(new RTCIceCandidate(msg["candidate"] as RTCIceCandidateInit))
              .catch(() => undefined);
          } else if (msg["type"] === "phone-meta") {
            const facing = msg["facingMode"] === "user" ? "user" : "environment";
            setPhoneFacingMode(facing);
            if (facing === "environment") {
              setMirrored(false);
            } else {
              setMirrored(true);
            }
            if (typeof msg["captureLabel"] === "string" && msg["captureLabel"]) {
              setActualCaptureLabel(`Phone · ${msg["captureLabel"]}`);
            } else {
              setActualCaptureLabel(`Phone · ${facing === "environment" ? "Rear" : "Front"}`);
            }
          } else if (msg["type"] === "error") {
            setPhoneStatus("error");
            setPhoneError(String(msg["error"] || "Pairing error."));
          }
        } catch {
          // ignore malformed message
        }
      };

      ws.onerror = () => {
        setPhoneStatus("error");
        setPhoneError("Could not reach the phone pairing server.");
      };
    },
    [attachPhoneStream, disconnectPhoneCam],
  );

  const openPhoneCamModal = useCallback(() => {
    setPhoneModalOpen(true);
    if (!phoneWsRef.current || phoneWsRef.current.readyState !== WebSocket.OPEN) {
      const code = phoneCode || generatePairingCode();
      startPhoneCamHostSession(code);
    }
  }, [phoneCode, startPhoneCamHostSession]);

  const flipRemotePhoneCamera = () => {
    if (phoneWsRef.current && phoneWsRef.current.readyState === WebSocket.OPEN) {
      phoneWsRef.current.send(JSON.stringify({ type: "flip-camera" }));
    }
  };

  const phoneCamOrigin = useMemo(() => {
    if (authStatus?.callbackUrl) {
      try {
        return new URL(authStatus.callbackUrl).origin;
      } catch {
        // fallback below
      }
    }
    return typeof window !== "undefined" ? window.location.origin : "";
  }, [authStatus?.callbackUrl]);

  const phoneCamLink = phoneCode ? `${phoneCamOrigin}/?phonecam=${phoneCode}` : "";

  // Load locally saved clips on mount
  useEffect(() => {
    let active = true;
    listSavedClips()
      .then((items) => {
        if (active) setClips(items);
      })
      .catch(() => {
        // IndexedDB may be unavailable in restricted private browsing modes
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    recordSecondsRef.current = recordSeconds;
  }, [recordSeconds]);

  // Clean up only on actual component unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
      }
      try {
        liveRecorderRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        localRecorderRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        wsRef.current?.close();
      } catch {
        // ignore
      }
      if (customBackdropUrlRef.current) {
        URL.revokeObjectURL(customBackdropUrlRef.current);
      }
    };
  }, [stopCamera]);

  // Timers
  useEffect(() => {
    if (!isLive) {
      setLiveSeconds(0);
      return;
    }
    const id = window.setInterval(() => setLiveSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isLive]);

  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    if (isRecordingPaused) return;
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording, isRecordingPaused]);

  // Apply color grade preset
  const applyGrade = (id: GradePresetId) => {
    setGradeId(id);
    const p = GRADE_PRESETS[id];
    setBrightness(p.brightness);
    setContrast(p.contrast);
    setSaturation(p.saturate);
  };

  // High-res PNG snapshot from canvas
  const handleSnapshot = () => {
    if (!canvasRef.current || !cameraActive) return;
    const url = canvasRef.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `aza-aura-shot-${Date.now()}.png`;
    a.click();
    setNotice({ kind: "success", text: "Saved high-res studio snapshot." });
  };

  const cancelCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
  }, []);

  // Begin local high-bitrate recording persisted to IndexedDB
  const beginRecording = useCallback(() => {
    const stream = composedStreamRef.current;
    if (!stream) {
      setNotice({ kind: "error", text: "Start your camera before recording." });
      return;
    }
    localChunksRef.current = [];
    const mimeType = pickLocalClipMimeType();
    const capturedAspect = aspectMode;
    const capturedResolution = RESOLUTION_PRESETS[resolutionId].shortLabel;
    recordPosterRef.current = captureCanvasPoster(canvasRef.current);
    recordAspectRef.current = capturedAspect;
    recordResolutionRef.current = capturedResolution;
    recordSecondsRef.current = 0;

    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: targetDimensions.bitrateKbps * 1000,
        audioBitsPerSecond: 128_000,
      });
    } catch {
      rec = new MediaRecorder(stream);
    }

    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) localChunksRef.current.push(ev.data);
    };
    rec.onstop = () => {
      const effectiveMime = rec.mimeType || mimeType || "video/webm";
      const blob = new Blob(localChunksRef.current, { type: effectiveMime });
      const durationSec = Math.max(1, recordSecondsRef.current);
      setIsRecording(false);
      setIsRecordingPaused(false);
      if (blob.size === 0) {
        setNotice({ kind: "error", text: "Recording was empty. Please try again." });
        return;
      }

      const now = new Date();
      const stamp = now.toLocaleString("en-ZA", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      const clip: SavedClipRecord = {
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `clip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: `AZA AURA ${recordAspectRef.current === "9:16" ? "Reel" : "Video"} — ${stamp}`,
        caption: "",
        aspect: recordAspectRef.current,
        resolution: recordResolutionRef.current,
        durationSec,
        sizeBytes: blob.size,
        mimeType: effectiveMime,
        createdAt: now.toISOString(),
        posterDataUrl: recordPosterRef.current,
        videoBlob: blob,
      };

      setClips((prev) => [clip, ...prev]);
      saveClip(clip)
        .then(() => {
          setNotice({
            kind: "success",
            text: "Clip saved to Your Recorded Clips below — ready to preview, caption, and export.",
          });
        })
        .catch(() => {
          setNotice({
            kind: "info",
            text: "Clip is ready in your list below (browser storage is full or unavailable across refreshes).",
          });
        });
    };

    rec.start(1000);
    localRecorderRef.current = rec;
    setRecordSeconds(0);
    setIsRecordingPaused(false);
    setIsRecording(true);
    setNotice({
      kind: "info",
      text: `Recording locally at ${targetDimensions.width}×${targetDimensions.height}.`,
    });
  }, [aspectMode, resolutionId, targetDimensions]);

  const handleRecordClick = () => {
    if (isRecording) {
      if (localRecorderRef.current && localRecorderRef.current.state !== "inactive") {
        localRecorderRef.current.stop();
      } else {
        setIsRecording(false);
        setIsRecordingPaused(false);
      }
      return;
    }
    if (countdown !== null) {
      cancelCountdown();
      return;
    }
    if (!composedStreamRef.current) {
      setNotice({ kind: "error", text: "Start your camera before recording." });
      return;
    }
    if (!useCountdown) {
      beginRecording();
      return;
    }
    let remaining = 3;
    setCountdown(remaining);
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        cancelCountdown();
        beginRecording();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const togglePauseRecording = () => {
    const rec = localRecorderRef.current;
    if (!rec || !isRecording) return;
    try {
      if (rec.state === "recording" && typeof rec.pause === "function") {
        rec.pause();
        setIsRecordingPaused(true);
      } else if (rec.state === "paused" && typeof rec.resume === "function") {
        rec.resume();
        setIsRecordingPaused(false);
      }
    } catch {
      setNotice({ kind: "error", text: "Pause is not supported by this browser." });
    }
  };

  const handleUpdateClip = useCallback(async (id: string, patch: { title?: string; caption?: string }) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    try {
      await updateClipMeta(id, patch);
    } catch {
      // keep in-memory update even if IndexedDB fails
    }
  }, []);

  const handleDeleteClip = useCallback(async (id: string) => {
    setClips((prev) => prev.filter((c) => c.id !== id));
    try {
      await deleteSavedClip(id);
      setNotice({ kind: "info", text: "Clip removed from your library." });
    } catch {
      setNotice({ kind: "error", text: "Could not delete clip from local storage." });
    }
  }, []);

  // Stop live relay cleanly
  const stopLiveStream = useCallback(() => {
    try {
      if (liveRecorderRef.current && liveRecorderRef.current.state !== "inactive") {
        liveRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    liveRecorderRef.current = null;
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "stop" }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setIsLive(false);
    setIsStartingLive(false);
    setConfirmEndModal(null);
  }, []);

  // Start simultaneous live stream to YouTube + Instagram via server FFmpeg relay
  const startLiveStream = () => {
    setNotice(null);
    if (!cameraActive || !composedStreamRef.current) {
      setNotice({ kind: "error", text: "Start your camera first before going live." });
      return;
    }
    if (!ytEnabled && !igEnabled) {
      setNotice({ kind: "error", text: "Enable YouTube, Instagram, or both in Destinations." });
      return;
    }
    if (ytEnabled && ytMode === "key" && !ytStreamKey.trim()) {
      setNotice({ kind: "error", text: "Enter your YouTube stream key or switch to your linked YouTube broadcast." });
      return;
    }
    if (ytEnabled && ytMode === "linked" && !authStatus?.youtube.activeBroadcast?.hasServerKey) {
      setNotice({ kind: "error", text: "Create a YouTube Live Broadcast first or switch YouTube to Stream Key mode." });
      return;
    }
    if (igEnabled && !igStreamKey.trim()) {
      setNotice({ kind: "error", text: "Paste your Instagram Live Producer stream key to stream to Instagram." });
      return;
    }

    setIsStartingLive(true);
    setLiveBytesIn(0);
    setPlatformStatuses([]);

    const wsProto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/stream`);
    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: "start",
          width: targetDimensions.width,
          height: targetDimensions.height,
          fps,
          videoBitrateKbps: targetDimensions.bitrateKbps,
          youtube: {
            enabled: ytEnabled,
            mode: ytMode,
            serverUrl: ytStreamUrl,
            streamKey: ytMode === "key" ? ytStreamKey : undefined,
          },
          instagram: {
            enabled: igEnabled,
            serverUrl: igStreamUrl,
            streamKey: igStreamKey,
          },
        }),
      );
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          type: string;
          error?: string;
          encoderError?: string;
          statuses?: PlatformStatus[];
          bytesIn?: number;
        };
        if (msg.type === "started") {
          setIsLive(true);
          setIsStartingLive(false);
          const stream = composedStreamRef.current;
          if (!stream) return;
          const mimeType = pickRecorderMimeType();
          const rec = new MediaRecorder(stream, {
            ...(mimeType ? { mimeType } : {}),
            videoBitsPerSecond: targetDimensions.bitrateKbps * 1000,
            audioBitsPerSecond: 128_000,
          });
          rec.ondataavailable = async (chunkEvent) => {
            if (chunkEvent.data.size > 0 && ws.readyState === WebSocket.OPEN) {
              const buf = await chunkEvent.data.arrayBuffer();
              ws.send(buf);
            }
          };
          rec.start(1000);
          liveRecorderRef.current = rec;
          setNotice({ kind: "success", text: "You are LIVE! Streaming to selected destination(s)." });
        } else if (msg.type === "status") {
          if (msg.statuses) setPlatformStatuses(msg.statuses);
          if (msg.encoderError) {
            setNotice({ kind: "error", text: msg.encoderError });
            stopLiveStream();
          }
        } else if (msg.type === "stats") {
          if (msg.statuses) setPlatformStatuses(msg.statuses);
          if (typeof msg.bytesIn === "number") setLiveBytesIn(msg.bytesIn);
        } else if (msg.type === "error") {
          setNotice({ kind: "error", text: msg.error || "Stream failed to start." });
          stopLiveStream();
        }
      } catch {
        // ignore malformed control message
      }
    };

    ws.onerror = () => {
      setNotice({ kind: "error", text: "Live relay WebSocket connection failed." });
      stopLiveStream();
    };

    ws.onclose = () => {
      setIsLive(false);
      setIsStartingLive(false);
    };
  };

  const handleCopyCallback = async () => {
    const uri = authStatus?.callbackUrl || `${window.location.origin}/auth/callback`;
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedCallback(true);
      window.setTimeout(() => setCopiedCallback(false), 2000);
    } catch {
      // ignore
    }
  };

  const activeYouTubeWatchUrl = safeHref(
    authStatus?.youtube.activeBroadcast?.watchUrl,
    youtubeChannelUrl,
  );
  const ytStatusBadge = platformStatuses.find((s) => s.platform === "youtube");
  const igStatusBadge = platformStatuses.find((s) => s.platform === "instagram");
  const uploadMbps = liveSeconds > 0 ? ((liveBytesIn * 8) / liveSeconds / 1_000_000).toFixed(2) : "0.00";

  return (
    <section
      id="live-studio"
      className="scroll-mt-24 border-b border-[var(--line)] bg-[#0b0907]"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 border border-[var(--gold)]/40 bg-[#1d1813] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--gold)] rounded-full">
              <Radio size={14} className={isLive ? "animate-pulse text-red-400" : ""} /> Broadcast Studio
            </p>
            <h2 className="display text-[clamp(2rem,5vw,3.5rem)] font-black leading-[0.95]">
              AZA AURA <span className="gold-text">LIVE CAMERA</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--muted)] sm:text-base">
              Stream directly from your HD/4K camera to YouTube Live and Instagram Live at the same time — with live color grading, lower-thirds, and shoppable merch drop overlays.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={youtubeChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:border-[var(--gold)]"
            >
              <Youtube size={15} className="text-red-400" /> @Donaza-khem <ExternalLink size={12} />
            </a>
            <a
              href={instagramProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:border-[var(--gold)]"
            >
              <Instagram size={15} className="text-pink-400" /> @aza_khem2026 <ExternalLink size={12} />
            </a>
          </div>
        </div>

        {/* Status notice banner */}
        {notice && (
          <div
            role="status"
            className={`mt-5 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
              notice.kind === "error"
                ? "border-red-500/40 bg-red-950/50 text-red-100"
                : notice.kind === "success"
                  ? "border-[var(--gold)]/45 bg-[#1e1a10] text-[var(--cream)]"
                  : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--cream)]"
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-[var(--gold)]" />
              <span>{notice.text}</span>
            </div>
            <button
              onClick={() => setNotice(null)}
              className="text-xs font-semibold text-[var(--muted)] hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Studio Grid */}
        <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.95fr)]">
          {/* LEFT: Broadcast Monitor & Transport Bar */}
          <div className="flex flex-col gap-4">
            <div
              className={`relative overflow-hidden rounded-[28px] border bg-black transition-all duration-300 aura-glow ${
                studioHighlighted
                  ? "border-[var(--gold)] ring-2 ring-[var(--gold)]/70"
                  : "border-[var(--line)]"
              }`}
            >
              {/* Hidden raw video element fed to canvas */}
              <video ref={videoRef} playsInline muted className="hidden" />

              <div
                className={`relative mx-auto flex w-full items-center justify-center bg-[#060403] ${
                  aspectMode === "9:16" ? "max-h-[680px] aspect-[9/16] max-w-[390px]" : "aspect-video"
                }`}
              >
                <canvas
                  ref={canvasRef}
                  className={`h-full w-full object-contain ${cameraActive ? "block" : "hidden"}`}
                />

                {!cameraActive && (
                  <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-6 text-center">
                    {backdropMode !== "off" && (
                      <>
                        <img
                          src={
                            backdropId === "custom" && customBackdropUrl
                              ? customBackdropUrl
                              : STUDIO_BACKDROPS.find((b) => b.id === backdropId)?.src || STUDIO_BACKDROPS[0].src
                          }
                          alt="Selected studio backdrop preview"
                          referrerPolicy="no-referrer"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                          style={{
                            filter: backdropBlur > 0 ? `blur(${backdropBlur}px)` : undefined,
                            transform: backdropBlur > 0 ? "scale(1.04)" : undefined,
                          }}
                        />
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{ background: `rgba(6,4,3,${Math.max(0.45, backdropDim / 100 + 0.35)})` }}
                        />
                      </>
                    )}
                    <div className="relative z-10 flex flex-col items-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--gold)]/50 bg-[#1a150e]/90 text-[var(--gold)] shadow-lg">
                        {cameraError ? <CameraOff size={28} /> : <Camera size={28} />}
                      </div>
                      <h3 className="display mt-4 text-xl font-black drop-shadow">
                        {cameraError ? "Camera Access Needed" : "Ready to Broadcast"}
                      </h3>
                      <p className="mt-2 max-w-md text-sm text-[var(--cream)]/85 drop-shadow">
                        {cameraError ||
                          `Start your camera in ${RESOLUTION_PRESETS[resolutionId].label} with Pro Enhance & luxury studio backdrops, record locally, or go live to YouTube & Instagram.`}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        <button
                          onClick={startCamera}
                          disabled={cameraLoading}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 text-sm font-bold text-black shadow-lg hover:bg-[var(--gold-2)] disabled:opacity-60"
                        >
                          <Video size={17} /> {cameraLoading ? "Opening Camera…" : "Start Camera"}
                        </button>
                        <button
                          type="button"
                          onClick={openPhoneCamModal}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--gold)]/70 bg-black/75 px-5 py-3 text-sm font-bold text-[var(--gold)] shadow-lg backdrop-blur hover:bg-[#1f180f]"
                        >
                          <Smartphone size={17} /> Use Phone Camera
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recording status indicator */}
                {isRecording && (
                  <div className="pointer-events-none absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-red-400/50 bg-black/80 px-3.5 py-1.5 text-xs font-black tracking-wider text-white shadow-lg">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        isRecordingPaused ? "bg-[var(--gold)]" : "animate-pulse bg-red-500"
                      }`}
                    />
                    <span>
                      {isRecordingPaused ? "PAUSED" : "REC"} {formatClock(recordSeconds)}
                    </span>
                  </div>
                )}

                {/* 3-2-1 countdown overlay */}
                {countdown !== null && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/50 backdrop-blur-[2px]">
                    <span className="display text-8xl font-black text-[var(--gold)] drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
                      {countdown}
                    </span>
                    <span className="mt-2 text-xs font-bold uppercase tracking-[0.25em] text-[var(--cream)]">
                      Recording starts…
                    </span>
                  </div>
                )}
              </div>

              {/* Monitor Bottom Telemetry Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] bg-[#0f0c09] px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-[var(--cream)]">
                    {RESOLUTION_PRESETS[resolutionId].shortLabel} · {aspectMode} · {fps}fps
                  </span>
                  {actualCaptureLabel && (
                    <span className="text-[var(--muted)]">Cam: {actualCaptureLabel}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab("camera")}
                    className="cursor-pointer font-bold text-[var(--gold)] hover:underline"
                  >
                    {proEnhance ? "Pro Enhance On" : "Enhance"} · Backdrops
                  </button>
                  {isLive && (
                    <span className="font-bold text-red-400">
                      LIVE {formatClock(liveSeconds)} · {uploadMbps} Mbps
                    </span>
                  )}
                </div>

                {/* Audio Meter */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? "Unmute microphone" : "Mute microphone"}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                      muted
                        ? "border-red-500/60 bg-red-950/60 text-red-300"
                        : "border-[var(--line)] text-[var(--gold)] hover:border-[var(--gold)]"
                    }`}
                  >
                    {muted ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                  <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#1f1a14]">
                    <div
                      className={`h-full transition-all duration-75 ${
                        muted ? "bg-neutral-600" : audioLevel > 82 ? "bg-red-500" : audioLevel > 55 ? "bg-[var(--gold-2)]" : "bg-[var(--gold)]"
                      }`}
                      style={{ width: `${muted ? 0 : audioLevel}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Transport Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-2">
                {cameraActive ? (
                  <button
                    onClick={stopCamera}
                    disabled={isLive || isRecording || countdown !== null}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2.5 text-sm font-semibold hover:border-red-400 hover:text-red-300 disabled:opacity-45"
                  >
                    <CameraOff size={16} /> {cameraSource === "phone" ? "Disconnect Phone" : "Stop Cam"}
                  </button>
                ) : (
                  <button
                    onClick={startCamera}
                    disabled={cameraLoading}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/60 bg-[#1e1810] px-4 py-2.5 text-sm font-bold text-[var(--gold)] hover:bg-[#2a2216]"
                  >
                    <Camera size={16} /> {cameraLoading ? "Starting…" : "Start Cam"}
                  </button>
                )}

                {cameraSource === "phone" ? (
                  <button
                    type="button"
                    onClick={flipRemotePhoneCamera}
                    title={`Switch phone lens (currently ${phoneFacingMode === "environment" ? "rear" : "front"})`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold)]/60 bg-[#1e1810] px-3.5 py-2.5 text-xs font-bold text-[var(--gold)] hover:bg-[#2a2216]"
                  >
                    <RefreshCw size={14} /> Flip Phone Lens
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openPhoneCamModal}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-2.5 text-xs font-bold hover:border-[var(--gold)] hover:text-[var(--gold)]"
                  >
                    <Smartphone size={14} /> Phone Cam
                  </button>
                )}

                <button
                  onClick={() => setAspectMode((m) => (m === "16:9" ? "9:16" : "16:9"))}
                  disabled={isLive || isRecording || countdown !== null}
                  className="rounded-full border border-[var(--line)] px-3.5 py-2.5 text-xs font-bold hover:border-[var(--gold)] disabled:opacity-45"
                >
                  {aspectMode === "16:9" ? "Switch to 9:16 IG" : "Switch to 16:9 YT"}
                </button>

                <button
                  onClick={() => setMirrored((m) => !m)}
                  aria-label="Mirror camera"
                  title="Mirror camera"
                  className={`flex h-10 w-10 items-center justify-center rounded-full border ${
                    mirrored ? "border-[var(--gold)] text-[var(--gold)]" : "border-[var(--line)] text-[var(--muted)]"
                  }`}
                >
                  <FlipHorizontal size={16} />
                </button>

                <button
                  onClick={handleSnapshot}
                  disabled={!cameraActive}
                  title="Save studio snapshot PNG"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] hover:border-[var(--gold)] disabled:opacity-40"
                >
                  <ImageIcon size={16} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isRecording && (
                  <button
                    onClick={() => setUseCountdown((v) => !v)}
                    disabled={countdown !== null}
                    title="Toggle 3-second countdown before recording"
                    aria-label="Toggle 3-second countdown"
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-2.5 text-xs font-bold disabled:opacity-40 ${
                      useCountdown
                        ? "border-[var(--gold)]/60 bg-[#1e1810] text-[var(--gold)]"
                        : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--gold)]"
                    }`}
                  >
                    <Timer size={14} /> 3s
                  </button>
                )}

                {isRecording && (
                  <button
                    onClick={togglePauseRecording}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold)]/60 bg-[#1e1810] px-3.5 py-2.5 text-sm font-bold text-[var(--gold)] hover:bg-[#2a2216]"
                  >
                    {isRecordingPaused ? <Play size={15} /> : <Pause size={15} />}
                    {isRecordingPaused ? "Resume" : "Pause"}
                  </button>
                )}

                <button
                  onClick={handleRecordClick}
                  disabled={!cameraActive && !isRecording && countdown === null}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold disabled:opacity-40 ${
                    isRecording
                      ? "border-red-500 bg-red-950/70 text-red-200"
                      : countdown !== null
                        ? "border-[var(--gold)] bg-[#2a2010] text-[var(--gold)]"
                        : "border-[var(--line)] hover:border-[var(--gold)]"
                  }`}
                >
                  <Disc
                    size={16}
                    className={
                      isRecording && !isRecordingPaused
                        ? "animate-pulse text-red-400"
                        : countdown !== null
                          ? "text-[var(--gold)]"
                          : ""
                    }
                  />
                  {isRecording
                    ? `Stop Rec (${formatClock(recordSeconds)})`
                    : countdown !== null
                      ? `Cancel (${countdown})`
                      : "Record"}
                </button>

                {!isLive ? (
                  <button
                    onClick={startLiveStream}
                    disabled={!cameraActive || isStartingLive}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-6 py-2.5 text-sm font-black text-black hover:bg-[var(--gold-2)] disabled:opacity-45"
                  >
                    <Radio size={17} /> {isStartingLive ? "Connecting…" : "GO LIVE"}
                  </button>
                ) : (
                  <button
                    onClick={() => setConfirmEndModal("stream")}
                    className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-black text-white hover:bg-red-500"
                  >
                    <Square size={15} /> End Stream
                  </button>
                )}
              </div>
            </div>

            {/* Quick link to saved clips library */}
            {clips.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--gold)]/35 bg-[#1b160e] px-4 py-3 text-sm">
                <span className="font-semibold">
                  {clips.length} recorded {clips.length === 1 ? "clip" : "clips"} saved locally for later posting.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("saved-clips")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-4 py-2 text-xs font-bold text-black hover:bg-[var(--gold-2)]"
                >
                  <Film size={14} /> Saved Clips ({clips.length})
                </button>
              </div>
            )}

            {/* Live destination indicators */}
            {isLive && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ytEnabled && (
                  <div className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Youtube size={19} className="text-red-400" />
                      <div>
                        <p className="text-sm font-bold">YouTube Live</p>
                        <p className="text-xs text-[var(--muted)]">{ytStatusBadge?.message || ytStatusBadge?.state || "connecting"}</p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-black uppercase tracking-wider ${
                        ytStatusBadge?.state === "live"
                          ? "text-emerald-400"
                          : ytStatusBadge?.state === "error"
                            ? "text-red-400"
                            : "text-[var(--gold)]"
                      }`}
                    >
                      {ytStatusBadge?.state || "connecting"}
                    </span>
                  </div>
                )}
                {igEnabled && (
                  <div className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Instagram size={19} className="text-pink-400" />
                      <div>
                        <p className="text-sm font-bold">Instagram Live</p>
                        <p className="text-xs text-[var(--muted)]">{igStatusBadge?.message || igStatusBadge?.state || "connecting"}</p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-black uppercase tracking-wider ${
                        igStatusBadge?.state === "live"
                          ? "text-emerald-400"
                          : igStatusBadge?.state === "error"
                            ? "text-red-400"
                            : "text-[var(--gold)]"
                      }`}
                    >
                      {igStatusBadge?.state || "connecting"}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Tabbed Control Rail */}
          <aside className="flex flex-col overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)]">
            <div className="grid grid-cols-3 border-b border-[var(--line)] bg-[#0f0c09]" role="tablist">
              {(
                [
                  { id: "destinations", label: "Accounts", icon: Link2 },
                  { id: "overlays", label: "Overlays", icon: Type },
                  { id: "camera", label: "Camera", icon: SlidersHorizontal },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center justify-center gap-1.5 border-b-2 py-3.5 text-xs font-bold uppercase tracking-wider transition ${
                    activeTab === id
                      ? "border-[var(--gold)] bg-[var(--surface)] text-[var(--gold)]"
                      : "border-transparent text-[var(--muted)] hover:text-white"
                  }`}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
              {/* TAB 1: YOUTUBE & INSTAGRAM ACCOUNTS + STREAM DESTINATIONS */}
              {activeTab === "destinations" && (
                <>
                  {/* YouTube Card */}
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600/20 text-red-400">
                          <Youtube size={19} />
                        </div>
                        <div>
                          <h3 className="text-sm font-black">YouTube Live</h3>
                          <p className="text-xs text-[var(--muted)]">
                            {authStatus?.youtube.connected
                              ? `${authStatus.youtube.accountName || "Connected"} ${authStatus.youtube.accountHandle ? `· ${authStatus.youtube.accountHandle}` : ""}`
                              : "@Donaza-khem"}
                          </p>
                        </div>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={ytEnabled}
                          onChange={(e) => setYtEnabled(e.target.checked)}
                          className="h-4 w-4 accent-[#e3b959]"
                        />
                        Send
                      </label>
                    </div>

                    {/* OAuth Link Button */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {authStatus?.youtube.connected ? (
                        <button
                          onClick={() => handleDisconnectAccount("youtube")}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold hover:border-red-400 hover:text-red-300"
                        >
                          <Unlink size={12} /> Disconnect
                        </button>
                      ) : (
                        <button
                          onClick={() => handleConnectAccount("youtube")}
                          disabled={connectingProvider === "youtube"}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-black hover:bg-neutral-200 disabled:opacity-60"
                        >
                          <Link2 size={13} />
                          {connectingProvider === "youtube" ? "Connecting…" : "Link YouTube Account"}
                        </button>
                      )}
                      {authStatus?.youtube.connected &&
                        typeof authStatus.youtube.subscriberCount === "number" && (
                          <span className="text-xs text-[var(--muted)]">
                            {authStatus.youtube.subscriberCount.toLocaleString()} subs
                          </span>
                        )}
                    </div>

                    {/* Mode Switcher */}
                    <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-black/40 p-1">
                      <button
                        onClick={() => setYtMode("linked")}
                        className={`rounded-lg py-1.5 text-xs font-bold ${
                          ytMode === "linked" ? "bg-[var(--gold)] text-black" : "text-[var(--muted)] hover:text-white"
                        }`}
                      >
                        Direct Broadcast
                      </button>
                      <button
                        onClick={() => setYtMode("key")}
                        className={`rounded-lg py-1.5 text-xs font-bold ${
                          ytMode === "key" ? "bg-[var(--gold)] text-black" : "text-[var(--muted)] hover:text-white"
                        }`}
                      >
                        Stream Key
                      </button>
                    </div>

                    {ytMode === "linked" ? (
                      <div className="mt-3 space-y-2.5">
                        {authStatus?.youtube.connected ? (
                          <>
                            <input
                              type="text"
                              value={ytTitle}
                              onChange={(e) => setYtTitle(e.target.value)}
                              placeholder="Broadcast title"
                              className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <select
                                value={ytPrivacy}
                                onChange={(e) => setYtPrivacy(e.target.value as "public" | "unlisted" | "private")}
                                className="rounded-xl border border-[var(--line)] bg-black/50 px-2.5 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                              >
                                <option value="public">Public</option>
                                <option value="unlisted">Unlisted</option>
                                <option value="private">Private</option>
                              </select>
                              <button
                                onClick={handleCreateYouTubeBroadcast}
                                disabled={creatingBroadcast}
                                className="flex-1 rounded-xl bg-[var(--gold)] py-2 text-xs font-bold text-black hover:bg-[var(--gold-2)] disabled:opacity-50"
                              >
                                {creatingBroadcast ? "Creating…" : "Create Live Broadcast"}
                              </button>
                            </div>

                            {authStatus.youtube.activeBroadcast && (
                              <div className="rounded-xl border border-[var(--gold)]/30 bg-black/40 p-3 text-xs">
                                <p className="font-bold text-[var(--gold)]">
                                  {authStatus.youtube.activeBroadcast.title}
                                </p>
                                <p className="mt-1 text-[var(--muted)]">
                                  Status: {authStatus.youtube.activeBroadcast.lifeCycleStatus}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <a
                                    href={activeYouTubeWatchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-bold text-white underline decoration-[var(--gold)] underline-offset-2"
                                  >
                                    Open Watch Link <ExternalLink size={11} />
                                  </a>
                                  <button
                                    onClick={() => handleTransitionYouTubeBroadcast("live")}
                                    disabled={transitioningBroadcast}
                                    className="font-bold text-emerald-400 hover:underline"
                                  >
                                    Publish Live
                                  </button>
                                  <button
                                    onClick={() => setConfirmEndModal("yt_broadcast")}
                                    disabled={transitioningBroadcast}
                                    className="font-bold text-red-400 hover:underline"
                                  >
                                    Complete Broadcast
                                  </button>
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="text-xs leading-relaxed text-[var(--muted)]">
                            Link your YouTube account above to create broadcasts directly without copying stream keys.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        <input
                          type="password"
                          value={ytStreamKey}
                          onChange={(e) => setYtStreamKey(e.target.value)}
                          placeholder="Paste YouTube Studio stream key"
                          autoComplete="off"
                          className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={ytStreamUrl}
                          onChange={(e) => setYtStreamUrl(e.target.value)}
                          aria-label="YouTube RTMPS server URL"
                          className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-1.5 text-[11px] text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
                        />
                        <a
                          href="https://studio.youtube.com/channel/UC/livestreaming"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--gold)] hover:underline"
                        >
                          Get key from YouTube Studio <ExternalLink size={11} />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Instagram Card */}
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-500/20 text-pink-400">
                          <Instagram size={19} />
                        </div>
                        <div>
                          <h3 className="text-sm font-black">Instagram Live</h3>
                          <p className="text-xs text-[var(--muted)]">
                            {authStatus?.instagram.connected
                              ? `${authStatus.instagram.accountHandle || authStatus.instagram.accountName || "Connected"}`
                              : "@aza_khem2026"}
                          </p>
                        </div>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={igEnabled}
                          onChange={(e) => setIgEnabled(e.target.checked)}
                          className="h-4 w-4 accent-[#e3b959]"
                        />
                        Send
                      </label>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {authStatus?.instagram.connected ? (
                        <>
                          <button
                            onClick={() => handleDisconnectAccount("instagram")}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold hover:border-red-400 hover:text-red-300"
                          >
                            <Unlink size={12} /> Disconnect
                          </button>
                          <button
                            onClick={handleCheckIgLive}
                            disabled={checkingIgLive}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--gold)]/40 px-3 py-1.5 text-xs font-semibold text-[var(--gold)]"
                          >
                            <RefreshCw size={11} className={checkingIgLive ? "animate-spin" : ""} /> Check Live
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleConnectAccount("instagram")}
                          disabled={connectingProvider === "instagram"}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-black hover:bg-neutral-200 disabled:opacity-60"
                        >
                          <Link2 size={13} />
                          {connectingProvider === "instagram" ? "Connecting…" : "Link Instagram Account"}
                        </button>
                      )}
                      {authStatus?.instagram.connected &&
                        typeof authStatus.instagram.followersCount === "number" && (
                          <span className="text-xs text-[var(--muted)]">
                            {authStatus.instagram.followersCount.toLocaleString()} followers
                          </span>
                        )}
                    </div>

                    {igLiveMedia.length > 0 && (
                      <div className="mt-3 space-y-1.5 rounded-xl border border-pink-500/30 bg-black/40 p-2.5 text-xs">
                        {igLiveMedia.map((m) => (
                          <a
                            key={m.id}
                            href={safeHref(m.permalink, instagramProfileUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between text-pink-300 hover:underline"
                          >
                            <span>{m.caption || "Active Instagram Live"}</span>
                            <ExternalLink size={11} />
                          </a>
                        ))}
                      </div>
                    )}
                    {igLiveNote && <p className="mt-2 text-[11px] text-[var(--muted)]">{igLiveNote}</p>}

                    <div className="mt-3 space-y-2">
                      <input
                        type="password"
                        value={igStreamKey}
                        onChange={(e) => setIgStreamKey(e.target.value)}
                        placeholder="Paste Instagram Live Producer stream key"
                        autoComplete="off"
                        className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={igStreamUrl}
                        onChange={(e) => setIgStreamUrl(e.target.value)}
                        aria-label="Instagram RTMPS server URL"
                        className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-1.5 text-[11px] text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
                      />
                      <div className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--muted)]">
                        <Info size={13} className="mt-0.5 shrink-0 text-[var(--gold)]" />
                        <span>
                          Meta creates a fresh key for each broadcast in{" "}
                          <a
                            href="https://www.instagram.com/live/producer/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[var(--gold)] underline underline-offset-2"
                          >
                            Instagram Live Producer
                          </a>
                          . Keys stay in memory only and are cleared when the tab closes.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Callback URL helper when OAuth keys are missing */}
                  {authStatus && (!authStatus.youtube.configured || !authStatus.instagram.configured) && (
                    <div className="rounded-2xl border border-[var(--gold)]/30 bg-[#1a150d] p-3.5 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-[var(--gold)]">
                        <ShieldCheck size={14} /> Direct Account Link Setup
                      </div>
                      <p className="mt-1.5 leading-relaxed text-[var(--muted)]">
                        To enable one-click sign-in, add{" "}
                        {!authStatus.youtube.configured && <strong>YOUTUBE_CLIENT_ID / SECRET</strong>}
                        {!authStatus.youtube.configured && !authStatus.instagram.configured && " and "}
                        {!authStatus.instagram.configured && <strong>INSTAGRAM_CLIENT_ID / SECRET</strong>}{" "}
                        in Settings → Secrets using this callback URL:
                      </p>
                      <div className="mt-2 flex items-center gap-2 rounded-xl border border-[var(--line)] bg-black/60 px-2.5 py-2">
                        <code className="min-w-0 flex-1 truncate text-[11px] text-[var(--cream)]">
                          {authStatus.callbackUrl}
                        </code>
                        <button
                          onClick={handleCopyCallback}
                          aria-label="Copy callback URL"
                          className="shrink-0 text-[var(--gold)] hover:text-white"
                        >
                          {copiedCallback ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: BROADCAST OVERLAYS & MERCH DROP SPOTLIGHT */}
              {activeTab === "overlays" && (
                <>
                  <div className="space-y-3">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--gold)]">
                      <Sparkles size={14} /> On-Screen Brand Elements
                    </h3>
                    {(
                      [
                        { label: "AZA AURA Gold Watermark", value: showWatermark, set: setShowWatermark },
                        { label: "ON AIR / Timer Bug", value: showOnAirBug, set: setShowOnAirBug },
                        { label: "Lower-Third Nameplate", value: showLowerThird, set: setShowLowerThird },
                        { label: "Cinema Vignette", value: vignette, set: setVignette },
                      ] as const
                    ).map((row) => (
                      <label
                        key={row.label}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-semibold"
                      >
                        <span>{row.label}</span>
                        <input
                          type="checkbox"
                          checked={row.value}
                          onChange={(e) => row.set(e.target.checked)}
                          className="h-4 w-4 accent-[#e3b959]"
                        />
                      </label>
                    ))}
                  </div>

                  {showLowerThird && (
                    <div className="space-y-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Lower-Third Text</p>
                      <input
                        type="text"
                        value={lowerThirdTitle}
                        onChange={(e) => setLowerThirdTitle(e.target.value)}
                        maxLength={36}
                        placeholder="Headline"
                        className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={lowerThirdSub}
                        onChange={(e) => setLowerThirdSub(e.target.value)}
                        maxLength={56}
                        placeholder="Subtitle"
                        className="w-full rounded-xl border border-[var(--line)] bg-black/50 px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Shoppable Merch Drop Overlay */}
                  <div className="space-y-3 rounded-2xl border border-[var(--gold)]/35 bg-[#19140d] p-3.5">
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-bold text-[var(--gold)]">
                        <ShoppingBag size={15} /> Pin Merch Drop on Stream
                      </span>
                      <input
                        type="checkbox"
                        checked={showMerchCard}
                        onChange={(e) => setShowMerchCard(e.target.checked)}
                        className="h-4 w-4 accent-[#e3b959]"
                      />
                    </label>
                    <select
                      value={selectedMerchId}
                      onChange={(e) => setSelectedMerchId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--line)] bg-black/60 px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                    >
                      {merchItems.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} — {formatRand(m.price)}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[var(--muted)]">
                      Shows the product photo, price, and DM handle right on your live feed.
                    </p>
                  </div>
                </>
              )}

              {/* TAB 3: CAMERA, AUDIO & COLOR GRADING */}
              {activeTab === "camera" && (
                <>
                  {/* Connect Phone Camera Card */}
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--gold)]/45 bg-[#1b160e] p-3.5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--gold)]">
                        <Smartphone size={14} /> Phone Camera Link
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        {cameraSource === "phone"
                          ? `Connected (${phoneFacingMode === "environment" ? "Rear" : "Front"} lens)`
                          : "Use your phone's sharper 1080p/4K rear lens"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openPhoneCamModal}
                      className="shrink-0 rounded-full bg-[var(--gold)] px-3.5 py-2 text-[11px] font-black text-black hover:bg-[var(--gold-2)]"
                    >
                      {cameraSource === "phone" ? "Show QR" : "Connect"}
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Camera Device</label>
                      <select
                        value={selectedVideoId}
                        onChange={(e) => setSelectedVideoId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                      >
                        {videoDevices.length === 0 ? (
                          <option value="">Default camera</option>
                        ) : (
                          videoDevices.map((d, i) => (
                            <option key={d.deviceId || i} value={d.deviceId}>
                              {d.label || `Camera ${i + 1}`}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Microphone</label>
                      <select
                        value={selectedAudioId}
                        onChange={(e) => setSelectedAudioId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-white focus:border-[var(--gold)] focus:outline-none"
                      >
                        {audioDevices.length === 0 ? (
                          <option value="">Default microphone</option>
                        ) : (
                          audioDevices.map((d, i) => (
                            <option key={d.deviceId || i} value={d.deviceId}>
                              {d.label || `Microphone ${i + 1}`}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Quality</label>
                        <select
                          value={resolutionId}
                          disabled={isLive}
                          onChange={(e) => setResolutionId(e.target.value as ResolutionPresetId)}
                          className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none disabled:opacity-50"
                        >
                          <option value="4k">4K UHD (2160p)</option>
                          <option value="1080p">Full HD (1080p)</option>
                          <option value="720p">HD (720p)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Frame Rate</label>
                        <select
                          value={fps}
                          disabled={isLive}
                          onChange={(e) => setFps(Number(e.target.value) as 30 | 60)}
                          className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-xs text-white focus:border-[var(--gold)] focus:outline-none disabled:opacity-50"
                        >
                          <option value={30}>30 fps</option>
                          <option value={60}>60 fps</option>
                        </select>
                      </div>
                    </div>

                    {cameraActive && !isLive && (
                      <button
                        onClick={startCamera}
                        className="w-full rounded-xl border border-[var(--gold)]/50 bg-[#1d170f] py-2 text-xs font-bold text-[var(--gold)] hover:bg-[#282014]"
                      >
                        Apply Camera Settings
                      </button>
                    )}
                  </div>

                  {/* Audio tuning */}
                  <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="uppercase tracking-wider text-[var(--muted)]">Mic Gain</span>
                      <span className="text-[var(--gold)]">{Math.round(micGain * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={2}
                      step={0.05}
                      value={micGain}
                      onChange={(e) => setMicGain(Number(e.target.value))}
                      className="w-full accent-[#e3b959]"
                    />
                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={noiseSuppression}
                          onChange={(e) => setNoiseSuppression(e.target.checked)}
                          className="accent-[#e3b959]"
                        />
                        Noise Cut
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={echoCancellation}
                          onChange={(e) => setEchoCancellation(e.target.checked)}
                          className="accent-[#e3b959]"
                        />
                        Echo Guard
                      </label>
                    </div>
                  </div>

                  {/* Pro Camera Enhancement & Color Grading */}
                  <div className="space-y-3 rounded-2xl border border-[var(--gold)]/35 bg-[#19140d] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--gold)]">
                        <Sparkles size={13} /> Pro Quality Enhance
                      </span>
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={proEnhance}
                          onChange={(e) => setProEnhance(e.target.checked)}
                          className="h-4 w-4 accent-[#e3b959]"
                        />
                        Auto
                      </label>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">Clarity / Crispness</span>
                        <span>{clarity}%</span>
                      </div>
                      <input type="range" min={0} max={100} value={clarity} onChange={(e) => setClarity(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">Low-Light Boost</span>
                        <span>{lowLightBoost}%</span>
                      </div>
                      <input type="range" min={0} max={50} value={lowLightBoost} onChange={(e) => setLowLightBoost(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                    </div>
                  </div>

                  {/* Color Grading */}
                  <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Color Grade</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(GRADE_PRESETS) as GradePresetId[]).map((id) => (
                        <button
                          key={id}
                          onClick={() => applyGrade(id)}
                          className={`rounded-lg border py-1.5 text-xs font-bold ${
                            gradeId === id
                              ? "border-[var(--gold)] bg-[var(--gold)] text-black"
                              : "border-[var(--line)] hover:border-[var(--gold)]"
                          }`}
                        >
                          {GRADE_PRESETS[id].label}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2 pt-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">Brightness</span>
                        <span>{brightness}%</span>
                      </div>
                      <input type="range" min={75} max={135} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">Contrast</span>
                        <span>{contrast}%</span>
                      </div>
                      <input type="range" min={80} max={145} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                      <div className="flex justify-between">
                        <span className="text-[var(--muted)]">Saturation</span>
                        <span>{saturation}%</span>
                      </div>
                      <input type="range" min={0} max={160} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                    </div>
                  </div>

                  {/* Luxury Black & Gold Studio Backdrops */}
                  <div className="space-y-3 rounded-2xl border border-[var(--gold)]/35 bg-[#16120c] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--gold)]">Studio Backdrops</p>
                      <button
                        type="button"
                        onClick={() => customBackdropInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-2.5 py-1 text-[10px] font-bold hover:border-[var(--gold)]"
                      >
                        <Upload size={11} /> Upload
                      </button>
                      <input
                        ref={customBackdropInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (customBackdropUrlRef.current) {
                            URL.revokeObjectURL(customBackdropUrlRef.current);
                          }
                          const url = URL.createObjectURL(file);
                          setCustomBackdropUrl(url);
                          setBackdropId("custom");
                          if (backdropMode === "off") setBackdropMode("virtual");
                          e.target.value = "";
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: "virtual", label: "Virtual Green Screen" },
                          { id: "chroma", label: "Green Cloth" },
                          { id: "frame", label: "Studio Frame" },
                          { id: "standby", label: "Backdrop Only" },
                          { id: "off", label: "Off (Real Room)" },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setBackdropMode(m.id)}
                          className={`rounded-lg border py-1.5 text-[11px] font-bold ${
                            m.id === "virtual" ? "col-span-2" : ""
                          } ${
                            backdropMode === m.id
                              ? "border-[var(--gold)] bg-[var(--gold)] text-black"
                              : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--gold)]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {backdropMode === "virtual" && (
                      <p className="rounded-lg border border-[var(--line)] bg-black/40 px-2.5 py-1.5 text-[10px] leading-relaxed text-[var(--cream)]/85">
                        {aiBgStatus === "loading"
                          ? "Loading automatic background remover… Your real room stays hidden while it initializes."
                          : aiBgStatus === "error"
                            ? aiBgError || "Background remover unavailable on this device."
                            : "AI background removal active — completely hides your real room with no green cloth needed."}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {STUDIO_BACKDROPS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBackdropId(b.id);
                            if (backdropMode === "off") setBackdropMode("virtual");
                          }}
                          className={`group overflow-hidden rounded-xl border text-left transition ${
                            backdropId === b.id && backdropMode !== "off"
                              ? "border-[var(--gold)] ring-1 ring-[var(--gold)]/60"
                              : "border-[var(--line)] hover:border-[var(--gold)]/60"
                          }`}
                        >
                          <div className="relative h-14 w-full overflow-hidden bg-black">
                            <img src={b.src} alt={b.label} referrerPolicy="no-referrer" className="h-full w-full object-cover transition group-hover:scale-105" />
                          </div>
                          <div className="bg-black/60 px-2 py-1">
                            <p className="truncate text-[10px] font-bold text-[var(--cream)]">{b.label}</p>
                            <p className="truncate text-[9px] text-[var(--muted)]">{b.subtitle}</p>
                          </div>
                        </button>
                      ))}
                      {customBackdropUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setBackdropId("custom");
                            if (backdropMode === "off") setBackdropMode("virtual");
                          }}
                          className={`group overflow-hidden rounded-xl border text-left transition ${
                            backdropId === "custom" && backdropMode !== "off"
                              ? "border-[var(--gold)] ring-1 ring-[var(--gold)]/60"
                              : "border-[var(--line)] hover:border-[var(--gold)]/60"
                          }`}
                        >
                          <div className="relative h-14 w-full overflow-hidden bg-black">
                            <img src={customBackdropUrl} alt="Custom backdrop" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                          </div>
                          <div className="bg-black/60 px-2 py-1">
                            <p className="truncate text-[10px] font-bold text-[var(--cream)]">Custom Upload</p>
                            <p className="truncate text-[9px] text-[var(--muted)]">Your image</p>
                          </div>
                        </button>
                      )}
                    </div>

                    {backdropMode !== "off" && (
                      <div className="space-y-2 pt-1 text-xs">
                        {backdropMode === "virtual" && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-[var(--muted)]">Cutout Tightness</span>
                              <span>{cutoutTightness}%</span>
                            </div>
                            <input type="range" min={10} max={90} value={cutoutTightness} onChange={(e) => setCutoutTightness(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                            <div className="flex justify-between">
                              <span className="text-[var(--muted)]">Edge Softness</span>
                              <span>{edgeSoftness}%</span>
                            </div>
                            <input type="range" min={0} max={100} value={edgeSoftness} onChange={(e) => setEdgeSoftness(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                          </>
                        )}
                        <div className="flex justify-between">
                          <span className="text-[var(--muted)]">Backdrop Blur</span>
                          <span>{backdropBlur}px</span>
                        </div>
                        <input type="range" min={0} max={14} value={backdropBlur} onChange={(e) => setBackdropBlur(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                        <div className="flex justify-between">
                          <span className="text-[var(--muted)]">Backdrop Dim</span>
                          <span>{backdropDim}%</span>
                        </div>
                        <input type="range" min={0} max={60} value={backdropDim} onChange={(e) => setBackdropDim(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                        {backdropMode === "chroma" && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-[var(--muted)]">Green Cloth Key</span>
                              <span>{chromaSensitivity}%</span>
                            </div>
                            <input type="range" min={10} max={95} value={chromaSensitivity} onChange={(e) => setChromaSensitivity(Number(e.target.value))} className="w-full accent-[#e3b959]" />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        {/* Saved Recorded Clips Library for later posting */}
        <ClipsLibrary
          clips={clips}
          mp4ExportAvailable={Boolean(authStatus?.relayAvailable)}
          onUpdateClip={handleUpdateClip}
          onDeleteClip={handleDeleteClip}
          onNotice={setNotice}
        />
      </div>

      {/* Explicit confirmation dialog for ending stream or completing YouTube broadcast */}
      {confirmEndModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[#14100c] p-6 shadow-2xl">
            <h3 className="display text-xl font-black">
              {confirmEndModal === "stream" ? "End Live Stream?" : "Complete YouTube Broadcast?"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              {confirmEndModal === "stream"
                ? "This will immediately stop sending video and audio to all active destinations."
                : "This permanently finishes the active YouTube Live broadcast on your channel and cannot be restarted."}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmEndModal(null)}
                className="rounded-full border border-[var(--line)] px-5 py-2.5 text-sm font-semibold hover:border-[var(--gold)]"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  confirmEndModal === "stream"
                    ? stopLiveStream()
                    : handleTransitionYouTubeBroadcast("complete")
                }
                className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-500"
              >
                {confirmEndModal === "stream" ? "End Stream" : "Complete Broadcast"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phone Camera QR Pairing Modal */}
      <PhoneCamModal
        open={phoneModalOpen}
        code={phoneCode}
        linkUrl={phoneCamLink}
        status={phoneStatus}
        errorMsg={phoneError}
        onClose={() => setPhoneModalOpen(false)}
        onRegenerateCode={() => startPhoneCamHostSession(generatePairingCode())}
        onCopySuccess={() =>
          setNotice({ kind: "success", text: "Phone camera link copied! Open it on your phone to connect." })
        }
      />
    </section>
  );
}
