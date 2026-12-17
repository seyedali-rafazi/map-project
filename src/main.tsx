import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'vazirmatn/Vazirmatn-font-face.css'
import 'vazirmatn/misc/Farsi-Digits/Vazirmatn-FD-font-face.css'
import './i18n'
import './app/styles/index.css'
import App from './app/App'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>
)
