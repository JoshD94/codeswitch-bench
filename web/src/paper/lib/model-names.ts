// Display names from the team dashboard (JoshD94/codeswitch-bench scripts/build_site_data.py).
export const modelDisplayNames: Record<string, string> = {
  "elevenlabs-scribe-v3": "ElevenLabs Scribe v3",
  "gemini-3.5-transcribe": "Gemini 3.5 Transcribe",
  "mai-transcribe-2": "Azure MAI-Transcribe-2",
  "gpt-4o-transcribe": "OpenAI gpt-4o-transcribe",
  "gpt-transcribe": "OpenAI gpt-transcribe",
  "voxtral-mini-transcribe-3": "Mistral Voxtral Mini Transcribe",
  "google-chirp-3": "Google Chirp 3",
  "gladia-solaria-1": "Gladia Solaria-1",
  "assemblyai-stt-3.7": "AssemblyAI Universal 3.7",
  "grok-stt": "xAI Grok STT",
  "speechmatics-melia-1": "Speechmatics Melia-1",
  "deepgram-nova-3": "Deepgram Nova-3",
  "soniox-stt-async": "Soniox stt-async-v6",
  "whisper-large-v3": "Whisper large-v3",
  "whisper-large-v3-turbo": "Whisper large-v3-turbo",
  "groq-whisper-large-v3-turbo": "Whisper large-v3-turbo (Groq API)",
  "qwen3-asr-1.7b": "Qwen3-ASR 1.7B",
  "fun-asr-mlt-nano": "Fun-ASR-MLT-Nano",
  "qwen3-asr-0.6b": "Qwen3-ASR 0.6B",
  "wispr-flow": "Wispr Flow",
  "paraformer-zh": "Paraformer-zh",
  "sensevoice-small": "SenseVoice Small",
  "omnilingual-ctc-300m": "Omnilingual CTC 300M",
};

export function modelName(id: string): string {
  return modelDisplayNames[id] ?? id;
}
