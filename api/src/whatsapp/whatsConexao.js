const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason
} = require('@whiskeysockets/baileys')

const QRCode = require('qrcode-terminal')
const { setStatus } = require('./whatsStatus')
const { registrarRecebimentoMensagens } = require('./whatsReceber')

let sock = null
let conectando = false

async function conectarWhatsApp() {
    if (conectando) {
        return sock
    }

    conectando = true

    try {
        setStatus({
            conectado: false,
            conectando: true,
            motivoDesconexao: null
        })

        const { state, saveCreds } = await useMultiFileAuthState('./auth_info')

        sock = makeWASocket({
            auth: state,
            printQRInTerminal: false
        })

        registrarRecebimentoMensagens(sock)

        sock.ev.on('creds.update', saveCreds)

        sock.ev.on('connection.update', async (update) => {
            const { connection, qr, lastDisconnect } = update

            if (qr) {
                console.log('QR Code recebido. Escaneie para conectar:')
                QRCode.generate(qr, { small: true })

                setStatus({
                    conectado: false,
                    conectando: true,
                    qr
                })
            }

            if (connection === 'open') {
                console.log('WhatsApp conectado com sucesso.')

                setStatus({
                    conectado: true,
                    conectando: false,
                    qr: null,
                    ultimaConexao: new Date(),
                    motivoDesconexao: null
                })

                conectando = false
            }

            if (connection === 'close') {
                const statusCode = lastDisconnect?.error?.output?.statusCode

                const deveReconectar =
                    statusCode !== DisconnectReason.loggedOut

                console.log('WhatsApp desconectado.')
                console.log('Código:', statusCode)
                console.log('Deve reconectar:', deveReconectar)

                setStatus({
                    conectado: false,
                    conectando: false,
                    ultimaDesconexao: new Date(),
                    motivoDesconexao: statusCode
                })

                sock = null
                conectando = false

                if (deveReconectar) {
                    setTimeout(() => {
                        conectarWhatsApp()
                    }, 5000)
                } else {
                    console.log('Sessão desconectada pelo WhatsApp. Será necessário escanear novo QR Code.')
                }
            }
        })

        return sock

    } catch (error) {
        console.error('Erro ao conectar WhatsApp:', error)

        setStatus({
            conectado: false,
            conectando: false,
            motivoDesconexao: error.message
        })

        sock = null
        conectando = false

        setTimeout(() => {
            conectarWhatsApp()
        }, 5000)
    }
}

function getSock() {
    return sock
}

module.exports = {
    conectarWhatsApp,
    getSock
}