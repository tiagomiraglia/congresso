const {
    buscarEscalasParaAvisar,
    enviarAvisoEscala,
    processarAvisosEscalas
} = require('../servicos/avisosEscalaServico')

async function listarPendentes(req, res) {
    try {
        const minutosAntes = req.query.minutos
            ? Number(req.query.minutos)
            : 5

        const escalas = await buscarEscalasParaAvisar(minutosAntes)

        return res.json({
            sucesso: true,
            total: escalas.length,
            escalas
        })

    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            erro: error.message
        })
    }
}

async function enviarManual(req, res) {
    try {
        const { escalaId } = req.params

        const resultado = await enviarAvisoEscala(escalaId)

        return res.json({
            sucesso: true,
            mensagem: 'Aviso de escala enviado com sucesso.',
            resultado
        })

    } catch (error) {
        return res.status(400).json({
            sucesso: false,
            erro: error.message
        })
    }
}

async function processar(req, res) {
    try {
        const resultado = await processarAvisosEscalas()

        return res.json({
            sucesso: true,
            mensagem: 'Processamento de avisos executado.',
            resultado
        })

    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            erro: error.message
        })
    }
}

module.exports = {
    listarPendentes,
    enviarManual,
    processar
}