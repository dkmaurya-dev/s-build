import React, { useState, useEffect } from "react";

interface TextToSpeechProps {
  text: string;
}

const TextToSpeech: React.FC<TextToSpeechProps> = ({ text }) => {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [utterances, setUtterances] = useState<SpeechSynthesisUtterance[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [isFirefoxEngine, setIsFirefoxEngine] = useState<boolean>(false);

  useEffect(() => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const cleanedText = text.replaceAll("#", "");
const sentences = cleanedText.match(/[^.!?]+[.!?]+/g) || [cleanedText];


    const newUtterances = sentences.map((sentence, index) => {
      const u = new SpeechSynthesisUtterance(sentence.trim());
      u.rate = 1.1;

      u.onend = () => {
        const nextIndex = index + 1;
        setCurrentIndex(nextIndex);
        setProgress((nextIndex / sentences.length) * 100);

        if (nextIndex < sentences.length) {
          synth.speak(newUtterances[nextIndex]);
        } else {
          setIsPaused(false); // Done
        }
      };

      return u;
    });

    setUtterances(newUtterances);
    setCurrentIndex(0);
    setProgress(0);

    return () => synth.cancel();
  }, [text]);
  useEffect(() => {
    // const isChrome =
      // /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
    const isFirefox = /Firefox/.test(navigator.userAgent);

    if (isFirefox) {
      setIsFirefoxEngine(true);
      //   alert("⚠️ For best voice quality and proper controls, please use Google Chrome.");
    }
  }, []);

  const handlePlay = () => {
    const synth = window.speechSynthesis;

    if (utterances.length === 0) return;

    if (synth.speaking && isPaused) {
      synth.resume();
    } else if (!synth.speaking) {
      setProgress((currentIndex / utterances.length) * 100);
      synth.speak(utterances[currentIndex]);
    }

    setIsPaused(true);
  };

  const handlePause = () => {
    window.speechSynthesis.pause();
    setIsPaused(true);
  };

  const handleStop = () => {
    window.speechSynthesis.cancel();
    setIsPaused(false);
    setProgress(0);
    setCurrentIndex(0);
  };
  return isFirefoxEngine ? (
    ""
  ) : (
    <div style={{ maxWidth: 600, fontFamily: "sans-serif" }}>
      <div style={{ marginBottom: 16, display: "flex", gap: 12 }}>
        <button
          onClick={handlePlay}
          style={{
            padding: "10px 20px",
            backgroundColor: "#4CAF50",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            transition: "background-color 0.3s",
          }}
          onMouseOver={(e) =>
            (e.currentTarget.style.backgroundColor = "#45a049")
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.backgroundColor = "#4CAF50")
          }
        >
          {isPaused ? "Resume" : "Play"}
        </button>

        <button
          onClick={handlePause}
          style={{
            padding: "10px 20px",
            backgroundColor: "#fbc02d",
            color: "#212121",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            transition: "background-color 0.3s",
          }}
          onMouseOver={(e) =>
            (e.currentTarget.style.backgroundColor = "#f9a825")
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.backgroundColor = "#fbc02d")
          }
        >
          Pause
        </button>

        <button
          onClick={handleStop}
          style={{
            padding: "10px 20px",
            backgroundColor: "#f44336",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
            transition: "background-color 0.3s",
          }}
          onMouseOver={(e) =>
            (e.currentTarget.style.backgroundColor = "#d32f2f")
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.backgroundColor = "#f44336")
          }
        >
          Stop
        </button>
      </div>

      {/* Progress Bar */}
      <div style={{ height: 8, background: "#eee", borderRadius: 4 }}>
        <div
          style={{
            width: `${progress}%`,
            background: "#3f51b5",
            height: "100%",
            borderRadius: 4,
            transition: "width 0.2s ease",
          }}
        />
      </div>
    </div>
  );
};

export default TextToSpeech;
