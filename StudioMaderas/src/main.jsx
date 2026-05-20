import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Navigation from './Navigation/Navigation.jsx'
import LoginScreen from './Screens/Login/LoginScreen.jsx'
import { logout as apiLogout } from './services/api.js'

const AppRoot = () => {
  const [user, setUser] = useState(null)

  const handleLoginSuccess = (userData) => {
    setUser(userData)
  }

  const handleLogout = async () => {
    await apiLogout()
    setUser(null)
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />
  }

  return <Navigation user={user} onLogout={handleLogout} />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppRoot />
  </StrictMode>,
)
