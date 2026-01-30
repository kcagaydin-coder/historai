import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// ColorScheme tipi tanımı
type ColorScheme = 'light' | 'dark' | 'auto';

// Context için tip tanımlaması
interface ThemeContextType {
  colorScheme: ColorScheme;
  toggleColorScheme: (value?: ColorScheme) => void;
  systemPreference: boolean;
  setSystemPreference: (value: boolean) => void;
}

// Varsayılan değerlerle context oluştur
const ThemeContext = createContext<ThemeContextType>({
  colorScheme: 'light',
  toggleColorScheme: () => {},
  systemPreference: false,
  setSystemPreference: () => {},
});

// Hook için kısa yol
export const useTheme = () => useContext(ThemeContext);

// Provider props
interface ThemeProviderProps {
  children: ReactNode;
}

// Provider component
export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const savedTheme = (localStorage.getItem('theme') as ColorScheme) || 'light';
  const savedSystemPref = localStorage.getItem('systemPreference') === 'true';

  const [colorScheme, setColorScheme] = useState<ColorScheme>(savedTheme);
  const [systemPreference, setSystemPreference] = useState<boolean>(savedSystemPref);

  // Sistem tercihi değiştiğinde çalışacak effect
  useEffect(() => {
    if (systemPreference) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

      const handleChange = (e: MediaQueryListEvent) => {
        setColorScheme(e.matches ? 'dark' : 'light');
      };

      setColorScheme(mediaQuery.matches ? 'dark' : 'light');
      mediaQuery.addEventListener('change', handleChange);

      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [systemPreference]);

  // Tema değişikliklerini localStorage’a kaydet + DOM’a uygula
  useEffect(() => {
    localStorage.setItem('theme', colorScheme);
    localStorage.setItem('systemPreference', systemPreference.toString());

    const root = document.documentElement;
    if (colorScheme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [colorScheme, systemPreference]);

  // Tema değiştirme fonksiyonu
  const toggleColorScheme = (value?: ColorScheme) => {
    if (value === 'auto') {
      setSystemPreference(true);
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      setColorScheme(mediaQuery.matches ? 'dark' : 'light');
    } else {
      if (systemPreference) setSystemPreference(false);
      setColorScheme(value || (colorScheme === 'dark' ? 'light' : 'dark'));
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        colorScheme,
        toggleColorScheme,
        systemPreference,
        setSystemPreference,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
