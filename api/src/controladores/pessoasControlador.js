const {
    criarPessoa,
    listarPessoas,
    buscarPessoaPorId,
    atualizarPessoa,
    removerPessoa
} = require('../servicos/pessoasServico')

async function criar(req, res) {
    try {
        const pessoa = await criarPessoa(req.body)

        return res.status(201).json({
            sucesso: true,
            mensagem: 'Pessoa cadastrada com sucesso.',
            pessoa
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
        const pessoas = await listarPessoas()

        return res.json({
            sucesso: true,
            pessoas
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

        const pessoa = await buscarPessoaPorId(id)

        return res.json({
            sucesso: true,
            pessoa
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

        const pessoa = await atualizarPessoa(id, req.body)

        return res.json({
            sucesso: true,
            mensagem: 'Pessoa atualizada com sucesso.',
            pessoa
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

        const pessoa = await removerPessoa(id)

        return res.json({
            sucesso: true,
            mensagem: 'Pessoa inativada com sucesso.',
            pessoa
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