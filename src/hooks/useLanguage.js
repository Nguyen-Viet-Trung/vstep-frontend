import { useContext } from "react";
import { LanguageContext } from "../contexts/LanguageContext.jsx";

export default function useLanguage() {
  return useContext(LanguageContext);
}
