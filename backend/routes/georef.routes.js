const express = require('express')
const router = express.Router()

router.get('/provincias', async (req, res) => {
  const r = await fetch(
    'https://apis.datos.gob.ar/georef/api/v2.0/provincias?campos=id,nombre&max=100'
  )
  const data = await r.json()
  res.json(data)
})

router.get('/localidades', async (req, res) => {
  const { provincia, nombre, max = '50' } = req.query

  const qs = new URLSearchParams({
    provincia: provincia || '',
    nombre: nombre || '',
    max: String(max),
    campos: 'id,nombre,provincia.id,provincia.nombre'
  })

  const url = `https://apis.datos.gob.ar/georef/api/v2.0/localidades?${qs.toString()}`
  const r = await fetch(url)
  const data = await r.json()
  res.json(data)
})

module.exports = router