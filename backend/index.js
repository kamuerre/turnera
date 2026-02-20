require('dotenv').config()
const express = require('express')
const cors = require('cors')

const encuentrosRoutes = require('./routes/encuentros.routes')
const authRoutes = require('./routes/auth.routes')
const georefRoutes = require('./routes/georef.routes')

const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/encuentros', encuentrosRoutes)
app.use('/georef', georefRoutes)

app.listen(3001, () => {
  console.log('Backend listo en http://localhost:3001')
})