// Static demo: answer every API call from the in-browser mock backend.
// Keep this first so it runs before any axios instance is created.
import './mock/install.js'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
