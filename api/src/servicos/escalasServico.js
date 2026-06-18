const prisma = require('../prismaClient')

const STATUS_ESCALA_VALIDOS = [
    'AGENDADA',
    'AVISO_ENVIADO',
    'CONFIRMADA',
    'RECUSADA',
    'SEM_RESPOSTA',
    'SUBSTITUIDA',
    'CANCELADA'
]

function validarData(data, nomeCampo) {
    if (!data) {
        throw new Error(`${nomeCampo} é obrigatório.`)
    }

    const dataConvertida = new Date(data)

    if (isNaN(dataConvertida.getTime())) {
        throw new Error(`${nomeCampo} inválido.`)
    }

    return dataConvertida
}

async function criarEscala(dados) {
    const titulo = dados.titulo?.trim()
    const descricao = dados.descricao?.trim() || null
    const pessoaId = dados.pessoaId

    if (!titulo) {
        throw new Error('Título é obrigatório.')
    }

    if (!pessoaId) {
        throw new Error('Pessoa é obrigatória.')
    }

    const pessoa = await prisma.pessoa.findUnique({
        where: {
            id: pessoaId
        }
    })

    if (!pessoa) {
        throw new Error('Pessoa não encontrada.')
    }

    if (pessoa.status !== 'ATIVO') {
        throw new Error('Não é possível criar escala para uma pessoa inativa.')
    }

    const dataHoraInicio = validarData(dados.dataHoraInicio, 'Data/hora de início')

    const dataHoraFim = dados.dataHoraFim
        ? new Date(dados.dataHoraFim)
        : null

    if (dataHoraFim && isNaN(dataHoraFim.getTime())) {
        throw new Error('Data/hora de fim inválida.')
    }

    if (dataHoraFim && dataHoraFim <= dataHoraInicio) {
        throw new Error('Data/hora de fim deve ser maior que a data/hora de início.')
    }

    const escala = await prisma.escala.create({
        data: {
            titulo,
            descricao,
            dataHoraInicio,
            dataHoraFim,
            pessoaId,
            status: 'AGENDADA'
        },
        include: {
            pessoa: {
                include: {
                    disponibilidades: true
                }
            },
            confirmacoes: true,
            mensagens: true
        }
    })

    return escala
}

async function listarEscalas(filtros = {}) {
    const where = {}

    if (filtros.status) {
        where.status = filtros.status
    }

    if (filtros.pessoaId) {
        where.pessoaId = filtros.pessoaId
    }

    const escalas = await prisma.escala.findMany({
        where,
        include: {
            pessoa: {
                include: {
                    disponibilidades: true
                }
            },
            confirmacoes: true,
            mensagens: true
        },
        orderBy: {
            dataHoraInicio: 'asc'
        }
    })

    return escalas
}

async function buscarEscalaPorId(id) {
    const escala = await prisma.escala.findUnique({
        where: {
            id
        },
        include: {
            pessoa: {
                include: {
                    disponibilidades: true
                }
            },
            confirmacoes: true,
            mensagens: true
        }
    })

    if (!escala) {
        throw new Error('Escala não encontrada.')
    }

    return escala
}

async function atualizarEscala(id, dados) {
    const escalaAtual = await buscarEscalaPorId(id)

    const titulo = dados.titulo?.trim()
    const descricao = dados.descricao !== undefined
        ? dados.descricao?.trim() || null
        : undefined

    const pessoaId = dados.pessoaId
    const status = dados.status

    if (status && !STATUS_ESCALA_VALIDOS.includes(status)) {
        throw new Error('Status de escala inválido.')
    }

    if (pessoaId) {
        const pessoa = await prisma.pessoa.findUnique({
            where: {
                id: pessoaId
            }
        })

        if (!pessoa) {
            throw new Error('Pessoa não encontrada.')
        }

        if (pessoa.status !== 'ATIVO') {
            throw new Error('Não é possível vincular uma pessoa inativa à escala.')
        }
    }

    let dataHoraInicio = escalaAtual.dataHoraInicio
    let dataHoraFim = escalaAtual.dataHoraFim

    if (dados.dataHoraInicio) {
        dataHoraInicio = validarData(dados.dataHoraInicio, 'Data/hora de início')
    }

    if (dados.dataHoraFim !== undefined) {
        dataHoraFim = dados.dataHoraFim
            ? new Date(dados.dataHoraFim)
            : null

        if (dataHoraFim && isNaN(dataHoraFim.getTime())) {
            throw new Error('Data/hora de fim inválida.')
        }
    }

    if (dataHoraFim && dataHoraFim <= dataHoraInicio) {
        throw new Error('Data/hora de fim deve ser maior que a data/hora de início.')
    }

    const escala = await prisma.escala.update({
        where: {
            id
        },
        data: {
            titulo: titulo || escalaAtual.titulo,
            descricao: descricao !== undefined ? descricao : escalaAtual.descricao,
            dataHoraInicio,
            dataHoraFim,
            pessoaId: pessoaId || escalaAtual.pessoaId,
            status: status || escalaAtual.status
        },
        include: {
            pessoa: {
                include: {
                    disponibilidades: true
                }
            },
            confirmacoes: true,
            mensagens: true
        }
    })

    return escala
}

async function cancelarEscala(id) {
    await buscarEscalaPorId(id)

    const escala = await prisma.escala.update({
        where: {
            id
        },
        data: {
            status: 'CANCELADA'
        },
        include: {
            pessoa: {
                include: {
                    disponibilidades: true
                }
            },
            confirmacoes: true,
            mensagens: true
        }
    })

    return escala
}

module.exports = {
    criarEscala,
    listarEscalas,
    buscarEscalaPorId,
    atualizarEscala,
    cancelarEscala
}