"use client";

interface OrbProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  micLevel: number;
  onClick: () => void;
}

export function Orb({ isListening, isSpeaking, isProcessing, micLevel, onClick }: OrbProps) {
  const getAnimation = () => {
    if (isListening) return "orbListen 0.3s ease-in-out infinite";
    if (isSpeaking) return "orbSpeak 0.5s ease-in-out infinite";
    if (isProcessing) return "orbPulse 1.5s ease-in-out infinite";
    return "orbGlow 3s ease-in-out infinite";
  };

  const getScale = () => {
    if (isListening) return 1 + micLevel * 0.1;
    return 1;
  };

  return (
    <button
      onClick={onClick}
      className="relative focus:outline-none group"
      style={{ cursor: "pointer" }}
      aria-label="Talk to Jarvis"
    >
      {/* Outer glow ring */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle, var(--jarvis-glow) 0%, transparent 70%)`,
          transform: `scale(${1.5 + (isListening ? micLevel * 0.3 : 0)})`,
          transition: "transform 0.1s",
        }}
      />

      {/* Main orb */}
      <div
        className="relative w-32 h-32 rounded-full flex items-center justify-center"
        style={{
          background: "radial-gradient(circle at 35% 35%, #1a3a5a 0%, #0a1a2a 40%, #050d1a 100%)",
          border: "2px solid var(--jarvis-cyan)",
          animation: getAnimation(),
          transform: `scale(${getScale()})`,
          boxShadow: `0 0 20px var(--jarvis-glow), 0 0 60px rgba(0, 212, 255, 0.1), inset 0 0 30px rgba(0, 212, 255, 0.05)`,
          transition: "transform 0.1s",
        }}
      >
        {/* Inner ring */}
        <div
          className="absolute w-28 h-28 rounded-full"
          style={{
            border: "1px solid rgba(0, 212, 255, 0.3)",
          }}
        />

        {/* Core */}
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{
            background: "radial-gradient(circle at 40% 40%, rgba(0, 212, 255, 0.15) 0%, rgba(0, 136, 204, 0.05) 50%, transparent 100%)",
            border: "1px solid rgba(0, 212, 255, 0.2)",
          }}
        >
          <span
            className="text-sm font-bold tracking-[0.3em] uppercase"
            style={{ color: "var(--jarvis-cyan)", textShadow: "0 0 10px var(--jarvis-glow)" }}
          >
            JARVIS
          </span>
        </div>

        {/* Pulse rings */}
        {isListening && (
          <>
            <div
              className="absolute inset-0 rounded-full"
              style={{
                border: "1px solid var(--jarvis-cyan)",
                animation: "orbPulse 1s ease-out infinite",
                opacity: 0.5,
              }}
            />
            <div
              className="absolute inset-0 rounded-full"
              style={{
                border: "1px solid var(--jarvis-cyan)",
                animation: "orbPulse 1s ease-out infinite 0.3s",
                opacity: 0.3,
              }}
            />
          </>
        )}
      </div>

      {/* Hover effect */}
      <div
        className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
        style={{
          background: "radial-gradient(circle, rgba(0, 212, 255, 0.1) 0%, transparent 70%)",
          transform: "scale(1.3)",
        }}
      />
    </button>
  );
}
