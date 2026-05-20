import { useState } from 'react'
import Colors from '../../Constants/Colors'
import { login } from '../../services/api'

const LoginScreen = ({ onLoginSuccess }) => {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await login(correo, contrasena)
      onLoginSuccess(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: Colors.sidebarBackground,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'inherit',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: 400,
          padding: '48px 40px',
          background: '#111',
          borderRadius: 8,
          border: `1px solid ${Colors.sidebarDivider}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <h1
            style={{
              margin: 0,
              fontSize: '1.6rem',
              fontWeight: 600,
              color: Colors.sidebarAccent,
              letterSpacing: '0.06em',
            }}
          >
            STUDIO MADERAS
          </h1>
          <p style={{ margin: '8px 0 0', color: '#aaa', fontSize: '0.9rem' }}>
            Inicia sesión para continuar
          </p>
        </div>

        <label
          style={{ display: 'flex', flexDirection: 'column', gap: 6, color: '#ccc', fontSize: '0.85rem' }}
        >
          Correo electrónico
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
            autoComplete="email"
            style={{
              background: '#1c1c1c',
              border: `1px solid ${Colors.sidebarDivider}`,
              borderRadius: 4,
              color: '#f5f5f5',
              padding: '10px 14px',
              fontSize: '1rem',
              outline: 'none',
            }}
          />
        </label>

        <label
          style={{ display: 'flex', flexDirection: 'column', gap: 6, color: '#ccc', fontSize: '0.85rem' }}
        >
          Contraseña
          <input
            type="password"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            required
            autoComplete="current-password"
            style={{
              background: '#1c1c1c',
              border: `1px solid ${Colors.sidebarDivider}`,
              borderRadius: 4,
              color: '#f5f5f5',
              padding: '10px 14px',
              fontSize: '1rem',
              outline: 'none',
            }}
          />
        </label>

        {error && (
          <p style={{ margin: 0, color: '#e05c5c', fontSize: '0.88rem', textAlign: 'center' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: 4,
            background: Colors.sidebarAccent,
            color: '#111',
            border: 0,
            borderRadius: 4,
            padding: '12px 0',
            fontSize: '1rem',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            letterSpacing: '0.04em',
            opacity: loading ? 0.7 : 1,
            transition: 'opacity 150ms ease',
          }}
        >
          {loading ? 'Ingresando...' : 'INGRESAR'}
        </button>
      </form>
    </div>
  )
}

export default LoginScreen
