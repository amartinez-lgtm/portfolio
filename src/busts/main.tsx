import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import BustPage from './BustPage'

createRoot(document.getElementById('root')!).render(<StrictMode><BustPage /></StrictMode>)
