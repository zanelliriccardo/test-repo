import React, { useState, useRef } from "react";

export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [transcribedText, setTranscribedText] = useState("");
  const [improvedText, setImprovedText] = useState("");
  const [loading, setLoading] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // 🎙️ Avvia registrazione
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
      };

      mediaRecorder.start();
      setRecording(true);
    } catch (err) {
      alert("Errore nell'accesso al microfono.");
      console.error(err);
    }
  };

  // ⏹️ Ferma registrazione
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  // 🧠 Chiama OpenAI API per trascrizione e miglioramento
  const handleTranscribeAndImprove = async () => {
    if (!apiKey) return alert("Inserisci la tua OpenAI API key.");
    if (!audioBlob) return alert("Registra o carica un file audio.");
    setLoading(true);
    setTranscribedText("");
    setImprovedText("");

    try {
      // 1️⃣ Trascrizione con Whisper
      const formData = new FormData();
      formData.append("file", audioBlob, "audio.webm");
      formData.append("model", "gpt-4o-mini-transcribe");

      const whisperResponse = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: formData,
      });

      const whisperData = await whisperResponse.json();
      const text = whisperData.text;
      setTranscribedText(text);

      // 2️⃣ Miglioramento testo con GPT
      const prompt = `Migliora questo testo trascritto da audio, correggendo errori grammaticali e rendendolo più naturale ma senza cambiare il significato:\n\n${text}`;

      const gptResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const gptData = await gptResponse.json();
      const improved = gptData.choices?.[0]?.message?.content || "";
      setImprovedText(improved);
    } catch (err) {
      console.error(err);
      alert("Errore durante la chiamata a OpenAI.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center p-6">
      <div className="bg-white shadow-xl rounded-2xl p-6 max-w-xl w-full space-y-6">
        <h1 className="text-2xl font-bold text-center text-indigo-700">
          🎤 Voice → Text → Improve
        </h1>

        {/* 🔑 API Key */}
        <div>
          <label className="block text-gray-700 font-medium mb-1">
            OpenAI API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            className="w-full border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-indigo-400"
          />
        </div>

        {/* 🎙️ Registrazione e Upload */}
        <div className="flex flex-col items-center space-y-3">
          <button
            onClick={recording ? stopRecording : startRecording}
            className={`px-5 py-2 rounded-xl text-white font-medium transition ${
              recording ? "bg-red-600 hover:bg-red-700" : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {recording ? "⏹️ Ferma registrazione" : "🎙️ Avvia registrazione"}
          </button>

          <span className="text-sm text-gray-500">Oppure carica un file audio</span>

          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setAudioBlob(e.target.files[0])}
            className="block w-full text-sm text-gray-600"
          />
        </div>

        {/* 🚀 Pulsante azione */}
        <div className="flex justify-center">
          <button
            onClick={handleTranscribeAndImprove}
            disabled={!audioBlob || loading}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl disabled:opacity-50"
          >
            {loading ? "Elaborazione..." : "Trascrivi e Migliora"}
          </button>
        </div>

        {/* 🧾 Output */}
        {(transcribedText || improvedText) && (
          <div className="space-y-3">
            {transcribedText && (
              <div>
                <h2 className="font-semibold text-gray-700">🗣️ Testo originale:</h2>
                <p className="bg-gray-50 p-3 rounded-lg text-gray-800 whitespace-pre-line">
                  {transcribedText}
                </p>
              </div>
            )}
            {improvedText && (
              <div>
                <h2 className="font-semibold text-gray-700">✨ Testo migliorato:</h2>
                <p className="bg-green-50 p-3 rounded-lg text-gray-800 whitespace-pre-line">
                  {improvedText}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
