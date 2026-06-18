const prisma = require('../prismaClient')
const { enviarAvisoEscala } = require('./avisosEscalaServico')

const TIMEZONE = 'America/Sao_Paulo'

function obterDiaSemanaEscala(data) {
    const dia = new Intl.DateTimeFormat('en-US', {
        timeZone: TIMEZONE,
        weekday: 'short'
    }).format(new Date(data)).toUpperCase()

    const mapa = {
        SUN: 'DOMINGO',
        MON: 'SEGUNDA',
        TUE: 'TERCA',
        WED: 'QUARTA',
        THU: 'QUINTA',
        FRI: 'SEXTA',
        SAT: 'SABADO'
    }

    return mapa[dia]
}

function obterPeriodoEscala(data) {
    const horaTexto = new Intl.DateTimeFormat('en-US', {
        timeZone: TIMEZONE,
        hour: '2-digit',
        hour12: false
    }).format(new Date(data))

    const hora = Number(horaTexto)

    if (hora < 12) {
        return 'MANHA'
    }

    return 'TARDE'
}

async function buscarSubstitutoDisponivel(escalaOriginal) {
    const diaSemana = obterDiaSemanaEscala(escalaOriginal.dataHoraInicio)
    const periodo = obterPeriodoEscala(escalaOriginal.dataHoraInicio)

    console.log('Buscando substituto para:')
    console.log('Dia da semana:', diaSemana)
    console.log('Período:', periodo)
    console.log('Pessoa original:', escalaOriginal.pessoaId)

    if (!diaSemana || !periodo) {
        throw new Error('Não foi possível identificar dia/período da escala.')
    }

    const substituto = await prisma.pessoa.findFirst({
        where: {
            status: 'ATIVO',
            id: {
                not: escalaOriginal.pessoaId
            },
            disponibilidades: {
                some: {
                    diaSemana,
                    periodo
                }
            },
            escalas: {
                none: {
                    dataHoraInicio: escalaOriginal.dataHoraInicio,
                    status: {
                        in: [
                            'AGENDADA',
                            'AVISO_ENVIADO',
                            'CONFIRMADA'
                        ]
                    }
                }
            }
        },
        include: {
            disponibilidades: true
        },
        orderBy: {
            nome: 'asc'
        }
    })

    if (substituto) {
        console.log('Substituto encontrado:', substituto.nome, substituto.telefone)
    } else {
        console.log('Nenhum substituto encontrado.')
    }

    return substituto
}

async function acionarSubstitutoParaEscala(escalaOriginalId) {
    const escalaOriginal = await prisma.escala.findUnique({
        where: {
            id: escalaOriginalId
        },
        include: {
            pessoa: true
        }
    })

    if (!escalaOriginal) {
        throw new Error('Escala original não encontrada.')
    }

    if (escalaOriginal.status !== 'RECUSADA') {
        throw new Error('A escala original ainda não está recusada.')
    }

    const substituto = await buscarSubstitutoDisponivel(escalaOriginal)

    if (!substituto) {
        console.log('Nenhum substituto disponível encontrado para a escala:', escalaOriginal.id)

        return {
            sucesso: false,
            motivo: 'Nenhum substituto disponível encontrado.',
            escalaOriginal
        }
    }

    const novaEscala = await prisma.escala.create({
        data: {
            titulo: escalaOriginal.titulo,
            descricao: `Substituição automática. Escala original recusada por ${escalaOriginal.pessoa.nome}.`,
            dataHoraInicio: escalaOriginal.dataHoraInicio,
            dataHoraFim: escalaOriginal.dataHoraFim,
            pessoaId: substituto.id,
            status: 'AGENDADA'
        },
        include: {
            pessoa: true
        }
    })

    const avisoSubstituto = await enviarAvisoEscala(novaEscala.id)

    console.log('Substituto acionado:', substituto.nome)
    console.log('Nova escala criada:', novaEscala.id)

    return {
        sucesso: true,
        substituto,
        escalaOriginal,
        novaEscala,
        avisoSubstituto
    }
}

module.exports = {
    acionarSubstitutoParaEscala,
    buscarSubstitutoDisponivel
}