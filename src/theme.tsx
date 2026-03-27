import React, { createContext, useContext, useState } from 'react';

export type Theme = {
  bg: string;
  surfaceBg: string;
  elevatedBg: string;
  border: string;
  borderLight: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  buttonBg: string;
  inputBg: string;
  accent: string;
  accentSelected: string;
  cardBg: string;
  cardBorder: string;
  cardSelectedBg: string;
  cardSelectedBorder: string;
  cardDepBg: string;
  isDark: boolean;
};

export const lightTheme: Theme = {
  bg: '#f4f4f6',
  surfaceBg: '#fafafa',
  elevatedBg: '#fff',
  border: '#ddd',
  borderLight: '#ececec',
  textPrimary: '#1a1a1a',
  textSecondary: '#333',
  textMuted: '#666',
  buttonBg: '#fff',
  inputBg: '#fff',
  accent: '#7f79bf',
  accentSelected: '#1f6feb',
  cardBg: '#dcd8eb',
  cardBorder: '#3d3b6e',
  cardSelectedBg: '#e7eefc',
  cardSelectedBorder: '#1f6feb',
  cardDepBg: 'rgba(255,255,255,0.5)',
  isDark: false,
};

export const darkTheme: Theme = {
  bg: '#0d1117',
  surfaceBg: '#161b22',
  elevatedBg: '#21262d',
  border: '#30363d',
  borderLight: '#21262d',
  textPrimary: '#e6edf3',
  textSecondary: '#c9d1d9',
  textMuted: '#8b949e',
  buttonBg: '#21262d',
  inputBg: '#0d1117',
  accent: '#9992d4',
  accentSelected: '#4d9ef7',
  cardBg: '#1e1b3a',
  cardBorder: '#5c5a9e',
  cardSelectedBg: '#1a2744',
  cardSelectedBorder: '#4d9ef7',
  cardDepBg: 'rgba(255,255,255,0.06)',
  isDark: true,
};

type ThemeContextValue = {
  theme: Theme;
  toggleDark: () => void;
};

export const ThemeContext = createContext<ThemeContextValue>({
  theme: lightTheme,
  toggleDark: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dark, setDark] = useState(false);
  return (
    <ThemeContext.Provider value={{ theme: dark ? darkTheme : lightTheme, toggleDark: () => setDark((d) => !d) }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
