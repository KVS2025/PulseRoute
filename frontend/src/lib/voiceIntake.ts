import type { Ambulance } from "./api";

export type VoiceParseResult = {
  ambulanceId?: string;
  speciality?: string;
  severity?: "Critical" | "Serious" | "Stable" | "Unknown";
  condition?: string;
  useGps?: boolean;
  matchedFields: string[];
};

type PatternRule = {
  value: string;
  patterns: RegExp[];
};

const SPECIALITY_RULES: PatternRule[] = [
  {
    value: "Burns",
    patterns: [
      /\b(burn|burns|burned|burnt|scald|fire injury|acid burn|electric shock|electrocution|electrical burn)\b/i,
      /जला|जल गया|आग/u,
    ],
  },
  {
    value: "Obstetrics",
    patterns: [
      /\b(pregnan\w*|labor|labour|delivery|maternity|contractions?|water broke|obstetric\w*|miscarriage|bleeding in pregnancy)\b/i,
      /गर्भवती|प्रसव|डिलीवरी/u,
    ],
  },
  {
    value: "Pediatrics",
    patterns: [
      /\b(pediatric\w*|paediatric\w*|child|toddler|infant|newborn|baby|kid|minor child|\b([1-9]|1[0-2])\s*(yr|yrs|year|years)\s*old\b)\b/i,
      /बच्चा|बच्चे|शिशु/u,
    ],
  },
  {
    value: "Cardiology",
    patterns: [
      /\b(cardiac|cardiology|heart|chest pain|chest tightness|chest pressure|angina|palpitation\w*|myocardial|left arm pain|coronary)\b/i,
      /दिल|हार्ट|सीने में दर्द|छाती में दर्द/u,
    ],
  },
  {
    value: "Neurology",
    patterns: [
      /\b(neuro\w*|stroke|brain|seizure\w*|convulsion\w*|fits?|unconscious|fainted|fainting|paralys\w*|slurred speech|facial droop|headache severe|coma)\b/i,
      /ब्रेन|स्ट्रोक|बेहोश|दौरा|लकवा/u,
    ],
  },
  {
    value: "Pulmonology",
    patterns: [
      /\b(pulmo\w*|breath\w*|shortness of breath|difficulty breathing|can'?t breathe|asthma|lung\w*|oxygen low|hypoxia|spo2|choking|suffocat\w*|wheezing|respiratory)\b/i,
      /सांस|दमा|ऑक्सीजन|फेफड़े/u,
    ],
  },
  {
    value: "Orthopedics",
    patterns: [
      /\b(ortho\w*|fracture\w*|broken bone|broken leg|broken arm|broken hand|broken rib|bone|dislocat\w*|sprain\w*|joint|spine injury|hip injury|twisted ankle)\b/i,
      /हड्डी|फ्रैक्चर|टूटी/u,
    ],
  },
  {
    value: "Trauma",
    patterns: [
      /\b(trauma|road accident|car accident|bike accident|accident|crash|collision|hit by|run over|fall from|stab\w*|gunshot|bleeding heavily|heavy bleeding|major injury|head injury|wound|laceration|crush injury)\b/i,
      /एक्सीडेंट|दुर्घटना|चोट|खून/u,
    ],
  },
  {
    value: "Gastroenterology",
    patterns: [
      /\b(gastro\w*|liver|hepat\w*|stomach|abdomen|abdominal|digestive|vomiting blood|vomit\w*|jaundice|pancreat\w*|bowel|ulcer)\b/i,
      /पेट|लिवर|उल्टी/u,
    ],
  },
  {
    value: "Nephrology",
    patterns: [
      /\b(nephro\w*|kidney\w*|renal|dialysis|urine blocked|urinary)\b/i,
      /किडनी|डायलिसिस/u,
    ],
  },
  {
    value: "General Emergency",
    patterns: [
      /\b(general emergency|general|fever|high fever|weakness|dizziness|dizzy|dehydrat\w*|allergic|allergy|poison\w*|snake bite|overdose)\b/i,
      /बुखार|चक्कर|कमजोरी/u,
    ],
  },
  {
    value: "Not Sure / Unknown",
    patterns: [
      /\b(not sure|unsure|don'?t know|do not know|unknown condition|unknown concern|unclear)\b/i,
      /पता नहीं|मालूम नहीं/u,
    ],
  },
];

const SEVERITY_RULES: Array<{ value: "Critical" | "Serious" | "Stable" | "Unknown"; patterns: RegExp[] }> = [
  {
    value: "Critical",
    patterns: [
      /\b(critical|life[- ]threatening|code red|unresponsive|cardiac arrest|not breathing|no pulse|severe|very urgent|emergency priority|dying|immediate)\b/i,
      /गंभीर|क्रिटिकल|तुरंत|खतरे में/u,
    ],
  },
  {
    value: "Serious",
    patterns: [
      /\b(serious|urgent|moderate|bad|worsening|heavy|acute|unstable|high priority)\b/i,
      /सीरियस|जरूरी|बढ़ रहा/u,
    ],
  },
  {
    value: "Stable",
    patterns: [
      /\b(stable|mild|minor|conscious|alert|walking|calm|okay|normal|low priority)\b/i,
      /स्थिर|स्टेबल|सामान्य|हल्का/u,
    ],
  },
  {
    value: "Unknown",
    patterns: [/\b(unknown severity|severity unknown|not sure about severity)\b/i],
  },
];

const GPS_PATTERN = /\b(use my location|current location|my location|use gps|gps location|auto locate|detect location)\b/i;

function matchAmbulance(text: string, ambulances: Ambulance[]): string | undefined {
  const normalized = text.toLowerCase();
  for (const unit of ambulances) {
    const idLower = unit.id.toLowerCase();
    const numeric = unit.id.replace(/\D/g, "");
    const areaPart = unit.call_sign.split("·")[1]?.trim().toLowerCase() ?? "";

    if (normalized.includes(idLower)) return unit.id;
    if (numeric && new RegExp(`\\b(unit|ambulance|amb|van|vehicle)?\\s*${numeric}\\b`, "i").test(text)) {
      // Avoid matching a bare age like "104" unless "unit/amb" or exact 3-digit unit number
      if (numeric.length >= 3 || new RegExp(`\\b(unit|ambulance|amb)\\s*${numeric}\\b`, "i").test(text)) {
        return unit.id;
      }
    }
    if (areaPart && areaPart.length >= 4 && new RegExp(`\\b${areaPart}\\b`, "i").test(text)) {
      // Only match area name if user said "from <area>", "unit <area>", or "ambulance <area>"
      if (new RegExp(`\\b(unit|ambulance|amb|from|at|in|near)\\s+${areaPart}\\b`, "i").test(text)) {
        return unit.id;
      }
    }
  }
  return undefined;
}

export function parseVoiceCommand(rawTranscript: string, ambulances: Ambulance[]): VoiceParseResult {
  const transcript = rawTranscript.trim().replace(/\s+/g, " ");
  if (!transcript) return { matchedFields: [] };

  const result: VoiceParseResult = {
    matchedFields: [],
  };

  const matchedAmb = matchAmbulance(transcript, ambulances);
  if (matchedAmb) {
    result.ambulanceId = matchedAmb;
    result.matchedFields.push(`Unit: ${matchedAmb}`);
  }

  for (const rule of SPECIALITY_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(transcript))) {
      result.speciality = rule.value;
      result.matchedFields.push(`Concern: ${rule.value}`);
      break;
    }
  }

  for (const rule of SEVERITY_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(transcript))) {
      result.severity = rule.value;
      result.matchedFields.push(`Severity: ${rule.value}`);
      break;
    }
  }

  if (GPS_PATTERN.test(transcript)) {
    result.useGps = true;
    result.matchedFields.push("Pickup: GPS requested");
  }

  // Save a concise condition note capped at backend's 240-char limit
  const cleanedNote = transcript
    .replace(/\b(use my location|current location|use gps|gps location|auto locate|detect location)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[,.\s]+|[,.\s]+$/g, "")
    .slice(0, 240);

  if (cleanedNote) {
    result.condition = cleanedNote;
    result.matchedFields.push("Note saved");
  }

  return result;
}

// Lightweight Web Speech API typings (not always present in default TS DOM lib)
export type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};

export type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function getDefaultSpeechLang(): "en-IN" | "hi-IN" {
  try {
    const saved = localStorage.getItem("pulseroute-language");
    if (saved === "hi") return "hi-IN";
  } catch {
    // Ignore storage access errors
  }
  return "en-IN";
}
