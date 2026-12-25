import React from 'react'
import ReactDOM from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import App from './App.jsx'
import Playlist from './components/Playlist.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
      <Playlist />
      <Analytics />
    </ErrorBoundary>
  </React.StrictMode>
)
