'use client';
import { App, ConfigProvider, theme as antdTheme } from 'antd';
import viVN from 'antd/locale/vi_VN';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { darkTheme, lightTheme } from '@/config/theme.config';

type ThemeMode = 'light' | 'dark';
const ThemeContext = createContext<{ mode: ThemeMode; toggle: () => void }>({
  mode: 'light',
  toggle: () => undefined,
});
export const useTheme = () => useContext(ThemeContext);

const themeStorageKey = 'auto-afl-theme';
const themeListeners = new Set<() => void>();

function getThemeSnapshot(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  return window.localStorage.getItem(themeStorageKey) === 'dark'
    ? 'dark'
    : 'light';
}

function subscribeToTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    (): ThemeMode => 'light',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);
  const config = useMemo(
    () => ({
      ...(mode === 'dark' ? darkTheme : lightTheme),
      algorithm:
        mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    }),
    [mode],
  );
  return (
    <ThemeContext.Provider
      value={{
        mode,
        toggle: () => {
          const nextMode = mode === 'light' ? 'dark' : 'light';
          localStorage.setItem(themeStorageKey, nextMode);
          themeListeners.forEach((listener) => listener());
        },
      }}
    >
      <ConfigProvider locale={viVN} theme={config}>
        <App>{children}</App>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}
