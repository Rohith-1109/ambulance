import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bell,
  CheckCircle2,
  Lightbulb,
  Radio,
  ShieldAlert,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEsp32Telemetry } from "./hooks/useEsp32Telemetry";
import { NotificationToast } from "./components/NotificationToast";
import { isFirebaseConfigured, registerAndGetFcmToken } from "./firebaseConfig";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function App() {
  const [demoMode, setDemoMode] = useState<boolean>(!isFirebaseConfigured);
  const [activeTab, setActiveTab] = useState<"detections" | "notifications">("detections");
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(Date.now());
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const {
    status,
    history,
    notifications,
    activeToast,
    permissionState,
    requestNotificationPermission,
    setLedOn,
    setLedOff,
    dismissToast,
    clearHistory,
    clearNotifications,
  } = useEsp32Telemetry("esp32_01", demoMode);

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const isEsp32Online = useMemo(() => {
    if (demoMode) return true;
    return nowTick - status.lastHeartbeat <= 15000;
  }, [demoMode, nowTick, status.lastHeartbeat]);

  const handleEnableNotifications = async () => {
    await requestNotificationPermission();
    const token = await registerAndGetFcmToken();
    if (token) setFcmToken(token);
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Radio className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                SmartSense IoT
              </h1>
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    isEsp32Online ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isEsp32Online ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                    }`}
                  />
                  {isEsp32Online ? "ESP32 ONLINE" : "ESP32 OFFLINE"}
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">
                  {demoMode ? "Demo Simulator" : "Firebase Live"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoMode((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                demoMode
                  ? "bg-indigo-500/20 border-indigo-400/40 text-indigo-200"
                  : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {demoMode ? "Demo Mode: ON" : "Switch to Demo"}
            </button>

            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition"
            >
              <Bell className="h-3.5 w-3.5" />
              {permissionState === "granted" ? "Alerts Enabled" : "Enable Notifications"}
            </button>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition"
              >
                <Smartphone className="h-3.5 w-3.5" />
                Install App
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 space-y-6">
        <section
          className={`rounded-2xl border p-6 transition-all ${
            status.ledState
              ? "border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-orange-500/10 to-slate-900 shadow-lg shadow-amber-500/10"
              : "border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-slate-900 to-slate-900"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-950/60 border border-slate-700/70">
                {status.ledState ? (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-400 animate-bounce" />
                    <span className="text-amber-300">Alert Active • Light ON</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Monitoring • Area Clear</span>
                  </>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                {status.ledState ? "Object Detected!" : "Object Removed"}
              </h2>
              <p className="text-sm text-slate-300">
                {status.ledState
                  ? "IR sensor (GPIO 27) detected an obstacle and turned ON the LED (GPIO 26)."
                  : "No obstacle near IR sensor (GPIO 27); LED (GPIO 26) is currently OFF."}
              </p>
              <p className="text-xs text-slate-400 pt-1">
                Last updated: {new Date(status.lastUpdated).toLocaleString()}
              </p>
            </div>

            {demoMode && (
              <div className="flex sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={setLedOn}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 transition"
                >
                  Simulate Object Detected (Light ON)
                </button>
                <button
                  type="button"
                  onClick={setLedOff}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700 transition"
                >
                  Simulate Object Removed (Light OFF)
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>ESP32 Connection</span>
              {isEsp32Online ? (
                <Wifi className="h-4 w-4 text-emerald-400" />
              ) : (
                <WifiOff className="h-4 w-4 text-rose-400" />
              )}
            </div>
            <p className="mt-2 text-lg font-bold text-white">
              {isEsp32Online ? "Online" : "Offline"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">Wi-Fi Signal: {status.rssi} dBm</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>IR Obstacle Sensor</span>
              <Activity className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-lg font-bold text-white">
              {status.sensorConnected ? "Connected (GPIO 27)" : "Disconnected"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              State: {status.objectDetected ? "Obstacle Present" : "No Obstacle"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>LED Indicator</span>
              <Lightbulb
                className={`h-4 w-4 ${
                  status.ledState ? "text-amber-400" : "text-slate-500"
                }`}
              />
            </div>
            <p className="mt-2 text-lg font-bold text-white">
              {status.ledState ? "ON (GPIO 26 HIGH)" : "OFF (GPIO 26 LOW)"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Triggers alert immediately when turned ON
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("detections")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === "detections"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Detection History ({history.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("notifications")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === "notifications"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Notification Log ({notifications.length})
              </button>
            </div>

            {activeTab === "detections" && history.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
            {activeTab === "notifications" && notifications.length > 0 && (
              <button
                type="button"
                onClick={clearNotifications}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          {activeTab === "detections" ? (
            history.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                No detection events recorded yet. Trigger an object or use Demo Mode.
              </p>
            ) : (
              <ul className="divide-y divide-slate-800/80 max-h-80 overflow-y-auto">
                {history.map((item) => (
                  <li key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          item.type === "DETECTED" ? "bg-amber-400" : "bg-emerald-400"
                        }`}
                      />
                      <span className="font-medium text-white">{item.message}</span>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )
          ) : notifications.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              No alerts sent yet. An alert triggers whenever the LED turns ON.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/80 max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id} className="py-3 flex items-start justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-amber-300">{n.title}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{n.body}</p>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">
                    {new Date(n.timestamp).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {fcmToken && (
            <p className="text-[11px] text-slate-500 break-all pt-2 border-t border-slate-800/70">
              FCM Token: {fcmToken}
            </p>
          )}
        </section>
      </main>

      <NotificationToast notification={activeToast} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
