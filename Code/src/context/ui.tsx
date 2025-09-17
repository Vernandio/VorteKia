import { createContext, useState, useContext } from "react";

const UiContext = createContext<any>(null);

export const UiProvider = ({ children }: { children: React.ReactNode }) => {
  const [isUiRequestMade, setIsUiRequestMade] = useState(false);
  const [uiResponse, setUiResponse] = useState<string | null>(null);

  const value = {
    isUiRequestMade,
    setIsUiRequestMade,
    uiResponse,
    setUiResponse,
  };

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
};

export const useUiContext = () => useContext(UiContext);
