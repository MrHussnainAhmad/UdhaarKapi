// contexts/ThemeContext.js
import { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { Storage } from '../utils/storage';

const ThemeContext = createContext();

const lightTheme = {
  primary: '#6366F1',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  success: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
};

const darkTheme = {
  primary: '#6366F1',
  background: '#0F172A',
  card: '#1E293B',
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  border: '#334155',
  success: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
};

export const ThemeProvider = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themePreference, setThemePreference] = useState('system');
  const [isLoading, setIsLoading] = useState(true);

  const currentTheme = themePreference === 'system' 
    ? systemColorScheme 
    : themePreference;

  const colors = currentTheme === 'dark' ? darkTheme : lightTheme;

  useEffect(() => {
    loadThemePreference();
  }, []);

  const loadThemePreference = async () => {
    try {
      const savedTheme = await Storage.getTheme();
      setThemePreference(savedTheme);
    } catch (error) {
      console.error('Error loading theme preference:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setTheme = async (theme) => {
    try {
      setThemePreference(theme);
      await Storage.saveTheme(theme);
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  const value = {
    theme: currentTheme,
    themePreference,
    colors,
    setTheme,
    isLoading,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};