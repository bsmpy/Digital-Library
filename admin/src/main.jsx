import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ROUTER_BASENAME } from './config'
import { AdminAuthProvider } from './context/AdminAuthContext'
import { AdminLangProvider } from './i18n.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={ROUTER_BASENAME}>
      <AdminLangProvider>
        <AdminAuthProvider>
          <App />
        </AdminAuthProvider>
      </AdminLangProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
