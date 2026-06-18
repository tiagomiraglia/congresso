const { getSock } = require('./whatsConexao')
const { getStatus } = require('./whatsStatus')

async function enviarMensagem(numero, mensagem) {
    const sock = getSock()
    const status = getStatus()

    if (!sock || !status.conectado) {
        throw new Error('WhatsApp não está conectado.')
    }

    const numeroLimpo = numero.replace(/\D/g, '')
    const jid = `${numeroLimpo}@s.whatsapp.net`

    const resultado = await sock.sendMessage(jid, {
        text: mensagem
    })

    const mensagemId = resultado?.key?.id || null

    return {
        id: mensagemId,
        numero: numeroLimpo,
        jid,
        status: 'PENDING',
        statusTexto: 'Pendente',
        resultado
    }
}

module.exports = {
    enviarMensagem
}