let statusWhatsApp = {
    conectado: false,
    conectando: false,
    qr: null,
    ultimaConexao: null,
    ultimaDesconexao: null,
    motivoDesconexao: null
}

function setStatus(novoStatus) {
    statusWhatsApp = {
        ...statusWhatsApp,
        ...novoStatus
    }
}

function getStatus() {
    return statusWhatsApp
}

module.exports = {
    setStatus,
    getStatus
}