import React, { useEffect, useState, useRef } from "react";
import "./App.css";

import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, set, get } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyC8p0XVNJNDEzp-Tu7t1ow-ANmnMcOVgOU",
  authDomain: "agri-62422.firebaseapp.com",
  databaseURL: "https://agri-62422-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "agri-62422",
  storageBucket: "agri-62422.firebasestorage.app",
  messagingSenderId: "652731320477",
  appId: "1:652731320477:web:14f04f962b56e861c72c74",
  measurementId: "G-PDJ5LC1X3Y"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

function App() {

  const [sensor, setSensor] = useState({
    temperature: 0,
    humidity: 0,
    soil: "Loading"
  });

  const [pump, setPump] = useState("OFF");

  const [servoAngle, setServoAngle] = useState(0);

  const [rainTomorrow, setRainTomorrow] = useState("NO");

  const [voiceText, setVoiceText] = useState("");

  const [isListening, setIsListening] = useState(false);

  const recognitionRef = useRef(null);

  const audioRef = useRef(null);

  const [ai, setAi] = useState({
    detected: "SAFE",
    status: "SAFE"
  });

  // ---------------- SPEAK FUNCTION ----------------

  const speakText = (text) => {

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-US";

    speech.volume = 1;

    speech.rate = 1;

    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
  };

  // ---------------- LOAD AUDIO ----------------

  useEffect(() => {

    audioRef.current = new Audio(
      "https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg"
    );

  }, []);

  // ---------------- FIREBASE ----------------

  useEffect(() => {

    const createDefaults = async () => {

      const snapshot = await get(ref(db));

      if (!snapshot.exists()) {

        await set(ref(db), {

          sensor: {
            temperature: 0,
            humidity: 0,
            soil: "Loading"
          },

          robot: {
            command: "STOP",
            voice_command: "STOP"
          },

          pump: {
            status: "OFF"
          },

          servo: {
            angle: 0
          },

          weather: {
            rainTomorrow: "NO"
          },

          ai: {
            detected: "SAFE",
            status: "SAFE"
          }
        });
      }
    };

    createDefaults();

    // ---------------- SENSOR ----------------

    onValue(ref(db, "sensor"), (snapshot) => {

      if (snapshot.exists()) {

        const data = snapshot.val();

        setSensor(data);
      }
    });

    // ---------------- PUMP ----------------

    onValue(ref(db, "pump/status"), (snapshot) => {

      if (snapshot.exists()) {

        setPump(snapshot.val());
      }
    });

    // ---------------- SERVO ----------------

    onValue(ref(db, "servo/angle"), (snapshot) => {

      if (snapshot.exists()) {

        setServoAngle(snapshot.val());
      }
    });

    // ---------------- WEATHER ----------------

    onValue(ref(db, "weather/rainTomorrow"), (snapshot) => {

      if (snapshot.exists()) {

        setRainTomorrow(snapshot.val());
      }
    });

    // ---------------- AI ALERT ----------------

    onValue(ref(db, "ai"), (snapshot) => {

      if (snapshot.exists()) {

        const data = snapshot.val();

        setAi(data);

        if (data.status === "DANGER") {

          if (audioRef.current) {

            audioRef.current.play();
          }

          speakText(
            "Warning " +
            data.detected +
            " detected"
          );

        } else {

          speakText("System is safe");
        }
      }
    });

  }, []);

  // ---------------- REFRESH SPEAK ----------------

  useEffect(() => {

    const timer = setTimeout(() => {

      speakText(
        "Temperature " +
        sensor.temperature +
        " degree Celsius"
      );

      setTimeout(() => {

        speakText(
          "Humidity " +
          sensor.humidity +
          " percent"
        );

      }, 3000);

      setTimeout(() => {

        speakText(
          "Soil is " +
          sensor.soil
        );

      }, 6000);

      setTimeout(() => {

        if (rainTomorrow === "YES") {

          speakText(
            "Rain may come tomorrow"
          );

        } else {

          speakText(
            "No rain tomorrow"
          );
        }

      }, 9000);

      setTimeout(() => {

        if (ai.status === "DANGER") {

          speakText(
            "Warning " +
            ai.detected +
            " detected"
          );

        } else {

          speakText(
            "System is safe"
          );
        }

      }, 12000);

      setTimeout(() => {

        speakText(
          "Water pump is " +
          pump
        );

      }, 15000);

    }, 2000);

    return () => clearTimeout(timer);


  }, [
  ai.detected,
  ai.status,
  pump,
  rainTomorrow,
  sensor.humidity,
  sensor.soil,
  sensor.temperature
]);

  // ---------------- ROBOT ----------------

  const sendCommand = (cmd) => {

    set(ref(db, "robot/command"), cmd);

    speakText(
      "Robot moving " + cmd
    );
  };

  // ---------------- VOICE COMMAND ----------------

  const startVoice = () => {

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {

      alert("Speech Recognition Not Supported");

      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;

    recognition.interimResults = false;

    recognition.lang = "en-US";

    recognitionRef.current = recognition;

    recognition.start();

    setIsListening(true);

    recognition.onstart = () => {

      setVoiceText("🎤 Listening...");

      speakText("Voice control started");
    };

    recognition.onresult = (event) => {

      const text =
        event.results[event.results.length - 1][0]
          .transcript
          .toUpperCase();

      setVoiceText(text);

      let command = "STOP";

      if (text.includes("FORWARD")) {
        command = "FORWARD";
      }

      else if (text.includes("BACKWARD")) {
        command = "BACKWARD";
      }

      else if (text.includes("LEFT")) {
        command = "LEFT";
      }

      else if (text.includes("RIGHT")) {
        command = "RIGHT";
      }

      else if (text.includes("STOP")) {
        command = "STOP";
      }

      set(ref(db, "robot/command"), command);

      set(ref(db, "robot/voice_command"), command);

      setVoiceText("Command: " + command);

      speakText(
        "Robot moving " + command
      );
    };

    recognition.onerror = () => {

      setVoiceText("❌ Voice Error");

      setIsListening(false);

      speakText("Voice error");
    };

    recognition.onend = () => {

      if (isListening) {

        recognition.start();
      }
    };
  };

  // ---------------- STOP VOICE ----------------

  const stopVoice = () => {

    if (recognitionRef.current) {

      recognitionRef.current.stop();

      setVoiceText("🛑 Voice Stopped");

      setIsListening(false);

      speakText("Voice control stopped");
    }
  };

  // ---------------- PUMP ----------------

  const pumpOn = () => {

    set(ref(db, "pump/status"), "ON");

    speakText(
      "Water pump turned on"
    );
  };

  const pumpOff = () => {

    set(ref(db, "pump/status"), "OFF");

    speakText(
      "Water pump turned off"
    );
  };

  // ---------------- SERVO ----------------

  const changeServo = (angle) => {

    setServoAngle(angle);

    set(ref(db, "servo/angle"), angle);

    speakText(
      "Servo angle " + angle
    );
  };

  return (

    <div className="container">

      <h1>🌾 AgriBot Dashboard</h1>

      <div className="dashboard">

        {/* SENSOR */}

        <div className="card sensor-card">

          <h2>Sensor Data</h2>

          <p>🌡 Temp: {sensor.temperature} °C</p>

          <p>💧 Humidity: {sensor.humidity} %</p>

          <p>🌱 Soil: {sensor.soil}</p>

        </div>

        {/* ROBOT */}

        <div className="card robot-card">

          <h2>Robot Control</h2>

          <button
            className="control-btn"
            onClick={() => sendCommand("FORWARD")}
          >
            ⬆️
          </button>

          <div>

            <button
              className="control-btn"
              onClick={() => sendCommand("LEFT")}
            >
              ⬅️
            </button>

            <button
              className="control-btn stop-btn"
              onClick={() => sendCommand("STOP")}
            >
              ⏹
            </button>

            <button
              className="control-btn"
              onClick={() => sendCommand("RIGHT")}
            >
              ➡️
            </button>

          </div>

          <button
            className="control-btn"
            onClick={() => sendCommand("BACKWARD")}
          >
            ⬇️
          </button>

        </div>

        {/* VOICE */}

        <div className="card">

          <h2>🎤 Voice Control</h2>

          <button
            className="voice-btn"
            onClick={startVoice}
          >
            Start Listening
          </button>

          <button
            className="stop-voice-btn"
            onClick={stopVoice}
          >
            Stop Listening
          </button>

          <p>{voiceText}</p>

          <p>
            Say:
            FORWARD,
            BACKWARD,
            LEFT,
            RIGHT,
            STOP
          </p>

        </div>

        {/* PUMP */}

        <div className="card">

          <h2>Water Pump</h2>

          <button
            className="pump-on-btn"
            onClick={pumpOn}
          >
            ON
          </button>

          <button
            className="pump-off-btn"
            onClick={pumpOff}
          >
            OFF
          </button>

          <p>Status: {pump}</p>

        </div>

        {/* SERVO */}

        <div className="card">

          <h2>Servo Control</h2>

          <input
            type="range"
            min="0"
            max="180"
            value={servoAngle}
            onChange={(e) =>
              changeServo(e.target.value)
            }
          />

          <p>Angle: {servoAngle}°</p>

        </div>

        {/* WEATHER */}

        <div className="card weather-card">

          <h2>🌦 Tomorrow Weather</h2>

          <div className="weather-icon">
            {rainTomorrow === "YES" ? "🌧️" : "☀️"}
          </div>

          <h3>
            {rainTomorrow === "YES"
              ? "Rain Expected"
              : "Clear Weather"}
          </h3>

          <div className="rain-box">

            <p>
              English:
              {rainTomorrow === "YES"
                ? " Rain may come tomorrow"
                : " No rain tomorrow"}
            </p>

            <p>
              Hindi:
              {rainTomorrow === "YES"
                ? " कल बारिश हो सकती है"
                : " कल बारिश नहीं होगी"}
            </p>

            <p>
              Kannada:
              {rainTomorrow === "YES"
                ? " ನಾಳೆ ಮಳೆ ಬರಬಹುದು"
                : " ನಾಳೆ ಮಳೆ ಇಲ್ಲ"}
            </p>

          </div>

        </div>

        {/* ALERT */}

        <div className="card alert-card">

          <h2>🔔 Live Alert</h2>

          <div className="alert-icon">
            {ai.status === "DANGER" ? "🚨" : "✅"}
          </div>

          <h3>
            {ai.status === "DANGER"
              ? "DANGER DETECTED"
              : "SYSTEM SAFE"}
          </h3>

          <p>{ai.detected}</p>

        </div>

        {/* AI */}

        <div className="card ai-card">

          <h2>AI Detection</h2>

          <div className="ai-icon">
            {ai.status === "DANGER" ? "⚠️" : "✅"}
          </div>

          <p>Detected: {ai.detected}</p>

          <p>
            Status:
            {ai.status === "DANGER"
              ? " DANGER"
              : " SAFE"}
          </p>

        </div>

      </div>

    </div>
  );
}

export default App;