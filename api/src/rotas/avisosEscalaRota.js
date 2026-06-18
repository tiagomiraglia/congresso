const express = require('express')
const router = express.Router()

const {
    listarPendentes,
    enviarManual,
    processar
} = require('../controladores/avisosEscalaControlador')

router.get('/pendentes', listarPendentes)
router.post('/processar', processar)
router.post('/:escalaId/enviar', enviarManual)

module.exports = router