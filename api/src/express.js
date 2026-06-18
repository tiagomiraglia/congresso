const express = require('express')
const pessoasRotas = require('./rotas/pessoasRota')
const whatsappRotas = require('./rotas/whatsRota')
const { iniciarWhatsApp } = require('./servicos/whatsServico')
const escalasRotas = require('./rotas/escalasRota')
const avisosEscalaRotas = require('./rotas/avisosEscalaRota')   

const app = express()

app.use(express.json())

app.use('/whatsapp', whatsappRotas)
app.use('/pessoas', pessoasRotas)
app.use('/escalas', escalasRotas)
app.use('/avisos-escalas', avisosEscalaRotas)

async function start() {
    await iniciarWhatsApp()

    app.listen(3000, () => {
        console.log('API rodando na porta 3000')
    })
}

start()