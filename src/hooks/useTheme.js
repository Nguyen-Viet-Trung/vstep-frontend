import { useContext } from "react";
import { ThemeContext } from "../contexts/ThemeContext.jsx";

export default function useTheme() {
  return useContext(ThemeContext);
}
