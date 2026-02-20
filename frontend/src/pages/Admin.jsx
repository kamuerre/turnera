import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import '../App.css'

const API = 'http://localhost:3001'

export default function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [loginForm, setLoginForm] = useState({ user: '', password: '' })
  const isAdmin = Boolean(token)

  const [encuentros, setEncuentros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  const [form, setForm] = useState({ titulo: '', fecha: '', hora: '', cupoTotal: '' })
  const [loadingLogin, setLoadingLogin] = useState(false)
  const [loadingCrear, setLoadingCrear] = useState(false)

  const [modalVerId, setModalVerId] = useState(null)
  const [inscriptosData, setInscriptosData] = useState(null)
  const [cargandoInscriptos, setCargandoInscriptos] = useState(false)

  const headersAuth = useMemo(() => {
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [token])

  function mostrarOk(msg) {
    setOk(msg)
    setTimeout(() => setOk(''), 2500)
  }

  function manejar401SiHaceFalta(res) {
    if (res.status === 401) {
      localStorage.removeItem('token')
      setToken('')
      throw new Error('Sesión expirada o no autorizada. Volvé a iniciar sesión.')
    }
  }

  async function cargarEncuentros() {
    try {
      setCargando(true)
      setError('')
      const res = await fetch(`${API}/api/encuentros`)
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Error al cargar encuentros')
      setEncuentros(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarEncuentros()
  }, [])

  async function login(e) {
    e.preventDefault()
    try {
      setError('')
      setOk('')
      setLoadingLogin(true)

      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Login inválido')

      localStorage.setItem('token', data.token)
      setToken(data.token)
      setLoginForm({ user: '', password: '' })
      mostrarOk('Login correcto ✅')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingLogin(false)
    }
  }

  function logout() {
    localStorage.removeItem('token')
    setToken('')
    setInscriptosData(null)
    setModalVerId(null)
  }

  async function crearEncuentro(e) {
    e.preventDefault()
    if (!isAdmin) {
      setError('Necesitás iniciar sesión como admin para crear encuentros')
      return
    }

    try {
      setError('')
      setOk('')
      setLoadingCrear(true)

      const res = await fetch(`${API}/api/encuentros`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headersAuth },
        body: JSON.stringify(form)
      })

      manejar401SiHaceFalta(res)

      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Error al crear encuentro')

      setEncuentros((prev) => [...prev, data])
      setForm({ titulo: '', fecha: '', hora: '', cupoTotal: '' })
      mostrarOk('Encuentro creado ✅')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingCrear(false)
    }
  }

  async function abrirModalVer(encuentroId) {
    if (!isAdmin) {
      setError('Solo admin puede ver inscriptos')
      return
    }

    setModalVerId(encuentroId)
    setInscriptosData(null)
    setCargandoInscriptos(true)

    try {
      setError('')
      const res = await fetch(`${API}/api/encuentros/${encuentroId}/inscriptos`, {
        headers: { ...headersAuth }
      })

      manejar401SiHaceFalta(res)

      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Error al traer inscriptos')
      setInscriptosData(data)
    } catch (e) {
      setError(e.message)
      setInscriptosData(null)
    } finally {
      setCargandoInscriptos(false)
    }
  }

  function cerrarModalVer() {
    setModalVerId(null)
    setInscriptosData(null)
    setCargandoInscriptos(false)
  }

  async function descargarCSV(encuentroId, titulo) {
    try {
      setError('')
      const res = await fetch(`${API}/api/encuentros/${encuentroId}/inscriptos.csv`, {
        headers: { ...headersAuth }
      })

      manejar401SiHaceFalta(res)

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || 'Error al descargar CSV')
      }

      const blob = await res.blob()
      const safeTitle = (titulo || 'encuentro').replaceAll(' ', '_').replaceAll('/', '-')
      const filename = `inscriptos_${encuentroId}_${safeTitle}.csv`

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(e.message)
    }
  }

  const encuentroVer = encuentros.find((e) => e.id === modalVerId) || null

  return (
    <div className="container">
      <div className="topNav">
        <h1>Turnera (Admin)</h1>
        <Link className="btn btnGhost" to="/">Ir a Público</Link>
      </div>

      <section className="adminBar">
        {!isAdmin ? (
          <form className="adminForm" onSubmit={login}>
            <div className="adminTitle">Admin</div>
            <input
              placeholder="Usuario"
              value={loginForm.user}
              onChange={(e) => setLoginForm({ ...loginForm, user: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Contraseña"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              required
            />
            <button className="btn" type="submit" disabled={loadingLogin}>
              {loadingLogin ? 'Ingresando…' : 'Login'}
            </button>
          </form>
        ) : (
          <div className="adminLogged">
            <div className="adminTitle">Admin autenticado</div>
            <button className="btn btnGhost" onClick={logout} type="button">
              Cerrar sesión
            </button>
          </div>
        )}
      </section>

      <form className="form" onSubmit={crearEncuentro}>
        <input
          placeholder="Título"
          value={form.titulo}
          onChange={(e) => setForm({ ...form, titulo: e.target.value })}
          required
          disabled={!isAdmin}
        />
        <input
          type="date"
          value={form.fecha}
          onChange={(e) => setForm({ ...form, fecha: e.target.value })}
          required
          disabled={!isAdmin}
        />
        <input
          type="time"
          value={form.hora}
          onChange={(e) => setForm({ ...form, hora: e.target.value })}
          required
          disabled={!isAdmin}
        />
        <input
          type="number"
          placeholder="Cupo"
          min="1"
          value={form.cupoTotal}
          onChange={(e) => setForm({ ...form, cupoTotal: e.target.value })}
          required
          disabled={!isAdmin}
        />
        <button type="submit" disabled={!isAdmin || loadingCrear}>
          {loadingCrear ? 'Creando…' : 'Crear encuentro'}
        </button>
        {!isAdmin && <p className="muted">Para crear/ver/exportar, iniciá sesión.</p>}
      </form>

      {cargando && <p>Cargando…</p>}
      {error && <p className="error">{error}</p>}
      {ok && <p className="ok">{ok}</p>}

      <div className="grid">
        {encuentros.map((enc) => {
          const insc = Number(enc.inscriptosCount || 0)
          const cuposRestantes = enc.cupoTotal - insc

          return (
            <article className="card" key={enc.id}>
              <h2>{enc.titulo}</h2>
              <p>{enc.fecha} — {enc.hora}</p>
              <p><b>Cupos:</b> {cuposRestantes} / {enc.cupoTotal}</p>

              <div className="cardActions">
                <button
                  className="btn btnGhost"
                  onClick={() => abrirModalVer(enc.id)}
                  type="button"
                  disabled={!isAdmin}
                  title={!isAdmin ? 'Solo admin' : 'Ver inscriptos'}
                >
                  Ver inscriptos ({insc})
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {encuentroVer && (
        <div className="modalOverlay" onClick={cerrarModalVer}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Inscriptos (Admin)</h3>
            <p className="modalSub">
              {encuentroVer.titulo} — {encuentroVer.fecha} {encuentroVer.hora}
            </p>

            {cargandoInscriptos && <p>Cargando inscriptos…</p>}

            {!cargandoInscriptos && inscriptosData && (
              <>
                {inscriptosData.inscriptos.length === 0 ? (
                  <p>No hay inscriptos todavía.</p>
                ) : (
                  <ul className="lista">
                    {inscriptosData.inscriptos.map((i) => (
                      <li key={i.id} className="listaItem">
                        <div><b>{i.nombre}</b></div>
                        <div className="muted">{i.email}</div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="modalActions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => descargarCSV(encuentroVer.id, encuentroVer.titulo)}
                  >
                    Descargar CSV
                  </button>
                  <button className="btn btnGhost" type="button" onClick={cerrarModalVer}>
                    Cerrar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}