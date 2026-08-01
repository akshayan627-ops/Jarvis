import { create } from "zustand";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  actions?: { type: string; params: Record<string, unknown> }[];
  widget?: { type: string; data: unknown };
  streaming?: boolean;
}

export interface AutopilotState {
  enabled: boolean;
  leadSearchNiche: string;
  leadSearchLocation: string;
  leadSearchCount: number;
  followUpEnabled: boolean;
  contentEnabled: boolean;
  briefingEnabled: boolean;
  lastRun: string | null;
  results: { type: string; status: string; result?: unknown }[];
}

export interface JarvisState {
  // Chat
  messages: ChatMessage[];
  isProcessing: boolean;
  chatOpen: boolean;

  // Voice
  isListening: boolean;
  isSpeaking: boolean;
  isRecording: boolean;

  // Webcam
  webcamActive: boolean;

  // UI
  activePanel: string | null;
  sidebarOpen: boolean;

  // Autopilot
  autopilot: AutopilotState;

  // Connection
  providerStatus: { provider: string; status: string; model: string }[];

  // Actions
  addMessage: (msg: Omit<ChatMessage, "id" | "timestamp">) => void;
  updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
  setProcessing: (v: boolean) => void;
  setChatOpen: (v: boolean) => void;
  setListening: (v: boolean) => void;
  setSpeaking: (v: boolean) => void;
  setRecording: (v: boolean) => void;
  setWebcamActive: (v: boolean) => void;
  setActivePanel: (panel: string | null) => void;
  setSidebarOpen: (v: boolean) => void;
  setAutopilot: (updates: Partial<AutopilotState>) => void;
  setProviderStatus: (status: { provider: string; status: string; model: string }[]) => void;
  clearMessages: () => void;
}

export const useJarvisStore = create<JarvisState>((set) => ({
  messages: [],
  isProcessing: false,
  chatOpen: false,
  isListening: false,
  isSpeaking: false,
  isRecording: false,
  webcamActive: false,
  activePanel: null,
  sidebarOpen: false,
  autopilot: {
    enabled: false,
    leadSearchNiche: "dental",
    leadSearchLocation: "Canada",
    leadSearchCount: 10,
    followUpEnabled: true,
    contentEnabled: false,
    briefingEnabled: true,
    lastRun: null,
    results: [],
  },
  providerStatus: [],

  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages, { ...msg, id: crypto.randomUUID(), timestamp: Date.now() }],
    })),

  updateMessage: (id, updates) =>
    set((state) => ({
      messages: state.messages.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    })),

  setProcessing: (v) => set({ isProcessing: v }),
  setChatOpen: (v) => set({ chatOpen: v }),
  setListening: (v) => set({ isListening: v }),
  setSpeaking: (v) => set({ isSpeaking: v }),
  setRecording: (v) => set({ isRecording: v }),
  setWebcamActive: (v) => set({ webcamActive: v }),
  setActivePanel: (panel) => set({ activePanel: panel }),
  setSidebarOpen: (v) => set({ sidebarOpen: v }),
  setAutopilot: (updates) =>
    set((state) => ({ autopilot: { ...state.autopilot, ...updates } })),
  setProviderStatus: (status) => set({ providerStatus: status }),
  clearMessages: () => set({ messages: [] }),
}));
