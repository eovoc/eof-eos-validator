import {createContext, ReactNode, useContext, useEffect, useMemo, useState} from "react";
import {Settings} from "../types/Settings";
import {getDefaultSettings} from "../utils/settingsUtil";

type SettingsContextType = {
  settings: Settings | null;
  setSettings: (s: Settings | null) => void;
};

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({children}: {children: ReactNode}) {
  const [settings, setSettings] = useState<Settings | null>(null);

  // Load default settings once; keep any settings the user imported in the meantime
  useEffect(() => {
    getDefaultSettings()
      .then((defaults) => setSettings((current) => current ?? defaults))
      .catch((err) => console.error("Failed to load default settings", err));
  }, []);

  const value = useMemo(() => ({settings, setSettings}), [settings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextType {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside <SettingsProvider>");
  return context;
}
