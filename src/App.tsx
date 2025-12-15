import { ThemeProvider, useTheme } from '../src/contexts/ThemeContext.jsx'
import { LanguageProvider, useLanguage } from '../src/contexts/LanguageContext.jsx'
import { SpeakingRecorder } from './component/Recorder'

const App = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <SpeakingRecorder />
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
