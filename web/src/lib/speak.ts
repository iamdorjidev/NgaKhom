// Text-to-speech for the persistent "read this to me" icon. Falls back to a no-op
// on browsers/devices without speech synthesis support.
export function speak(text: string, lang: "en" | "dz") {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === "dz" ? "dz" : "en-US";
  window.speechSynthesis.speak(utterance);
}
