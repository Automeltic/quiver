import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Theme = 'light' | 'dark' | 'custom';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  customColors: Record<string, string>;
  setCustomColors: (colors: Record<string, string>) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  setTheme: () => {},
  customColors: {},
  setCustomColors: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('quiver_theme');
    return (saved as Theme) || 'light';
  });

  const [customColors, setCustomColors] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('quiver_custom_colors');
    return saved ? JSON.parse(saved) : {};
  });

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem('quiver_theme', t);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (theme === 'custom' && Object.keys(customColors).length > 0) {
      for (const [key, value] of Object.entries(customColors)) {
        root.style.setProperty(`--color-${key}`, value);
      }
    }
  }, [theme, customColors]);

  useEffect(() => {
    localStorage.setItem('quiver_custom_colors', JSON.stringify(customColors));
  }, [customColors]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, customColors, setCustomColors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
