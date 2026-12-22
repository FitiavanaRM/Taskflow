import { useContext } from 'react';
import ThemeContext from './themeContext.js';

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme doit être utilisé dans ThemeProvider');
  return context;
}
