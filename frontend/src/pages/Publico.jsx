import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import '../App.css'

const API = 'http://localhost:3001'

export default function Publico() {
  const [encuentros, setEncuentros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [localidadesVisibles, setLocalidadesVisibles] = useState(false)

  // Georef
  const [provincias, setProvincias] = useState([])
  const [localidades, setLocalidades] = useState([])
  const [qLocalidad, setQLocalidad] = useState('')
  const [cargandoProv, setCargandoProv] = useState(false)
  const [cargandoLoc, setCargandoLoc] = useState(false)

  // Modal + inscripción
  const [modalId, setModalId] = useState(null)
  const [loadingInscribir, setLoadingInscribir] = useState(false)

  const [form, setForm] = useState({
    nombreApellido: '',
    dni: '',
    provinciaId: '',
    provinciaNombre: '',
    localidadId: '',
    localidadNombre: '',
    email: '',
    email2: '',
    telefono: ''
  })

  function mostrarOk(msg) {
    setOk(msg)
    setTimeout(() => setOk(''), 2500)
  }

  // ----------- Cargar encuentros -----------
  useEffect(() => {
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
    cargarEncuentros()
  }, [])

  // ----------- Cargar provincias (1 vez) -----------
  useEffect(() => {
    async function cargarProvincias() {
      try {
        setCargandoProv(true)
        const res = await fetch(`${API}/georef/provincias`)
        const data = await res.json()
        setProvincias(data.provincias || [])
      } catch (e) {
        // no frenamos toda la app, pero mostramos
        setError(e.message || 'Error al cargar provincias')
      } finally {
        setCargandoProv(false)
      }
    }
    cargarProvincias()
  }, [])

  // ----------- Cuando cambia provinciaId, setear provinciaNombre -----------
  useEffect(() => {
    if (!form.provinciaId) return
    const p = provincias.find((x) => String(x.id) === String(form.provinciaId))
    if (p && p.nombre !== form.provinciaNombre) {
      setForm((f) => ({ ...f, provinciaNombre: p.nombre }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.provinciaId, provincias])

  // ----------- Buscar localidades (debounce) -----------
  useEffect(() => {
    if (!form.provinciaId) {
      setLocalidades([])
      setLocalidadesVisibles(false)
      return
    }

    const texto = qLocalidad.trim()

    if (texto.length < 3) {
      setLocalidades([])
      setLocalidadesVisibles(false)
      return
    }

    const t = setTimeout(async () => {
      try {
        setCargandoLoc(true)

        const qs = new URLSearchParams({
          provincia: form.provinciaId,
          nombre: texto,
          max: '50'
        })

        const res = await fetch(`${API}/georef/localidades?${qs.toString()}`)
        const data = await res.json()

        const results = data.localidades || []

        setLocalidades(results)
        setLocalidadesVisibles(true)

      } catch (e) {
        setLocalidades([])
        setLocalidadesVisibles(false)
      } finally {
        setCargandoLoc(false)
      }
    }, 350)

    return () => clearTimeout(t)

  }, [form.provinciaId, qLocalidad])

  // ----------- Eventos UI -----------
  function abrirModal(encuentroId) {
    setModalId(encuentroId)
    setError('')
    setOk('')
    setQLocalidad('')
    setLocalidades([])

    setForm({
      nombreApellido: '',
      dni: '',
      provinciaId: '',
      provinciaNombre: '',
      localidadId: '',
      localidadNombre: '',
      email: '',
      email2: '',
      telefono: ''
    })
  }

  function cerrarModal() {
    setModalId(null)
    setLoadingInscribir(false)
  }

  function onChangeProvincia(e) {
    const provId = e.target.value
    setForm(f => ({
      ...f,
      provinciaId: provId,
      provinciaNombre: '',
      localidadId: '',
      localidadNombre: ''
    }))
    setQLocalidad('')
    setLocalidades([])
    setLocalidadesVisibles(false)
  }

  function onChangeLocalidad(e) {
    const locId = e.target.value
    const loc = localidades.find((l) => String(l.id) === String(locId))
    setForm((f) => ({
      ...f,
      localidadId: locId,
      localidadNombre: loc?.nombre || ''
    }))
  }

  // ----------- Confirmar inscripción -----------
  async function confirmar(e) {
    e.preventDefault()
    if (!modalId) return

    setError('')
    setOk('')

    // Validaciones
    if (form.email.trim().toLowerCase() !== form.email2.trim().toLowerCase()) {
      setError('Los correos no coinciden')
      return
    }

    const dniLimpio = String(form.dni).trim().replaceAll('.', '').replaceAll(' ', '')
    if (!/^\d{7,8}$/.test(dniLimpio)) {
      setError('DNI inválido (7 u 8 dígitos, sin puntos)')
      return
    }

    if (!form.provinciaId || !form.localidadId) {
      setError('Provincia y Localidad son obligatorias')
      return
    }

    try {
      setLoadingInscribir(true)

      const payload = {
        nombre: form.nombreApellido.trim(),
        dni: dniLimpio,

        // nombres “humanos” para DB/CSV
        provincia: form.provinciaNombre,
        localidad: form.localidadNombre,

        // ids por si después querés normalizar
        provinciaId: form.provinciaId,
        localidadId: form.localidadId,

        email: form.email.trim().toLowerCase(),
        telefono: form.telefono.trim() || null
      }

      const res = await fetch(`${API}/api/encuentros/${modalId}/inscribir`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Error al inscribir')

      // refrescar cupos (viene inscriptosCount)
      setEncuentros((prev) => prev.map((enc) => (enc.id === data.id ? data : enc)))

      cerrarModal()
      mostrarOk('Inscripción registrada ✅')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoadingInscribir(false)
    }
  }

  const encuentroSel = encuentros.find((e) => e.id === modalId) || null

  return (
    <div className="container">
      <div className="topNav">
        <h1>Turnera (Público)</h1>
        <Link className="btn btnOutlineDark" to="/admin">Ir a Admin</Link>
      </div>

      {cargando && <p>Cargando…</p>}
      {error && <p className="error">{error}</p>}
      {ok && <p className="ok">{ok}</p>}

      <div className="grid">
        {encuentros.map((enc) => {
          const insc = Number(enc.inscriptosCount || 0)
          const cuposRestantes = enc.cupoTotal - insc
          const sinCupos = cuposRestantes <= 0

          return (
            <article className="card" key={enc.id}>
              <h2>{enc.titulo}</h2>
              <p>{enc.fecha} — {enc.hora}</p>
              <p><b>Cupos:</b> {cuposRestantes} / {enc.cupoTotal}</p>

              <button
                className="btn"
                type="button"
                onClick={() => abrirModal(enc.id)}
                disabled={sinCupos}
              >
                {sinCupos ? 'Completo' : 'Inscribirse'}
              </button>
            </article>
          )
        })}
      </div>

      {/* MODAL tipo Forms */}
      {encuentroSel && (
        <div className="modalOverlay" onClick={cerrarModal}>
          <div className="modal modalForm" onClick={(e) => e.stopPropagation()}>
            <div className="modalHeader">
              <h3>Inscripción</h3>
              <p className="modalSub">
                {encuentroSel.titulo} — {encuentroSel.fecha} {encuentroSel.hora}
              </p>
            </div>

            <form className="form formVertical" onSubmit={confirmar}>
              <div className="field">
                <label>1. Nombre y Apellido *</label>
                <input
                  value={form.nombreApellido}
                  onChange={(e) => setForm({ ...form, nombreApellido: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>2. DNI *</label>
                <input
                  inputMode="numeric"
                  placeholder="Sin puntos (7 u 8 dígitos)"
                  value={form.dni}
                  onChange={(e) => setForm({ ...form, dni: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>3. Provincia *</label>
                <select value={form.provinciaId} onChange={onChangeProvincia} required>
                  <option value="">
                    {cargandoProv ? 'Cargando…' : 'Seleccione una provincia'}
                  </option>
                  {provincias.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="field autocomplete">
                <label>4. Localidad *</label>

                <input
                  placeholder={form.provinciaId ? 'Escribí al menos 3 letras…' : 'Primero seleccione provincia'}
                  value={qLocalidad}
                  onChange={(e) => {
                    setQLocalidad(e.target.value)
                    // si cambia texto, invalido la localidad seleccionada
                    setForm((f) => ({ ...f, localidadId: '', localidadNombre: '' }))
                  }}
                  disabled={!form.provinciaId}
                  required
                  onBlur={() => {
                    // pequeño delay para permitir click en sugerencia
                    setTimeout(() => setLocalidadesVisibles(false), 150)
                  }}
                  onFocus={() => {
                    if (form.provinciaId && qLocalidad.trim().length >= 3) setLocalidadesVisibles(true)
                  }}
                />

                {form.provinciaId && qLocalidad.trim().length > 0 && qLocalidad.trim().length < 3 && (
                  <p className="muted">Escribí 3 letras o más para buscar.</p>
                )}

                {localidadesVisibles && (cargandoLoc || localidades.length > 0) && (
                  <div className="acPanel" role="listbox">
                    {cargandoLoc && <div className="acItem muted">Buscando…</div>}

                    {!cargandoLoc && localidades.length === 0 && qLocalidad.trim().length >= 3 && (
                      <div className="acItem muted">Sin resultados</div>
                    )}

                    {!cargandoLoc && localidades.map((l) => (
                      <button
                        type="button"
                        key={l.id}
                        className="acItem"
                        onMouseDown={(e) => e.preventDefault()} // evita que el blur cierre antes del click
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            localidadId: l.id,
                            localidadNombre: l.nombre
                          }))
                          setQLocalidad(l.nombre)
                          setLocalidadesVisibles(false)
                        }}
                      >
                        {l.nombre}
                      </button>
                    ))}
                  </div>
                )}

                {/* Validación visual */}
                {form.provinciaId && qLocalidad.trim().length >= 3 && !cargandoLoc && !form.localidadId && (
                  <p className="muted">Seleccioná una localidad de la lista.</p>
                )}
              </div>
              <div className="field">
                <label>5. Correo electrónico *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>6. Reingrese su correo *</label>
                <input
                  type="email"
                  value={form.email2}
                  onChange={(e) => setForm({ ...form, email2: e.target.value })}
                  required
                />
              </div>

              <div className="field">
                <label>7. Teléfono (opcional)</label>
                <input
                  inputMode="tel"
                  placeholder="Ej: 11 5555 5555"
                  value={form.telefono}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                />
              </div>

              <div className="modalActions">
                <button className="btn btnPrimary" type="submit" disabled={loadingInscribir}>
                  {loadingInscribir ? 'Guardando…' : 'Confirmar inscripción'}
                </button>
                <button className="btn btnGhost" type="button" onClick={cerrarModal}>
                  Cancelar
                </button>
              </div>

              <p className="muted" style={{ marginTop: 8 }}>
                * Campos obligatorios
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}