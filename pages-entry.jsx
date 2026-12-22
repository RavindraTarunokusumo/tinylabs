import React from 'react'
import {createRoot} from 'react-dom/client'
import Home from './app/page.jsx'
import './app/globals.css'
import './app/replications.css'
import './app/audit.css'
import './app/scoreboard.css'
import './app/journal.css'

createRoot(document.getElementById('root')).render(<Home/>)
