import {createContext, ReactNode, useContext, useMemo, useState} from "react";

type JsonFileContextType = {
  content: unknown;
  setContent: (c: unknown) => void;
};

const JsonFileContext = createContext<JsonFileContextType | null>(null);

export function JsonFileProvider({children}: {children: ReactNode}) {
  const [content, setContent] = useState<unknown>(null);

  const value = useMemo(() => ({content, setContent}), [content]);
  return <JsonFileContext.Provider value={value}>{children}</JsonFileContext.Provider>;
}

export function useJsonFile(): JsonFileContextType {
  const context = useContext(JsonFileContext);
  if (!context) throw new Error("useJsonFile must be used inside <JsonFileProvider>");
  return context;
}
