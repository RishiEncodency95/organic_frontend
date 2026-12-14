"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

import { chatFont } from "./chatFont";
import type { OpenMode } from "./Chatbot";
import "./SaumyaAvatar.css";

// The chat window and everything behind it: only needed once the page is idle, or Avani is clicked
const Chatbot = dynamic(() => import("./Chatbot"), { ssr: false });

/* Avani in the corner: her video (Avani, recorded for Bharat Organic Expo: public/intro.mp4, her studio backdrop
   taken out frame by frame — public/avani-alpha.webm, VP9 with transparency, as Moksha Voyage's), greeting the visitor
   and saying what she can help with, with her words as subtitles and a "Chat here" button under her. Safari can't show
   a see-through WebM, so there she stands in a small card (avani-card.mp4). She plays the moment the page is ready (no
   idle wait: the team, 14 Dec 2026, wanted her as quick as Moksha Voyage's), with her voice if the browser allows it,
   else from the visitor's first tap or key anywhere (until then she stands still, smiling, as when she rests). Not
   again after: once she has spoken (or the chat has been opened) she stays standing there, still (eyes open, a soft
   smile, hands together), also on the next pages — the drawn Moksha Voyage girl that stood here after the
   video is gone (the team, 14 Dec 2026: only Bharat Organic Expo's own Avani). */
const VIDEO_ALPHA = "/avani-alpha.webm";
const VIDEO_CARD = "/avani-card.mp4";
const POSTER = "/avani-poster.webp";

/* What she says (transcribed with OpenAI Whisper, word timestamps, 14 Dec 2026), a line at a time: each word with the
   second she starts it. She speaks Hindi; the subtitles show it in English letters (Hinglish), word for word, so each
   word still lights up as she says it. (She calls herself Avani, the chatbot's name everywhere since 14 Dec 2026.) */
const LINES: { end: number; words: [string, number][] }[] = [
  { end: 5.28, words: [["Namaskar,", 1.44], ["Bharat", 2.84], ["Organic", 3.16], ["Expo", 3.70], ["mein", 4.08], ["aapka", 4.24], ["swagat", 4.68], ["hai,", 5.12]] },
  { end: 6.78, words: [["Main", 5.74], ["Avani", 5.88], ["hoon.", 6.22]] },
  { end: 10.44, words: [["Agar", 7.82], ["aap", 7.86], ["apne", 8.00], ["brand", 8.32], ["ke", 8.68], ["liye", 8.92], ["stall", 9.02], ["book", 9.46], ["karna", 9.60], ["chahte", 9.96], ["hain,", 10.30]] },
  { end: 14.02, words: [["buyer", 11.00], ["ke", 11.30], ["taur", 11.46], ["par", 11.68], ["register", 11.82], ["karna", 12.28], ["chahte", 12.68], ["hain,", 13.04]] },
  { end: 16.74, words: [["ya", 14.02], ["expo", 14.18], ["ke", 14.62], ["baare", 14.78], ["mein", 14.98], ["kuch", 15.08], ["jaanna", 15.30], ["chahte", 15.66], ["hain,", 16.00]] },
  { end: 18.86, words: [["to", 16.80], ["mujhe", 16.88], ["aapki", 17.16], ["madad", 17.46], ["karke", 17.76], ["khushi", 18.10], ["hogi.", 18.52]] },
  { end: 23.98, words: [["Mujhse", 19.64], ["baat", 19.90], ["karne", 20.16], ["ke", 20.46], ["liye", 20.80], ["kripya", 20.84], ["neeche", 21.38], ["diye", 21.70], ["gaye", 21.98], ["chat", 22.22], ["button", 22.84], ["par", 23.16], ["click", 23.38], ["kijiye.", 23.60]] },
];
/* Her still pose, waiting to speak and after it: frame 585 (24.33 s), just after her last word — eyes open, a soft
   closed-lip smile, hands together (the team, 14 Dec 2026: not the video's last frames, eyes shut and teeth showing;
   nor her first second looped, it blinked). She stops here when she has said it all, so its end is never shown. */
const REST_AT = 24.35;

/** The video held still on her soft smile, silent */
const holdRest = (video: HTMLVideoElement) => {
  video.pause();
  video.muted = true;
  video.currentTime = REST_AT;
};
const GESTURES = ["pointerdown", "keydown", "touchend"] as const;

// She speaks once per page load (with her voice, once the browser allows it)
let spoken = false;

/** Music and the like pause while she talks (components/layout/MusicToggle) */
const announceVoice = (speaking: boolean) => window.dispatchEvent(new CustomEvent("moksha:voice", { detail: { speaking } }));

/** Safari (and every iPhone browser) can't show a WebM with transparency */
const seeThroughVideo = () => {
  const ua = navigator.userAgent;
  const apple = /iP(hone|ad|od)/.test(ua) || (/^((?!chrome|chromium|android|edg|crios|fxios).)*safari/i.test(ua) && !/chrome/i.test(ua));
  return !apple && document.createElement("video").canPlayType('video/webm; codecs="vp9"') !== "";
};

function VideoBot({
  hidden,
  leaving,
  onOpen,
  onDismiss,
  onDone,
}: {
  hidden: boolean;
  // Handing over to the drawn Avani: she fades and shrinks a little into her (see .vb-leaving)
  leaving: boolean;
  onOpen: (mode: OpenMode) => void;
  onDismiss: () => void;
  onDone: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [card, setCard] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // She rises from below the moment the page shows (as her picture; the video takes over in place)
  const [rising] = useState(true);
  // "idle": waiting to speak (still, smiling); "speaking"; "done": she has said it, and stands still, smiling
  const [phase, setPhase] = useState<"idle" | "speaking" | "done">("idle");
  const phaseRef = useRef<"idle" | "speaking" | "done">("idle");
  // Speaking without sound (the browser held it back): a tap anywhere starts her again, heard
  const [silent, setSilent] = useState(false);
  const [time, setTime] = useState(0);
  const voiceOnRef = useRef(false);

  const setPhaseBoth = (next: "idle" | "speaking" | "done") => {
    phaseRef.current = next;
    setPhase(next);
  };
  const voice = (on: boolean) => {
    if (voiceOnRef.current === on) return;
    voiceOnRef.current = on;
    announceVoice(on);
  };

  // Her video: asked for the moment she mounts, so she greets the visitor as soon as the page opens (no idle wait)
  useEffect(() => {
    setCard(!seeThroughVideo());
    setLoad(true);
  }, []);

  /** She stands still, smiling, silent */
  const rest = () => {
    setPhaseBoth("done");
    if (videoRef.current) holdRest(videoRef.current);
  };

  /** She says her lines from the start, with her voice; if the browser won't play sound yet, she waits smiling for a tap */
  const speak = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    setPhaseBoth("speaking");
    setSilent(false);
    voice(true);
    video.play().then(
      () => {
        spoken = true;
      },
      () => {
        // Sound not allowed yet: she stands still, smiling, until the visitor taps
        voice(false);
        setPhaseBoth("idle");
        setSilent(true);
        holdRest(video);
      }
    );
  };

  // Ready: she rises, then speaks (once per page load)
  const onReady = () => {
    if (ready) return;
    setReady(true);
    const video = videoRef.current;
    if (!video) return;
    if (!spoken && !hidden) speak();
    // Already heard on an earlier page (or the chat is open): she stands still, smiling
    else if (spoken) rest();
    else holdRest(video);
  };

  // She speaks from the visitor's first tap or key anywhere (when the browser held her voice back)
  useEffect(() => {
    if (!silent) return;
    const tap = (e: Event) => {
      // Her own buttons do their own thing
      if ((e.target as Element)?.closest?.(".vb-actions, .vb-stage, .sv-close")) return;
      speak();
    };
    GESTURES.forEach((type) => window.addEventListener(type, tap, { capture: true, once: true }));
    return () => GESTURES.forEach((type) => window.removeEventListener(type, tap, { capture: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silent]);

  /** Her buttons open the chat: she stops talking first (the chat has her voice now) */
  const open = (mode: OpenMode) => {
    videoRef.current?.pause();
    voice(false);
    setPhaseBoth("done");
    setSilent(false);
    onOpen(mode);
    onDone();
  };

  // While the chat is open she waits; back from it, she stands still, smiling
  const wasHiddenRef = useRef(false);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    if (hidden) {
      wasHiddenRef.current = true;
      video.pause();
      voice(false);
    } else if (wasHiddenRef.current) {
      wasHiddenRef.current = false;
      holdRest(video);
    }
  }, [hidden, ready]);

  useEffect(() => () => voice(false), []);

  const onTime = () => {
    const video = videoRef.current;
    if (!video) return;
    if (phaseRef.current !== "speaking") return;
    setTime(video.currentTime);
    // She has said it all: she stops on her soft smile (the video's last frames, eyes shut, are never shown)
    if (video.currentTime >= REST_AT) onEnded();
  };

  // Said all of it: she stands still, smiling, with "Chat here" under her
  const onEnded = () => {
    voice(false);
    setSilent(false);
    rest();
    onDone();
  };

  const line = phase === "speaking" ? LINES.find((l) => time < l.end && time >= l.words[0][1] - 0.15) : undefined;

  return (
    // Phones: above the bottom tab bar. Tablets and up: in the corner, left of the social buttons on the right edge.
    <div
      className={`sv-bot vb-bot ${ready ? "vb-ready" : ""} ${failed ? "mv-failed" : ""} ${rising && !leaving ? "vb-intro" : ""} ${leaving ? "vb-leaving" : ""} ${phase === "done" || silent ? "vb-rest" : ""} ${hidden ? "sv-hidden" : ""} ${card ? "vb-card" : ""} ${chatFont.className} right-1 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[45] md:right-2 md:bottom-0`}
      aria-hidden={hidden || undefined}
    >
      <button type="button" className="vb-stage" onClick={() => open("auto")} tabIndex={hidden ? -1 : 0} aria-label="Talk to Avani">
        {load && (
          <video
            ref={videoRef}
            className="vb-video"
            poster={POSTER}
            playsInline
            muted
            preload="auto"
            onCanPlay={onReady}
            onTimeUpdate={onTime}
            onEnded={onEnded}
            onError={() => {
              console.warn("[Avani] launcher video unavailable");
              setFailed(true);
            }}
          >
            <source src={card ? VIDEO_CARD : VIDEO_ALPHA} type={card ? "video/mp4" : "video/webm"} />
          </video>
        )}
        {/* Her first frame, in the page's HTML: she is there before the video (or the page's code) has loaded */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="vb-poster" src={POSTER} alt="" aria-hidden="true" draggable={false} fetchPriority="high" />
      </button>

      {!hidden && (
        <button type="button" onClick={onDismiss} aria-label="Hide Avani (she comes back when the page is reloaded)" title="Hide" className="sv-close">
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 3l6 6M9 3l-6 6" />
          </svg>
        </button>
      )}

      {/* Her voice held back by the browser: a tap anywhere (or here) and she says it all, heard */}
      {silent && phase === "idle" && ready && (
        <button type="button" className="vb-sound" onClick={() => speak()} tabIndex={hidden ? -1 : 0}>
          🔊 आवाज़ सुनें
        </button>
      )}

      {/* What she is saying */}
      {line && (
        <p className="vb-sub" lang="hi-Latn" key={line.end}>
          {line.words.map(([word, at]) => (
            <span key={at} className={time >= at ? "vb-said" : undefined}>
              {word}{" "}
            </span>
          ))}
        </p>
      )}

      <div className="vb-actions">
        <button type="button" className="vb-btn vb-talk" onClick={() => open("auto")} tabIndex={hidden ? -1 : 0}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z" />
          </svg>
          Chat here
        </button>
      </div>

      <span className="mv-fallback" aria-hidden>
        🌿
      </span>
    </div>
  );
}

/* Avani (bottom right) opens the chat. She is sent with the page, so she doesn't wait for the chat's code; that
   loads afterwards, when the page is idle, without the visitor noticing. She stays on the page (hidden) while the chat
   is open, so her video isn't loaded again each time. Her ✕ takes her (and the chat) off the page until it is
   reloaded. Opening and closing the chat is announced ("moksha:chat"), so the background music pauses for it. */
export const CHAT_EVENT = "moksha:chat";

export function ChatbotLauncher() {
  const [isOpen, setIsOpen] = useState(false);
  // ✕ pressed: gone for this visit only (back when the page is reloaded)
  const [dismissed, setDismissed] = useState(false);
  const [loadChat, setLoadChat] = useState(false);
  // Clicked before the chat's code had arrived: how to open it once it has
  const [clickedEarly, setClickedEarly] = useState<OpenMode | false>(false);
  // From the admin's Chatbot Manager: no chat at all when it is switched off (its launcher text isn't shown any more)
  const [settings, setSettings] = useState({ enabled: true, label: "" });
  const openChat = useRef<((mode?: OpenMode) => void) | null>(null);
  useEffect(() => {
    const load = () => setLoadChat(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(load, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(load, 3000);
    return () => clearTimeout(timer);
  }, []);

  const onOpen = (mode: OpenMode) => {
    if (openChat.current) openChat.current(mode);
    else {
      setLoadChat(true);
      setClickedEarly(mode);
    }
  };

  const setOpen = (open: boolean) => {
    setIsOpen(open);
    if (open) setClickedEarly(false);
    window.dispatchEvent(new CustomEvent(CHAT_EVENT, { detail: { open } }));
  };

  if (!settings.enabled || dismissed) return null;

  return (
    <>
      {/* Avani: her video, then she stays standing there (still), with "Chat here" under her */}
      <VideoBot hidden={isOpen} leaving={false} onOpen={onOpen} onDismiss={() => setDismissed(true)} onDone={() => undefined} />
      {loadChat && <Chatbot isOpen={isOpen} setIsOpen={setOpen} openRef={openChat} openAtOnce={clickedEarly} onConfig={setSettings} />}
    </>
  );
}
