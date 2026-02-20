const express = require('express')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')

const router = express.Router()

router.post('/login', (req, res) => {
  const { user, password } = req.body

  if (!user || !password) {
    return res.status(400).json({ error: 'Faltan datos' })
  }

  const adminUser = process.env.ADMIN_USER
  const passHash = process.env.ADMIN_PASS_HASH

  if (user !== adminUser) {
    return res.status(401).json({ error: 'Credenciales inválidas' })
  }

  const ok = bcrypt.compareSync(password, passHash)
  if (!ok) {
    return res.status(401).json({ error: 'Credenciales inválidas' })
  }

  const token = jwt.sign({ role: 'admin', user }, process.env.JWT_SECRET, {
    expiresIn: '2h'
  })

  res.json({ token })
})

module.exports = router