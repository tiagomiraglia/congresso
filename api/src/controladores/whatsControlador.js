const {
    mandarMensagem,
    statusWhatsApp
} = require('../servicos/whatsServico')

async function enviar(req, res) {
    try {
        const { numero, mensagem } = req.body

        if (!numero || !mensagem) {
            return res.status(400).json({
                sucesso: false,
                erro: 'Número e mensagem são obrigatórios.'
            })
        }

        const resultado = await mandarMensagem(numero, mensagem)

        return res.json({
            sucesso: true,
            mensagem: 'Mensagem enviada com sucesso.',
            resultado
        })

    } catch (error) {
        return res.status(500).json({
            sucesso: false,
            erro: error.message
        })
    }
}

function status(req, res) {
    return res.json(statusWhatsApp())
}

module.exports = {
    enviar,
    status
}