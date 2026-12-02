import { audioFiles } from './audio-map.js';

const player = new Audio();
player.preload = 'none';
let currentRequest = 0;
let utterance;

export async function playPronunciation(text, reportError) {
  const request = ++currentRequest;
  const synthesis = window.speechSynthesis;
  player.pause();
  if (utterance) {
    synthesis.cancel();
    utterance = undefined;
  }

  const file = Object.hasOwn(audioFiles, text) ? audioFiles[text] : undefined;
  if (file) {
    try {
      player.src = file;
      await player.play();
      return;
    } catch {
      if (request !== currentRequest) return;
    }
  }

  const voice = synthesis?.getVoices().find(({ lang }) => /^ar(?:[-_]|$)/i.test(lang));
  if ((voice || (!file && synthesis)) && typeof SpeechSynthesisUtterance === 'function') {
    utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'ar-SA';
    utterance.onerror = () => {
      if (request === currentRequest) reportError('Audio gagal diputar. Silakan coba lagi.');
    };
    synthesis.speak(utterance);
    return;
  }

  reportError('Audio gagal diputar. Silakan coba lagi.');
}
