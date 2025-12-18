"use client";

import dynamic from "next/dynamic";
import { useState, useEffect, forwardRef } from "react";
import { themePresets, Slider as OriginalSlider } from "@crayonai/react-ui";

const C1Chat = dynamic(
  () => import("@thesysai/genui-sdk").then((mod) => mod.C1Chat),
  { ssr: false }
);

const ThemeProvider = dynamic(
  () => import("@thesysai/genui-sdk").then((mod) => mod.ThemeProvider),
  { ssr: false }
);

// C1 API가 value를 숫자로 보내는 문제를 수정하는 커스텀 Slider
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomSlider = forwardRef<HTMLSpanElement, any>((props, ref) => {
  const { value, defaultValue, ...rest } = props;

  // value를 배열로 정규화
  const normalizedValue = value !== undefined
    ? (Array.isArray(value) ? value : [value])
    : undefined;

  const normalizedDefaultValue = defaultValue !== undefined
    ? (Array.isArray(defaultValue) ? defaultValue : [defaultValue])
    : undefined;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sliderProps: any = {
    ...rest,
    ref,
    value: normalizedValue,
    defaultValue: normalizedDefaultValue,
  };

  return <OriginalSlider {...sliderProps} />;
});
CustomSlider.displayName = "CustomSlider";

export default function Home() {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // 시스템 다크모드 감지
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setIsDarkMode(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setIsDarkMode(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  return (
    <div id="chat-container">
      <ThemeProvider
        theme={themePresets.neon.theme}
        darkTheme={themePresets.neon.darkTheme}
        mode={isDarkMode ? "dark" : "light"}
      >
        <C1Chat
          apiUrl="/api/chat"
          agentName="Dynamic UI Chat"
          customizeC1={{
            customComponents: {
              Slider: CustomSlider,
            },
          }}
        />
      </ThemeProvider>
    </div>
  );
}
