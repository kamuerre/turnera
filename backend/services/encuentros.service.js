const pool = require('../db')

async function listarPublico() {
  const [rows] = await pool.query(
    `SELECT 
       e.id, e.titulo, e.fecha, e.hora, e.cupoTotal,
       (SELECT COUNT(*) FROM inscriptos i WHERE i.encuentro_id = e.id) AS inscriptosCount
     FROM encuentros e
     ORDER BY e.fecha ASC, e.hora ASC`
  )

  return rows.map((r) => ({
    id: r.id,
    titulo: r.titulo,
    fecha: r.fecha,
    hora: r.hora,
    cupoTotal: r.cupoTotal,
    inscriptosCount: Number(r.inscriptosCount)
  }))
}

async function crearEncuentro({ titulo, fecha, hora, cupoTotal }) {
  const cupo = Number(cupoTotal)
  const [result] = await pool.query(
    'INSERT INTO encuentros (titulo, fecha, hora, cupoTotal) VALUES (?, ?, ?, ?)',
    [titulo, fecha, hora, cupo]
  )

  return {
    id: result.insertId,
    titulo,
    fecha,
    hora,
    cupoTotal: cupo,
    inscriptosCount: 0
  }
}

async function inscribir({ encuentroId, nombre, email, dni, provincia, localidad }) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()

    const [rows] = await conn.query(
      'SELECT cupoTotal, titulo, fecha, hora FROM encuentros WHERE id = ?',
      [encuentroId]
    )
    if (rows.length === 0) {
      await conn.rollback()
      const err = new Error('Encuentro no encontrado')
      err.status = 404
      throw err
    }

    const cupoTotal = rows[0].cupoTotal

    const [countRows] = await conn.query(
      'SELECT COUNT(*) AS total FROM inscriptos WHERE encuentro_id = ?',
      [encuentroId]
    )
    const totalInscriptos = Number(countRows[0].total)
    if (cupoTotal - totalInscriptos <= 0) {
      await conn.rollback()
      const err = new Error('Sin cupos')
      err.status = 400
      throw err
    }

    try {
      await conn.query(
        'INSERT INTO inscriptos (encuentro_id, nombre, email, dni, provincia, localidad) VALUES (?, ?, ?, ?, ?, ?)',
        [encuentroId, nombre, email, dni, provincia, localidad]
      )
    } catch (e) {
      if (e && e.code === 'ER_DUP_ENTRY') {
        await conn.rollback()
        const err = new Error('Ese email ya está inscripto en este encuentro')
        err.status = 400
        throw err
      }
      throw e
    }

    await conn.commit()

    // devolver formato público actualizado
    const [updated] = await conn.query(
      `SELECT 
         e.id, e.titulo, e.fecha, e.hora, e.cupoTotal,
         (SELECT COUNT(*) FROM inscriptos i WHERE i.encuentro_id = e.id) AS inscriptosCount
       FROM encuentros e
       WHERE e.id = ?`,
      [encuentroId]
    )

    return {
      id: updated[0].id,
      titulo: updated[0].titulo,
      fecha: updated[0].fecha,
      hora: updated[0].hora,
      cupoTotal: updated[0].cupoTotal,
      inscriptosCount: Number(updated[0].inscriptosCount)
    }
  } catch (e) {
    try { await conn.rollback() } catch {}
    throw e
  } finally {
    conn.release()
  }
}

async function listarInscriptos(encuentroId) {
  const [encRows] = await pool.query(
    'SELECT id, titulo, fecha, hora FROM encuentros WHERE id = ?',
    [encuentroId]
  )
  if (encRows.length === 0) {
    const err = new Error('Encuentro no encontrado')
    err.status = 404
    throw err
  }

  const [rows] = await pool.query(
    'SELECT id, nombre, email FROM inscriptos WHERE encuentro_id = ? ORDER BY id ASC',
    [encuentroId]
  )

  return {
    encuentro: encRows[0],
    inscriptos: rows
  }
}

async function exportarInscriptosCSV(encuentroId) {
  const { encuentro, inscriptos } = await listarInscriptos(encuentroId)

  const escape = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
  const header = ['id', 'nombre', 'email'].join(',')
  const lines = inscriptos.map((r) => [r.id, r.nombre, r.email].map(escape).join(','))
  const csv = [header, ...lines].join('\n')

  return { csv, titulo: encuentro.titulo }
}

module.exports = {
  listarPublico,
  crearEncuentro,
  inscribir,
  listarInscriptos,
  exportarInscriptosCSV
}