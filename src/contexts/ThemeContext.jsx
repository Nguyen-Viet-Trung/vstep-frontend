import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import lightTheme from '../config/lightTheme.js';
import darkTheme from '../config/darkTheme.js';

// 1. Tạo Context
export const ThemeContext = createContext(null);

// 2. Custom Hook để sử dụng Context dễ dàng
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// 3. Provider Component
export const ThemeProvider = ({ children }) => {
  // State khởi tạo: Ưu tiên LocalStorage -> Sau đó check System Preference
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved !== null) {
        return saved === 'dark';
      }
      // Nếu chưa lưu, kiểm tra cài đặt của hệ điều hành
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (error) {
      return false; // Fallback an toàn
    }
  });

  // Chọn object theme dựa trên state
  const theme = isDarkMode ? darkTheme : lightTheme;

  // Hàm toggle theme
  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const newMode = !prev;
      localStorage.setItem('theme', newMode ? 'dark' : 'light');
      return newMode;
    });
  };

  // Side Effect: Cập nhật background của body để đồng bộ toàn trang
  useEffect(() => {
    document.body.style.backgroundColor = theme.background;
    document.body.style.color = theme.text.primary;
  }, [theme]);

  // Optimization: Sử dụng useMemo để tránh re-render không cần thiết
  // Chỉ tạo lại object value khi theme hoặc isDarkMode thay đổi
  const value = useMemo(() => ({
    theme,
    isDarkMode,
    toggleTheme
  }), [theme, isDarkMode]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};