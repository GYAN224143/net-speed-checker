import React, { useState, useRef } from "react";
import {
  Wifi,
  Download,
  Upload,
  Activity,
  Play,
  RotateCcw,
} from "lucide-react";

// Custom hook for speed testing logic
const useSpeedTest = () => {
  const [testState, setTestState] = useState("idle");
  const [downloadSpeed, setDownloadSpeed] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [ping, setPing] = useState(0);
  const [progress, setProgress] = useState(0);
  const [currentTest, setCurrentTest] = useState("");
  const [error, setError] = useState("");
  const abortControllerRef = useRef(null);

  const testDownloadSpeed = async () => {
    setCurrentTest("Testing download speed...");
    const testFile =
      "https://cdnjs.cloudflare.com/ajax/libs/jquery/3.6.0/jquery.min.js";
    const iterations = 3;
    let totalSpeed = 0;

    try {
      for (let i = 0; i < iterations; i++) {
        setProgress((i / (iterations * 2)) * 100);

        const startTime = Date.now();
        const response = await fetch(testFile + "?t=" + Date.now(), {
          cache: "no-cache",
          signal: abortControllerRef.current?.signal,
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const data = await response.blob();
        const endTime = Date.now();

        const duration = (endTime - startTime) / 1000;
        const fileSizeInBits = data.size * 8;
        const speedBps = fileSizeInBits / duration;
        const speedMbps = speedBps / (1024 * 1024);

        totalSpeed += speedMbps;
      }

      const avgSpeed = totalSpeed / iterations;
      setDownloadSpeed(Math.round(avgSpeed * 100) / 100);
    } catch (err) {
      if (err.name !== "AbortError") {
        throw new Error("Download test failed: " + err.message);
      }
    }
  };

  const testUploadSpeed = async () => {
    setCurrentTest("Testing upload speed...");
    const testData = new Blob([new ArrayBuffer(1024 * 100)]);
    const iterations = 2;
    let totalSpeed = 0;

    try {
      for (let i = 0; i < iterations; i++) {
        setProgress(50 + (i / iterations) * 40);

        const formData = new FormData();
        formData.append("data", testData);

        const startTime = Date.now();

        await fetch("https://httpbin.org/post", {
          method: "POST",
          body: formData,
          signal: abortControllerRef.current?.signal,
        });

        const endTime = Date.now();
        const duration = (endTime - startTime) / 1000;
        const fileSizeInBits = testData.size * 8;
        const speedBps = fileSizeInBits / duration;
        const speedMbps = speedBps / (1024 * 1024);

        totalSpeed += speedMbps;
      }

      const avgSpeed = totalSpeed / iterations;
      setUploadSpeed(Math.round(avgSpeed * 100) / 100);
    } catch (err) {
      if (err.name !== "AbortError") {
        throw new Error("Upload test failed: " + err.message);
      }
    }
  };

  const testPing = async () => {
    setCurrentTest("Testing ping...");
    setProgress(90);

    try {
      const iterations = 3;
      let totalPing = 0;

      for (let i = 0; i < iterations; i++) {
        const startTime = Date.now();
        await fetch(
          "https://cdnjs.cloudflare.com/ajax/libs/jquery/1.12.4/jquery.min.js",
          {
            method: "HEAD",
            cache: "no-cache",
            signal: abortControllerRef.current?.signal,
          }
        );
        const endTime = Date.now();
        totalPing += endTime - startTime;
      }

      const avgPing = totalPing / iterations;
      setPing(Math.round(avgPing));
    } catch (err) {
      if (err.name !== "AbortError") {
        throw new Error("Ping test failed: " + err.message);
      }
    }
  };

  const runSpeedTest = async () => {
    if (testState === "testing") return;

    setTestState("testing");
    setDownloadSpeed(0);
    setUploadSpeed(0);
    setPing(0);
    setProgress(0);
    setError("");

    abortControllerRef.current = new AbortController();

    try {
      await testDownloadSpeed();
      await testUploadSpeed();
      await testPing();

      setProgress(100);
      setCurrentTest("Test completed!");
      setTestState("complete");
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message);
        setTestState("idle");
        setCurrentTest("");
      }
    }
  };

  const stopTest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setTestState("idle");
    setCurrentTest("");
    setProgress(0);
  };

  const resetTest = () => {
    setTestState("idle");
    setDownloadSpeed(0);
    setUploadSpeed(0);
    setPing(0);
    setProgress(0);
    setCurrentTest("");
    setError("");
  };

  return {
    testState,
    downloadSpeed,
    uploadSpeed,
    ping,
    progress,
    currentTest,
    error,
    runSpeedTest,
    stopTest,
    resetTest,
  };
};

// Utility function for speed quality
const getSpeedQuality = (speed) => {
  if (speed >= 25) return { color: "text-green-500", quality: "Excellent" };
  if (speed >= 10) return { color: "text-blue-500", quality: "Good" };
  if (speed >= 5) return { color: "text-yellow-500", quality: "Fair" };
  return { color: "text-red-500", quality: "Poor" };
};

// Header Component
const Header = () => (
  <div className="text-center mb-8">
    <div className="flex justify-center items-center mb-4">
      <Wifi className="w-12 h-12 text-blue-400 mr-3" />
      <h1 className="text-4xl font-bold text-white">Internet Speed Test</h1>
    </div>
    <p className="text-gray-300 text-lg">
      Test your connection's download and upload speeds
    </p>
  </div>
);

// Progress Bar Component
const ProgressBar = ({ testState, currentTest, progress }) => {
  if (testState !== "testing") return null;

  return (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-2">
        <span className="text-white font-medium">{currentTest}</span>
        <span className="text-white font-medium">{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-700/50 rounded-full h-3">
        <div
          className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

// Speed Metric Card Component
const SpeedMetricCard = ({
  icon: Icon,
  value,
  unit,
  label,
  quality,
  bgColor,
  borderColor,
  iconColor,
}) => (
  <div className="text-center">
    <div className={`${bgColor} rounded-2xl p-6 border ${borderColor}`}>
      <Icon className={`w-8 h-8 ${iconColor} mx-auto mb-3`} />
      <div className="text-3xl font-bold text-white mb-2">
        {value}
        <span className="text-lg ml-1">{unit}</span>
      </div>
      <div className="text-gray-300 mb-1">{label}</div>
      {quality && (
        <div className={`text-sm ${quality.color} font-medium`}>
          {quality.quality}
        </div>
      )}
    </div>
  </div>
);

// Speed Results Grid Component
const SpeedResults = ({ testState, downloadSpeed, uploadSpeed, ping }) => {
  const downloadQuality =
    testState === "complete" ? getSpeedQuality(downloadSpeed) : null;
  const uploadQuality =
    testState === "complete" ? getSpeedQuality(uploadSpeed) : null;
  const pingQuality =
    testState === "complete"
      ? {
          color:
            ping <= 50
              ? "text-green-500"
              : ping <= 100
              ? "text-yellow-500"
              : "text-red-500",
          quality: ping <= 50 ? "Excellent" : ping <= 100 ? "Good" : "Poor",
        }
      : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <SpeedMetricCard
        icon={Download}
        value={downloadSpeed.toFixed(2)}
        unit="Mbps"
        label="Download"
        quality={downloadQuality}
        bgColor="bg-blue-500/20"
        borderColor="border-blue-500/30"
        iconColor="text-blue-400"
      />
      <SpeedMetricCard
        icon={Upload}
        value={uploadSpeed.toFixed(2)}
        unit="Mbps"
        label="Upload"
        quality={uploadQuality}
        bgColor="bg-green-500/20"
        borderColor="border-green-500/30"
        iconColor="text-green-400"
      />
      <SpeedMetricCard
        icon={Activity}
        value={ping}
        unit="ms"
        label="Ping"
        quality={pingQuality}
        bgColor="bg-purple-500/20"
        borderColor="border-purple-500/30"
        iconColor="text-purple-400"
      />
    </div>
  );
};

// Control Buttons Component
const ControlButtons = ({ testState, runSpeedTest, stopTest, resetTest }) => (
  <div className="flex justify-center gap-4">
    {testState === "idle" && (
      <button
        onClick={runSpeedTest}
        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-full transition-all duration-300 transform hover:scale-105 flex items-center gap-3 shadow-lg"
      >
        <Play className="w-5 h-5" />
        Start Speed Test
      </button>
    )}

    {testState === "testing" && (
      <button
        onClick={stopTest}
        className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-8 rounded-full transition-all duration-300 transform hover:scale-105 flex items-center gap-3 shadow-lg"
      >
        Stop Test
      </button>
    )}

    {testState === "complete" && (
      <div className="flex gap-4">
        <button
          onClick={runSpeedTest}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-full transition-all duration-300 transform hover:scale-105 flex items-center gap-3 shadow-lg"
        >
          <Play className="w-5 h-5" />
          Test Again
        </button>
        <button
          onClick={resetTest}
          className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-4 px-8 rounded-full transition-all duration-300 transform hover:scale-105 flex items-center gap-3 shadow-lg"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>
    )}
  </div>
);

// Error Display Component
const ErrorDisplay = ({ error }) => {
  if (!error) return null;

  return (
    <div className="mt-6 p-4 bg-red-500/20 border border-red-500/30 rounded-lg">
      <p className="text-red-300 text-center">{error}</p>
    </div>
  );
};

// Info Card Component
const InfoCard = ({ title, children }) => (
  <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
    <h3 className="text-xl font-bold text-white mb-4">{title}</h3>
    {children}
  </div>
);

// Speed Guide Component
const SpeedGuide = () => (
  <InfoCard title="Speed Guide">
    <div className="space-y-3">
      {[
        { activity: "Basic browsing:", speed: "1-5 Mbps" },
        { activity: "HD streaming:", speed: "5-25 Mbps" },
        { activity: "4K streaming:", speed: "25+ Mbps" },
        { activity: "Gaming/Video calls:", speed: "10+ Mbps" },
      ].map(({ activity, speed }, index) => (
        <div key={index} className="flex justify-between">
          <span className="text-gray-300">{activity}</span>
          <span className="text-white">{speed}</span>
        </div>
      ))}
    </div>
  </InfoCard>
);

// Technical Info Component
const TechnicalInfo = () => (
  <InfoCard title="About This Test">
    <div className="text-gray-300 space-y-2 text-sm">
      <p>
        • Download test: Measures data transfer rate from server to your device
      </p>
      <p>
        • Upload test: Measures data transfer rate from your device to server
      </p>
      <p>• Ping test: Measures response time to server requests</p>
      <p>• Results may vary based on network conditions and server load</p>
    </div>
  </InfoCard>
);

// Footer Component
const Footer = () => (
  <div className="text-center mt-8">
    <p className="text-gray-400">
      Built with React.js • Test your connection anytime
    </p>
  </div>
);

// Main Component
const InternetSpeedChecker = () => {
  const {
    testState,
    downloadSpeed,
    uploadSpeed,
    ping,
    progress,
    currentTest,
    error,
    runSpeedTest,
    stopTest,
    resetTest,
  } = useSpeedTest();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 p-4">
      <div className="max-w-4xl mx-auto">
        <Header />

        <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 mb-6 border border-white/20">
          <ProgressBar
            testState={testState}
            currentTest={currentTest}
            progress={progress}
          />

          <SpeedResults
            testState={testState}
            downloadSpeed={downloadSpeed}
            uploadSpeed={uploadSpeed}
            ping={ping}
          />

          <ControlButtons
            testState={testState}
            runSpeedTest={runSpeedTest}
            stopTest={stopTest}
            resetTest={resetTest}
          />

          <ErrorDisplay error={error} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SpeedGuide />
          <TechnicalInfo />
        </div>

        <Footer />
      </div>
    </div>
  );
};

export default InternetSpeedChecker;
