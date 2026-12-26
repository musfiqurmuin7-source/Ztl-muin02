import React from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/inter'
import Home from './Home'
createRoot(document.getElementById('root')).render(<Home security={location.pathname==='/security'}/>)
