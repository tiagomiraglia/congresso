const { conectarWhatsApp } = require('../whatsapp/whatsConexao')
const { enviarMensagem } = require('../whatsapp/whatsEnviar')
const { getStatus } = require('../whatsapp/whatsStatus')

async function iniciarWhatsApp() {
    return await conectarWhatsApp()
}

async function mandarMensagem(numero, mensagem) {
    return await enviarMensagem(numero, mensagem)
}

function statusWhatsApp() {
    return getStatus()
}

module.exports = {
    iniciarWhatsApp,
    mandarMensagem,
    statusWhatsApp
}