const express = require('express')
const router = express.Router()

const {
    criar,
    listar,
    buscarPorId,
    atualizar,
    remover
} = require('../controladores/escalasControlador')

router.post('/', criar)
router.get('/', listar)
router.get('/:id', buscarPorId)
router.put('/:id', atualizar)
router.delete('/:id', remover)

module.exports = router