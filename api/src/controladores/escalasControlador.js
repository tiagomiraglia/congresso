const {
    criarEscala,
    listarEscalas,
    buscarEscalaPorId,
    atualizarEscala,
    cancelarEscala
} = require('../servicos/escalasServico')

async function criar(req, res) {
    try {
        const escala = await criarEscala(req.body)

        return res.status(201).json({
            sucesso: true,
            mensagem: 'Escala cadastrada com sucesso.',
            escala
        })

    } catch (error) {
        return res.status(400).json({
            sucesso: false,
            erro: error.message
        })
    }
}

async function listar(req, res) {
    try {
        const escalas = await listarEscalas(req.query)

        return res.json({
            sucesso: true,
            escalas
        })

    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            erro: error.message
        })
    }
}

async function buscarPorId(req, res) {
    try {
        const { id } = req.params

        const escala = await buscarEscalaPorId(id)

        return res.json({
            sucesso: true,
            escala
        })

    } catch (error) {
        return res.status(404).json({
            sucesso: false,
            erro: error.message
        })
    }
}

async function atualizar(req, res) {
    try {
        const { id } = req.params

        const escala = await atualizarEscala(id, req.body)

        return res.json({
            sucesso: true,
            mensagem: 'Escala atualizada com sucesso.',
            escala
        })

    } catch (error) {
        return res.status(400).json({
            sucesso: false,
            erro: error.message
        })
    }
}

async function remover(req, res) {
    try {
        const { id } = req.params

        const escala = await cancelarEscala(id)

        return res.json({
            sucesso: true,
            mensagem: 'Escala cancelada com sucesso.',
            escala
        })

    } catch (error) {
        return res.status(400).json({
            sucesso: false,
            erro: error.message
        })
    }
}

module.exports = {
    criar,
    listar,
    buscarPorId,
    atualizar,
    remover
}