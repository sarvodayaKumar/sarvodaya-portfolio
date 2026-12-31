"use client";

import { IntroContext } from "./IntroContext";

const READY_INTRO = { ready: true };

export default function PageLoader({ children }: { children: React.ReactNode }) {
  return (
    <IntroContext.Provider value={READY_INTRO}>
      {children}
    </IntroContext.Provider>
  );
}
