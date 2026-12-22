import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Keyboard, Mic, MicOff, RotateCcw, Send, Volume2 } from "lucide-react";
import type { Ambulance } from "../lib/api";
import {
  getDefaultSpeechLang,
  getSpeechRecognitionCtor,
  isSpeechRecognitionSupported,
  parseVoiceCommand,
  type SpeechRecognitionLike,
  type VoiceParseResult,
} from "../lib/voiceIntake";

type Props = {
  ambulances: Ambulance[];
  onApply: (parsed: VoiceParseResult, rawTranscript: string) => void;
  disabled?: boolean;
};

async function detectBraveBrowser(): Promise<boolean> {
  try {
    const nav = navigator as Navigator & { brave?: { isBrave?: () => Promise<boolean> } };
    if (nav.brave?.isBrave) return await nav.brave.isBrave();
  } catch {
    // Ignore detection errors
  }
  return false;
}

export default function VoiceIntakeBar({ ambulances, onApply, disabled = false }: Props) {
  const supported = isSpeechRecognitionSupported();
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef("");
  const commandInputRef = useRef<HTMLInputElement | null>(null);

  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<"en-IN" | "hi-IN">(getDefaultSpeechLang);
  const [interimText, setInterimText] = useState("");
  const [lastTranscript, setLastTranscript] = useState("");
  const [lastMatches, setLastMatches] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [showTextBox, setShowTextBox] = useState(!supported);
  const [commandDraft, setCommandDraft] = useState("");
  const [isBrave, setIsBrave] = useState(false);

  useEffect(() => {
    void detectBraveBrowser().then(setIsBrave);
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  function applyCommandText(text: string) {
    const clean = text.trim();
    if (!clean) return;
    setError("");
    setLastTranscript(clean);
    const parsed = parseVoiceCommand(clean, ambulances);
    setLastMatches(parsed.matchedFields);
    onApply(parsed, clean);
  }

  function stopListening() {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    setListening(false);
  }

  function startListening() {
    setError("");
    setInterimText("");
    finalTranscriptRef.current = "";

    if (!window.isSecureContext) {
      setShowTextBox(true);
      setError("Microphone requires http://localhost:5173 or HTTPS. Use the dictation box below (press Win + H).");
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setShowTextBox(true);
      setError("Built-in mic recognition is unavailable in this browser. Press Win + H in the box below or use Chrome/Edge.");
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = lang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
      };

      recognition.onresult = (event) => {
        let interim = "";
        let finalChunk = finalTranscriptRef.current;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript ?? "";
          if (event.results[i].isFinal) {
            finalChunk = `${finalChunk} ${piece}`.trim();
          } else {
            interim += piece;
          }
        }

        finalTranscriptRef.current = finalChunk;
        setInterimText(interim.trim());

        const combined = `${finalChunk} ${interim}`.trim();
        if (combined) setLastTranscript(combined);
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setError("Microphone permission denied. Allow mic access in your browser site settings and retry.");
        } else if (event.error === "no-speech") {
          setError("No speech detected. Tap the mic and speak clearly.");
        } else if (event.error === "audio-capture") {
          setError("No microphone found on this device.");
        } else if (event.error === "network") {
          setShowTextBox(true);
          if (!navigator.onLine) {
            setError("You appear to be offline. Reconnect or use the box below (Win + H works offline/via Windows).");
          } else if (isBrave) {
            setError("Brave blocks browser cloud speech recognition. Open in Chrome/Edge for one-tap mic, or click below and press Win + H.");
          } else {
            setError("Browser cloud speech service was blocked or unreachable (common in Brave, Opera, Vivaldi, or embedded previews). Use Chrome/Edge, or click the box below and press Win + H.");
          }
          window.setTimeout(() => commandInputRef.current?.focus(), 60);
        } else if (event.error !== "aborted") {
          setError(`Voice input stopped (${event.error}). Try again or use the dictation box below.`);
        }
      };

      recognition.onend = () => {
        setListening(false);
        setInterimText("");
        const finalText = finalTranscriptRef.current.trim();
        if (!finalText) return;
        applyCommandText(finalText);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setShowTextBox(true);
      setError("Could not start microphone. Try again or use the dictation box below (Win + H).");
    }
  }

  function submitDraft() {
    if (!commandDraft.trim()) return;
    applyCommandText(commandDraft);
    setCommandDraft("");
  }

  function resetVoice() {
    stopListening();
    setLastTranscript("");
    setInterimText("");
    setLastMatches([]);
    setCommandDraft("");
    setError("");
  }

  const displayText = listening ? `${finalTranscriptRef.current} ${interimText}`.trim() : lastTranscript;

  return (
    <div className={`voice-intake ${listening ? "voice-intake--listening" : ""}`}>
      <div className="voice-intake__row">
        <button
          type="button"
          className={`voice-mic-btn ${listening ? "voice-mic-btn--active" : ""}`}
          onClick={listening ? stopListening : startListening}
          disabled={disabled || !supported}
          aria-pressed={listening}
          aria-label={listening ? "Stop voice input" : "Start voice input"}
          title={supported ? (listening ? "Tap to stop" : "Tap to speak requirements") : "Voice input unavailable in this browser"}
        >
          {listening && <span className="voice-mic-ring" aria-hidden="true" />}
          {listening ? <MicOff size={19} /> : <Mic size={19} />}
        </button>

        <div className="voice-intake__copy">
          <div className="voice-intake__head">
            <strong>
              <Volume2 size={13} />
              {listening ? "Listening… speak now" : "Voice fill for driver"}
            </strong>
            <div className="voice-controls-right">
              <div className="voice-lang-toggle" role="group" aria-label="Voice recognition language">
                <button
                  type="button"
                  className={lang === "en-IN" ? "is-active" : ""}
                  onClick={() => setLang("en-IN")}
                  disabled={listening}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={lang === "hi-IN" ? "is-active" : ""}
                  onClick={() => setLang("hi-IN")}
                  disabled={listening}
                >
                  HI
                </button>
              </div>
              <button
                type="button"
                className={`voice-clear-btn ${showTextBox ? "is-active" : ""}`}
                onClick={() => {
                  setShowTextBox((v) => !v);
                  window.setTimeout(() => commandInputRef.current?.focus(), 40);
                }}
                title="Dictate with Win + H or type command"
                aria-label="Toggle dictation text box"
              >
                <Keyboard size={14} />
              </button>
            </div>
          </div>
          {!supported ? (
            <p>Press <b>Win + H</b> inside the box below to dictate, or open in Chrome/Edge.</p>
          ) : (
            <p>
              {listening
                ? "Speak unit, concern, severity, and notes—stops automatically on pause."
                : 'Tap mic & say e.g. "Unit 104, critical chest pain, use my location"'}
            </p>
          )}
        </div>

        {(lastTranscript || error) && !listening && (
          <button
            type="button"
            className="voice-clear-btn"
            onClick={resetVoice}
            title="Clear transcript"
            aria-label="Clear voice transcript"
          >
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      {showTextBox && (
        <div className="voice-fallback-row">
          <input
            ref={commandInputRef}
            type="text"
            value={commandDraft}
            onChange={(e) => setCommandDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submitDraft();
              }
            }}
            placeholder='Press Win + H to dictate, or type: "Unit 104, critical chest pain"'
            aria-label="Voice dictation or command text"
          />
          <button
            type="button"
            className="voice-apply-btn"
            onClick={submitDraft}
            disabled={disabled || !commandDraft.trim()}
          >
            <Send size={13} /> Fill
          </button>
        </div>
      )}

      {displayText && (
        <div className="voice-transcript" aria-live="polite">
          “{displayText}”
        </div>
      )}

      {lastMatches.length > 0 && !listening && (
        <div className="voice-matches">
          {lastMatches.map((label) => (
            <span key={label} className="voice-match-chip">
              <Check size={11} /> {label}
            </span>
          ))}
          <small className="voice-review-note">Review fields below before submitting.</small>
        </div>
      )}

      {error && (
        <div className="voice-error" role="alert">
          <AlertCircle size={13} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
