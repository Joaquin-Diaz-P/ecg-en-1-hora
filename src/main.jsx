import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './guide/guide.css'
import './heart/heart.css'
import './heart/tour.css'
import './rhythm/rhythm.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
