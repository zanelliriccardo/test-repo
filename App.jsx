import React, { useState, useRef } from "react";
import { motion } from "framer-motion";

export default function App() {
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [transcribed, setTranscribed] = useState("");
  const [improved, setImproved] = useState("");
  const [loading, setLoading] = useState(false);
  const mediaRecorder = useRef(null);
  const chunks = useRef([]);

  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder.current = new MediaRecorder(stream);
    chunks.current = [];

    mediaRecorder.current.ondataavailable = (e) => chunks.current.push(e.data);
    mediaRecorder.current.onstop = () => {
      const blob = new Blob(chunks.current, { type: "audio/webm" });
      setAudioBlob(blob);
    };

    mediaRecorder.current.start();
    setRecording(true);
  };

  const stopRecording = () => {
    mediaRecorder.current.stop();
    setRecording(false);
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return alert("Nessun audio registrato!");
    setLoading(true);
    setTranscribed("");
    setImproved("");

    try {
      const res = await fetch("https://my-function-app.azurewebsites.net/api/process_audio", {
        method: "POST",
        body: audioBlob,
      });

      if (!res.ok) throw new Error("Errore API");
      const data = await res.json();
      setTranscribed(data.transcribed);
      setImproved(data.improved);
    } catch (err) {
      console.error(err);
      alert("Errore durante l'elaborazione");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center p-6">
      <motion.div
        className="w-full max-w-2xl bg-white shadow-xl rounded-2xl p-6 space-y-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-semibold text-center text-gray-800">
          🎙️ Voice to Text Cleaner
        </h1>

        <div className="flex justify-center space-x-4">
          {!recording ? (
            <button
              onClick={startRecording}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
            >
              Avvia registrazione
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              Ferma registrazione
            </button>
          )}

          <button
            onClick={handleTranscribe}
            disabled={!audioBlob || loading}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl"
          >
            {loading ? "Elaborazione..." : "Trascrivi e migliora"}
          </button>
        </div>

        {(transcribed || improved) && (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="border rounded-xl p-4 bg-gray-50">
              <h2 className="font-semibold text-gray-700 mb-2">🗣️ Testo originale</h2>
              <p className="text-gray-600 whitespace-pre-line">{transcribed}</p>
            </div>

            <div className="border rounded-xl p-4 bg-gray-50">
              <h2 className="font-semibold text-gray-700 mb-2">✨ Testo migliorato</h2>
              <p className="text-gray-800 whitespace-pre-line">{improved}</p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
