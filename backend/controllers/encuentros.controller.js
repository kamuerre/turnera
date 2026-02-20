const service = require('../services/encuentros.service')

async function listar(req, res) {
  try {
    const data = await service.listarPublico()
    res.json(data)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Error al cargar encuentros' })
  }
}

async function crear(req, res) {
  try {
    const { titulo, fecha, hora, cupoTotal } = req.body
    if (!titulo || !fecha || !hora || !cupoTotal) {
      return res.status(400).json({ error: 'Faltan datos' })
    }

    const cupo = Number(cupoTotal)
    if (!Number.isFinite(cupo) || cupo <= 0) {
      return res.status(400).json({ error: 'Cupo inválido' })
    }

    const nuevo = await service.crearEncuentro({ titulo, fecha, hora, cupoTotal: cupo })
    res.status(201).json(nuevo)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'Error al crear encuentro' })
  }
}

async function inscribir(req, res) {
  try {
    const encuentroId = Number(req.params.id)
    if (!Number.isFinite(encuentroId)) {
      return res.status(400).json({ error: 'ID inválido' })
    }

    let { nombre, email, dni, provincia, localidad } = req.body
    if (!nombre || !email) {
      return res.status(400).json({ error: 'Faltan datos' })
    }

    nombre = nombre.trim()
    email = email.trim().toLowerCase()
    dni = dni.trim()
    provincia = provincia.trim()
    localidad = localidad.trim()

    const actualizado = await service.inscribir({ encuentroId, nombre, email, dni, provincia, localidad })
    res.json(actualizado)
  } catch (e) {
    console.error(e)
    res.status(e.status || 500).json({ error: e.message || 'Error al inscribir' })
  }
}

async function verInscriptos(req, res) {
  try {
    const encuentroId = Number(req.params.id)
    if (!Number.isFinite(encuentroId)) {
      return res.status(400).json({ error: 'ID inválido' })
    }

    const data = await service.listarInscriptos(encuentroId)
    res.json(data)
  } catch (e) {
    console.error(e)
    res.status(e.status || 500).json({ error: e.message || 'Error al ver inscriptos' })
  }
}

async function exportarCSV(req, res) {
  try {
    const encuentroId = Number(req.params.id)
    if (!Number.isFinite(encuentroId)) {
      return res.status(400).send('ID inválido')
    }

    const { csv, titulo } = await service.exportarInscriptosCSV(encuentroId)
    const safeTitle = titulo.replaceAll(' ', '_').replaceAll('/', '-')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="inscriptos_${encuentroId}_${safeTitle}.csv"`
    )
    res.send(csv)
  } catch (e) {
    console.error(e)
    res.status(e.status || 500).send(e.message || 'Error al exportar')
  }
}

module.exports = { listar, crear, inscribir, verInscriptos, exportarCSV }