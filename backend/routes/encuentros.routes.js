const express = require('express')
const controller = require('../controllers/encuentros.controller')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

router.get('/', controller.listar)                 // público
router.post('/', requireAuth, controller.crear)    // admin
router.post('/:id/inscribir', controller.inscribir) // público

router.get('/:id/inscriptos', requireAuth, controller.verInscriptos) // admin (JSON)
router.get('/:id/inscriptos.csv', requireAuth, controller.exportarCSV) // admin (CSV)

module.exports = router