import type { AccentPreference } from '@contracts/models';

export type VoiceAvailability = 'exact' | 'fallback' | 'unavailable';

export interface SpeechDiagnostics {
  supported: boolean;
  ukStatus: VoiceAvailability;
  usStatus: VoiceAvailability;
  ukVoiceName: string | null;
  usVoiceName: string | null;
}

export interface SpeakResult {
  ok: boolean;
  source: 'audio_url' | 'speech_synthesis' | 'unavailable';
  usedFallbackVoice: boolean;
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  accent: AccentPreference
): { voice: SpeechSynthesisVoice | null; availability: VoiceAvailability } {
  if (voices.length === 0) {
    return { voice: null, availability: 'unavailable' };
  }
  const targetLang = accent === 'uk' ? 'en-gb' : 'en-us';
  const exact = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === targetLang);
  if (exact) {
    return { voice: exact, availability: 'exact' };
  }
  const prefixMatch = voices.find((v) =>
    v.lang.toLowerCase().replace('_', '-').startsWith(targetLang)
  );
  if (prefixMatch) {
    return { voice: prefixMatch, availability: 'exact' };
  }
  const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (anyEn) {
    return { voice: anyEn, availability: 'fallback' };
  }
  return { voice: null, availability: 'unavailable' };
}

export function getSpeechDiagnostics(): SpeechDiagnostics {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      ukStatus: 'unavailable',
      usStatus: 'unavailable',
      ukVoiceName: null,
      usVoiceName: null,
    };
  }
  const voices = window.speechSynthesis.getVoices();
  const uk = pickVoice(voices, 'uk');
  const us = pickVoice(voices, 'us');
  return {
    supported: true,
    ukStatus: uk.availability,
    usStatus: us.availability,
    ukVoiceName: uk.voice?.name ?? null,
    usVoiceName: us.voice?.name ?? null,
  };
}

export async function speakEnglish(
  text: string,
  accent: AccentPreference,
  customAudioUrl?: string
): Promise<SpeakResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, source: 'unavailable', usedFallbackVoice: false };
  }

  if (customAudioUrl && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(customAudioUrl);
      await audio.play();
      return { ok: true, source: 'audio_url', usedFallbackVoice: false };
    } catch {
      // Fall through to Web Speech API if custom audio fails
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { ok: false, source: 'unavailable', usedFallbackVoice: false };
  }

  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const picked = pickVoice(voices, accent);

  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = accent === 'uk' ? 'en-GB' : 'en-US';
  if (picked.voice) {
    utterance.voice = picked.voice;
  }
  utterance.rate = 0.96;
  synth.speak(utterance);

  return {
    ok: true,
    source: 'speech_synthesis',
    usedFallbackVoice: picked.availability !== 'exact',
  };
}
