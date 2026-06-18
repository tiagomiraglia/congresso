const prisma = require('../prismaClient')
const { acionarSubstitutoParaEscala } = require('../servicos/substituicoesEscalaServico')

function extrairTextoMensagem(message) {
    return (
        message?.conversation ||
        message?.extendedTextMessage?.text ||
        message?.imageMessage?.caption ||
        message?.videoMessage?.caption ||
        ''
    )
}

function extrairCodigoConfirmacao(texto) {
    if (!texto) {
        return null
    }

    const textoNormalizado = texto
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')

    const match = textoNormalizado.match(/ESC-[A-Z]{3}-[0-9]{4}-[A-Z0-9]{4}/)

    return match ? match[0] : null
}

function extrairIdMensagemRespondida(message) {
    return (
        message?.extendedTextMessage?.contextInfo?.stanzaId ||
        message?.imageMessage?.contextInfo?.stanzaId ||
        message?.videoMessage?.contextInfo?.stanzaId ||
        message?.documentMessage?.contextInfo?.stanzaId ||
        null
    )
}

function limparNumeroJid(jid) {
    if (!jid) {
        return ''
    }

    const semDominio = jid.split('@')[0]
    const semDispositivo = semDominio.split(':')[0]

    return semDispositivo.replace(/\D/g, '')
}

function normalizarTexto(texto) {
    return texto
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
}

function removerCodigoConfirmacaoDoTexto(texto) {
    if (!texto) {
        return ''
    }

    return texto
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ESC-[A-Z]{3}-[0-9]{4}-[A-Z0-9]{4}/g, '')
        .replace(/[^A-Z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
}

function interpretarResposta(texto) {
    if (!texto) {
        return 'DESCONHECIDO'
    }

    const codigoConfirmacao = extrairCodigoConfirmacao(texto)

    const textoSemCodigo = removerCodigoConfirmacaoDoTexto(texto)
    const resposta = normalizarTexto(textoSemCodigo)

    const respostasConfirmacao = [
        '',
        '1',
        'sim',
        's',
        'ok',
        'confirmo',
        'confirmado',
        'confirmada',
        'tudo certo',
        'estou confirmado',
        'estou confirmada'
    ]

    const respostasRecusa = [
        '2',
        'nao',
        'n',
        'nao posso',
        'nao vou conseguir',
        'nao consigo',
        'recuso',
        'cancelar'
    ]

    if (codigoConfirmacao && respostasRecusa.includes(resposta)) {
        return 'RECUSADO'
    }

    if (codigoConfirmacao && respostasConfirmacao.includes(resposta)) {
        return 'CONFIRMADO'
    }

    if (respostasRecusa.includes(resposta)) {
        return 'RECUSADO'
    }

    if (respostasConfirmacao.includes(resposta)) {
        return 'CONFIRMADO'
    }

    return 'DESCONHECIDO'
}

async function salvarMensagemRecebida({
    whatsappMessageId,
    telefone,
    conteudo,
    pessoaId,
    escalaId
}) {
    return await prisma.mensagemWhatsApp.create({
        data: {
            whatsappMessageId,
            telefone,
            conteudo,
            direcao: 'RECEBIDA',
            status: 'ENTREGUE',
            pessoaId: pessoaId || null,
            escalaId: escalaId || null
        }
    })
}

async function localizarConfirmacaoPorMensagemRespondida(idMensagemRespondida) {
    if (!idMensagemRespondida) {
        return null
    }

    const confirmacao = await prisma.confirmacaoEscala.findFirst({
        where: {
            status: 'PENDENTE',
            escala: {
                status: 'AVISO_ENVIADO'
            },
            mensagem: {
                whatsappMessageId: idMensagemRespondida
            }
        },
        include: {
            escala: true,
            pessoa: true,
            mensagem: true
        },
        orderBy: {
            criadoEm: 'desc'
        }
    })

    if (confirmacao) {
        console.log('Confirmação localizada pela mensagem respondida:', idMensagemRespondida)
    }

    return confirmacao
}

async function localizarConfirmacaoPorCodigo(codigoConfirmacao) {
    if (!codigoConfirmacao) {
        return null
    }

    const confirmacao = await prisma.confirmacaoEscala.findFirst({
        where: {
            codigo: codigoConfirmacao,
            status: 'PENDENTE',
            escala: {
                status: 'AVISO_ENVIADO'
            }
        },
        include: {
            escala: true,
            pessoa: true,
            mensagem: true
        }
    })

    if (confirmacao) {
        console.log('Confirmação localizada pelo código:', codigoConfirmacao)
    }

    return confirmacao
}

async function localizarConfirmacaoPorTelefone(telefone) {
    if (!telefone) {
        return null
    }

    const pessoa = await prisma.pessoa.findUnique({
        where: {
            telefone
        }
    })

    if (!pessoa) {
        console.log('Telefone não localizado no cadastro:', telefone)
        return null
    }

    const confirmacao = await prisma.confirmacaoEscala.findFirst({
        where: {
            pessoaId: pessoa.id,
            status: 'PENDENTE',
            escala: {
                status: 'AVISO_ENVIADO'
            }
        },
        include: {
            escala: true,
            pessoa: true,
            mensagem: true
        },
        orderBy: {
            criadoEm: 'desc'
        }
    })

    if (confirmacao) {
        console.log('Confirmação localizada pelo telefone:', telefone)
    }

    return confirmacao
}

async function localizarConfirmacaoFallbackTeste() {
    const usarFallbackTeste = true

    if (!usarFallbackTeste) {
        return null
    }

    const confirmacao = await prisma.confirmacaoEscala.findFirst({
        where: {
            status: 'PENDENTE',
            escala: {
                status: 'AVISO_ENVIADO'
            }
        },
        include: {
            escala: true,
            pessoa: true,
            mensagem: true
        },
        orderBy: {
            criadoEm: 'desc'
        }
    })

    if (confirmacao) {
        console.log('Fallback de teste usado. Confirmação localizada:', confirmacao.codigo)
    }

    return confirmacao
}

async function localizarConfirmacaoPendente({
    telefone,
    codigoConfirmacao,
    idMensagemRespondida
}) {
    let confirmacaoPendente = null

    confirmacaoPendente = await localizarConfirmacaoPorMensagemRespondida(idMensagemRespondida)

    if (confirmacaoPendente) {
        return confirmacaoPendente
    }

    confirmacaoPendente = await localizarConfirmacaoPorCodigo(codigoConfirmacao)

    if (confirmacaoPendente) {
        return confirmacaoPendente
    }

    confirmacaoPendente = await localizarConfirmacaoPorTelefone(telefone)

    if (confirmacaoPendente) {
        return confirmacaoPendente
    }

    confirmacaoPendente = await localizarConfirmacaoFallbackTeste()

    return confirmacaoPendente
}

async function confirmarEscala({
    confirmacaoPendente,
    texto,
    mensagemRecebida,
    pessoa
}) {
    const resultado = await prisma.$transaction(async (tx) => {
        const confirmacao = await tx.confirmacaoEscala.update({
            where: {
                id: confirmacaoPendente.id
            },
            data: {
                status: 'CONFIRMADO',
                resposta: texto,
                respondidoEm: new Date()
            }
        })

        const escala = await tx.escala.update({
            where: {
                id: confirmacaoPendente.escalaId
            },
            data: {
                status: 'CONFIRMADA',
                confirmadoEm: new Date()
            },
            include: {
                pessoa: true,
                confirmacoes: true,
                mensagens: true
            }
        })

        return {
            confirmacao,
            escala
        }
    })

    console.log('Escala confirmada por:', pessoa.nome)

    return {
        sucesso: true,
        acao: 'CONFIRMADA',
        mensagem: mensagemRecebida,
        resultado
    }
}

async function recusarEscala({
    confirmacaoPendente,
    texto,
    mensagemRecebida,
    pessoa
}) {
    const resultado = await prisma.$transaction(async (tx) => {
        const confirmacao = await tx.confirmacaoEscala.update({
            where: {
                id: confirmacaoPendente.id
            },
            data: {
                status: 'RECUSADO',
                resposta: texto,
                respondidoEm: new Date()
            }
        })

        const escala = await tx.escala.update({
            where: {
                id: confirmacaoPendente.escalaId
            },
            data: {
                status: 'RECUSADA'
            },
            include: {
                pessoa: true,
                confirmacoes: true,
                mensagens: true
            }
        })

        return {
            confirmacao,
            escala
        }
    })

    console.log('Escala recusada por:', pessoa.nome)

    let substituicao = null

    try {
        substituicao = await acionarSubstitutoParaEscala(confirmacaoPendente.escalaId)
    } catch (error) {
        console.error('Erro ao acionar substituto:', error.message)

        substituicao = {
            sucesso: false,
            erro: error.message
        }
    }

    return {
        sucesso: true,
        acao: 'RECUSADA',
        mensagem: mensagemRecebida,
        resultado,
        substituicao
    }
}

async function processarRespostaEscala({
    telefone,
    texto,
    whatsappMessageId,
    codigoConfirmacao,
    idMensagemRespondida
}) {
    const tipoResposta = interpretarResposta(texto)

    const confirmacaoPendente = await localizarConfirmacaoPendente({
        telefone,
        codigoConfirmacao,
        idMensagemRespondida
    })

    if (!confirmacaoPendente) {
        console.log('Nenhuma confirmação pendente localizada.')
        console.log('Telefone recebido:', telefone)
        console.log('Código recebido:', codigoConfirmacao)
        console.log('ID mensagem respondida:', idMensagemRespondida)

        await salvarMensagemRecebida({
            whatsappMessageId,
            telefone,
            conteudo: texto,
            pessoaId: null,
            escalaId: null
        })

        return {
            sucesso: false,
            motivo: 'Nenhuma confirmação pendente localizada.'
        }
    }

    const pessoa = confirmacaoPendente.pessoa

    const mensagemRecebida = await salvarMensagemRecebida({
        whatsappMessageId,
        telefone,
        conteudo: texto,
        pessoaId: pessoa.id,
        escalaId: confirmacaoPendente.escalaId
    })

    if (tipoResposta === 'DESCONHECIDO') {
        console.log('Resposta não reconhecida:', texto)

        return {
            sucesso: false,
            motivo: 'Resposta não reconhecida.',
            mensagem: mensagemRecebida
        }
    }

    if (tipoResposta === 'CONFIRMADO') {
        return await confirmarEscala({
            confirmacaoPendente,
            texto,
            mensagemRecebida,
            pessoa
        })
    }

    if (tipoResposta === 'RECUSADO') {
        return await recusarEscala({
            confirmacaoPendente,
            texto,
            mensagemRecebida,
            pessoa
        })
    }

    return {
        sucesso: false,
        motivo: 'Resposta não processada.'
    }
}

function registrarRecebimentoMensagens(sock) {
    sock.ev.on('messages.upsert', async ({ messages }) => {
        for (const msg of messages) {
            try {
                if (!msg.message) {
                    continue
                }

                if (msg.key.fromMe) {
                    continue
                }

                const remoteJid = msg.key.remoteJid
                const telefone = limparNumeroJid(remoteJid)
                const texto = extrairTextoMensagem(msg.message)
                const whatsappMessageId = msg.key.id
                const codigoConfirmacao = extrairCodigoConfirmacao(texto)
                const idMensagemRespondida = extrairIdMensagemRespondida(msg.message)

                console.log('Mensagem recebida:')
                console.log('remoteJid:', remoteJid)
                console.log('telefone:', telefone)
                console.log('texto:', texto)
                console.log('codigoConfirmacao:', codigoConfirmacao)
                console.log('idMensagemRespondida:', idMensagemRespondida)
                console.log('whatsappMessageId:', whatsappMessageId)

                if (!texto) {
                    continue
                }

                await processarRespostaEscala({
                    telefone,
                    texto,
                    whatsappMessageId,
                    codigoConfirmacao,
                    idMensagemRespondida
                })
            } catch (error) {
                console.error('Erro ao processar mensagem recebida:', error)
            }
        }
    })
}

module.exports = {
    registrarRecebimentoMensagens,
    processarRespostaEscala
}