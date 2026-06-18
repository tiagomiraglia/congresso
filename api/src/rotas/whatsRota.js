const express = require('express')
const router = express.Router()

const {
    enviar,
    status
} = require('../controladores/whatsControlador')

router.get('/status', status)
router.post('/enviar', enviar)

module.exports = router