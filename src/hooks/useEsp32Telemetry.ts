import { useEffect, useRef, useState } from "react";
import { ref, onValue } from "firebase/database";
import { database, isFirebaseConfigured } from "../firebaseConfig";

export interface Esp32Status {
  objectDetected: boolean;
  sensorConnected: boolean;
  ledState: boolean;
  rssi: number;
  lastUpdated: string;
  lastHeartbeat: number;
}

export interface HistoryItem {
  id: string;
  type: "DETECTED" | "REMOVED";
  message: string;
  timestamp: string;
}

export interface AlertNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  kind: "in-app" | "browser";
}

const DEFAULT_STATUS: Esp32Status = {
  objectDetected: false,
  sensorConnected: true,
  ledState: false,
  rssi: -58,
  lastUpdated: new Date().toISOString(),
  lastHeartbeat: Date.now(),
};

export function useEsp32Telemetry(deviceId = "esp32_01", demoMode = true) {
  const [status, setStatus] = useState<Esp32Status>(DEFAULT_STATUS);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [notifications, setNotifications] = useState<AlertNotification[]>([]);
  const [activeToast, setActiveToast] = useState<AlertNotification | null>(null);
  const [permissionState, setPermissionState] = useState<NotificationPermission>(
    typeof Notification !== "undefined" ? Notification.permission : "default"
  );

  const prevLedOnRef = useRef<boolean>(false);
  const initializedRef = useRef<boolean>(false);

  const triggerLightOnNotification = () => {
    const nowIso = new Date().toISOString();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const newAlert: AlertNotification = {
      id,
      title: "Light Turned ON!",
      body: "LED (GPIO 26) switched ON after IR sensor (GPIO 27) detected an object.",
      timestamp: nowIso,
      kind: "in-app",
    };

    setActiveToast(newAlert);
    setNotifications((prev) => [newAlert, ...prev]);
    setHistory((prev) => [
      {
        id: `evt-${id}`,
        type: "DETECTED",
        message: "Light ON — Object Detected!",
        timestamp: nowIso,
      },
      ...prev,
    ]);

    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        const browserNotif = new Notification(newAlert.title, {
          body: newAlert.body,
          tag: "esp32-light-on",
        });
        browserNotif.onclick = () => {
          window.focus();
          browserNotif.close();
        };
        newAlert.kind = "browser";
      } catch {
        // Fallback to in-app toast
      }
    }
  };

  useEffect(() => {
    if (!initializedRef.current) {
      prevLedOnRef.current = status.ledState;
      initializedRef.current = true;
      return;
    }

    if (!prevLedOnRef.current && status.ledState) {
      triggerLightOnNotification();
    } else if (!status.ledState && prevLedOnRef.current) {
      const nowIso = new Date().toISOString();
      setHistory((prev) => [
        {
          id: `evt-${Date.now()}`,
          type: "REMOVED",
          message: "Light OFF — Object Removed",
          timestamp: nowIso,
        },
        ...prev,
      ]);
    }

    prevLedOnRef.current = status.ledState;
  }, [status.ledState]);

  useEffect(() => {
    if (demoMode || !isFirebaseConfigured || !database) return;

    const deviceRef = ref(database, `/devices/${deviceId}`);
    const unsubscribe = onValue(deviceRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      if (data.status) {
        const nextLedState = Boolean(data.status.ledState);
        const nextDetected = Boolean(data.status.objectDetected ?? nextLedState);
        setStatus({
          objectDetected: nextDetected,
          sensorConnected: Boolean(data.status.sensorConnected ?? true),
          ledState: nextLedState,
          rssi: Number(data.status.rssi ?? -60),
          lastUpdated: String(data.status.lastUpdated ?? new Date().toISOString()),
          lastHeartbeat: Number(data.status.lastHeartbeat ?? Date.now()),
        });
      }

      if (data.history && typeof data.history === "object") {
        const parsed: HistoryItem[] = Object.entries(data.history)
          .map(([key, val]: [string, any]) => ({
            id: key,
            type: (val?.type === "REMOVED" ? "REMOVED" : "DETECTED") as "DETECTED" | "REMOVED",
            message: String(val?.message ?? ""),
            timestamp: String(val?.timestamp ?? new Date().toISOString()),
          }))
          .reverse();
        setHistory(parsed);
      }
    });

    return () => unsubscribe();
  }, [deviceId, demoMode]);

  const requestNotificationPermission = async () => {
    if (typeof Notification === "undefined") return "denied" as NotificationPermission;
    const result = await Notification.requestPermission();
    setPermissionState(result);
    return result;
  };

  const setLedOn = () => {
    setStatus((prev) => ({
      ...prev,
      objectDetected: true,
      ledState: true,
      lastUpdated: new Date().toISOString(),
      lastHeartbeat: Date.now(),
    }));
  };

  const setLedOff = () => {
    setStatus((prev) => ({
      ...prev,
      objectDetected: false,
      ledState: false,
      lastUpdated: new Date().toISOString(),
      lastHeartbeat: Date.now(),
    }));
  };

  return {
    status,
    history,
    notifications,
    activeToast,
    permissionState,
    requestNotificationPermission,
    setLedOn,
    setLedOff,
    dismissToast: () => setActiveToast(null),
    clearHistory: () => setHistory([]),
    clearNotifications: () => setNotifications([]),
  };
}
