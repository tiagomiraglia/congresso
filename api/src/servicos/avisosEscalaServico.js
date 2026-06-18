const prisma = require('../prismaClient')

const MINUTOS_ANTES_AVISO = 30

function formatarDataHora(data) {
    return new Date(data).toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })
}

function obterDiaSemanaCodigo(data) {
    const dia = new Date(data).toLocaleDateString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        weekday: 'short'
    })

    const normalizado = dia
        .replace('.', '')
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')

    const mapa = {
        SEG: 'SEG',
        TER: 'TER',
        QUA: 'QUA',
        QUI: 'QUI',
        SEX: 'SXT',
        SAB: 'SAB',
        DOM: 'DOM'
    }

    return mapa[normalizado] || normalizado.slice(0, 3)
}

function obterHoraCodigo(data) {
    return new Date(data)
        .toLocaleTimeString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        })
        .replace(':', '')
}

function gerarCodigoConfirmacao(confirmacaoId, dataHoraInicio) {
    const dia = obterDiaSemanaCodigo(dataHoraInicio)
    const hora = obterHoraCodigo(dataHoraInicio)
    const sufixo = confirmacaoId.slice(0, 4).toUpperCase()

    return `ESC-${dia}-${hora}-${sufixo}`
}

function montarMensagemDetalhesAviso(escala) {
    const nome = escala.pessoa.nome
    const titulo = escala.titulo
    const dataHora = formatarDataHora(escala.dataHoraInicio)

    const ehSubstituicao = escala.descricao
        ?.toLowerCase()
        .includes('substituição automática')

    if (ehSubstituicao) {
        return `Olá, ${nome}. Houve um imprevisto com o irmão ou irmã que estava designado(a).

Você poderia fazer esta substituição?

Designação: ${titulo}
Horário: ${dataHora}

Para aceitar, copie e envie a próxima mensagem.

Se não puder, copie e envie a última mensagem.`
    }

    return `Olá, ${nome}. Sua designação começará em ${MINUTOS_ANTES_AVISO} minutos.

Designação: ${titulo}
Horário: ${dataHora}

Para confirmar, copie e envie a próxima mensagem.

Caso não consiga participar, copie e envie a última mensagem.`
}

function montarMensagemCodigoConfirmacao(codigoConfirmacao) {
    return codigoConfirmacao
}

function montarMensagemRecusa(codigoConfirmacao) {
    return `não ${codigoConfirmacao}`
}

async function buscarEscalasParaAvisar(minutosAntes = MINUTOS_ANTES_AVISO) {
    const agora = new Date()
    const limite = new Date(agora.getTime() + minutosAntes * 60 * 1000)

    const escalas = await prisma.escala.findMany({
        where: {
            status: 'AGENDADA',
            avisoEnviado: false,
            dataHoraInicio: {
                gte: agora,
                lte: limite
            },
            pessoa: {
                status: 'ATIVO'
            }
        },
        include: {
            pessoa: true
        },
        orderBy: {
            dataHoraInicio: 'asc'
        }
    })

    return escalas
}

function extrairWhatsappMessageId(resultadoEnvio) {
    return (
        resultadoEnvio?.id ||
        resultadoEnvio?.key?.id ||
        resultadoEnvio?.resultado?.id ||
        resultadoEnvio?.resultado?.key?.id ||
        null
    )
}

async function salvarMensagemEnviada({
    escala,
    textoMensagem,
    resultadoEnvio
}) {
    const whatsappMessageId = extrairWhatsappMessageId(resultadoEnvio)

    return await prisma.mensagemWhatsApp.create({
        data: {
            whatsappMessageId,
            telefone: escala.pessoa.telefone,
            conteudo: textoMensagem,
            direcao: 'ENVIADA',
            status: 'PENDING',
            escalaId: escala.id,
            pessoaId: escala.pessoa.id
        }
    })
}

async function enviarMensagemWhatsApp(numero, mensagem) {
    /*
        Importação direta e tardia para evitar dependência circular.

        Ciclo anterior:
        whatsServico -> whatsConexao -> whatsReceber
        -> substituicoesEscalaServico -> avisosEscalaServico
        -> whatsServico

        Por isso, aqui chamamos diretamente o módulo de envio somente
        quando a mensagem realmente precisa ser enviada.
    */

    const { enviarMensagem } = require('../whatsapp/whatsEnviar')

    return await enviarMensagem(numero, mensagem)
}

async function enviarESalvarMensagem({
    escala,
    textoMensagem
}) {
    const resultadoEnvio = await enviarMensagemWhatsApp(
        escala.pessoa.telefone,
        textoMensagem
    )

    const mensagemCriada = await salvarMensagemEnviada({
        escala,
        textoMensagem,
        resultadoEnvio
    })

    return {
        mensagem: mensagemCriada,
        resultadoEnvio
    }
}

async function enviarAvisoEscala(escalaId) {
    const escala = await prisma.escala.findUnique({
        where: {
            id: escalaId
        },
        include: {
            pessoa: true
        }
    })

    if (!escala) {
        throw new Error('Escala não encontrada.')
    }

    if (escala.status !== 'AGENDADA') {
        throw new Error('A escala não está com status AGENDADA.')
    }

    if (escala.avisoEnviado) {
        throw new Error('O aviso desta escala já foi enviado.')
    }

    if (!escala.pessoa) {
        throw new Error('A escala não possui pessoa vinculada.')
    }

    if (escala.pessoa.status !== 'ATIVO') {
        throw new Error('A pessoa vinculada à escala está inativa.')
    }

    let confirmacaoCriada = await prisma.confirmacaoEscala.create({
        data: {
            escalaId: escala.id,
            pessoaId: escala.pessoa.id,
            status: 'PENDENTE'
        }
    })

    const codigoConfirmacao = gerarCodigoConfirmacao(
        confirmacaoCriada.id,
        escala.dataHoraInicio
    )

    confirmacaoCriada = await prisma.confirmacaoEscala.update({
        where: {
            id: confirmacaoCriada.id
        },
        data: {
            codigo: codigoConfirmacao
        }
    })

    const mensagensParaEnviar = [
        montarMensagemDetalhesAviso(escala),
        montarMensagemCodigoConfirmacao(codigoConfirmacao),
        montarMensagemRecusa(codigoConfirmacao)
    ]

    const mensagensCriadas = []
    const resultadosEnvio = []

    for (const textoMensagem of mensagensParaEnviar) {
        const resultado = await enviarESalvarMensagem({
            escala,
            textoMensagem
        })

        mensagensCriadas.push(resultado.mensagem)
        resultadosEnvio.push(resultado.resultadoEnvio)
    }

    const mensagemCodigo = mensagensCriadas[1]

    confirmacaoCriada = await prisma.confirmacaoEscala.update({
        where: {
            id: confirmacaoCriada.id
        },
        data: {
            mensagemId: mensagemCodigo.id
        }
    })

    const escalaAtualizada = await prisma.escala.update({
        where: {
            id: escala.id
        },
        data: {
            status: 'AVISO_ENVIADO',
            avisoEnviado: true,
            avisoEnviadoEm: new Date()
        },
        include: {
            pessoa: true,
            confirmacoes: true,
            mensagens: true
        }
    })

    return {
        escala: escalaAtualizada,
        mensagens: mensagensCriadas,
        confirmacao: confirmacaoCriada,
        resultadosEnvio
    }
}

async function processarAvisosEscalas() {
    const escalas = await buscarEscalasParaAvisar(MINUTOS_ANTES_AVISO)

    const resultados = []

    for (const escala of escalas) {
        try {
            const resultado = await enviarAvisoEscala(escala.id)

            resultados.push({
                sucesso: true,
                escalaId: escala.id,
                pessoa: escala.pessoa.nome,
                resultado
            })
        } catch (error) {
            resultados.push({
                sucesso: false,
                escalaId: escala.id,
                erro: error.message
            })
        }
    }

    return {
        total: escalas.length,
        minutosAntes: MINUTOS_ANTES_AVISO,
        resultados
    }
}

module.exports = {
    buscarEscalasParaAvisar,
    enviarAvisoEscala,
    processarAvisosEscalas
}