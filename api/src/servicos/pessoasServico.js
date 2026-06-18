const prisma = require('../prismaClient')

const DIAS_VALIDOS = [
    'SEGUNDA',
    'TERCA',
    'QUARTA',
    'QUINTA',
    'SEXTA',
    'SABADO',
    'DOMINGO'
]

const PERIODOS_VALIDOS = [
    'MANHA',
    'TARDE'
]

const TIPOS_VALIDOS = [
    'APOIADOR',
    'PROFISSIONAL_SAUDE'
]

const STATUS_VALIDOS = [
    'ATIVO',
    'INATIVO'
]

function normalizarTelefone(telefone) {
    return telefone?.replace(/\D/g, '')
}

function validarTelefone(telefone) {
    if (!telefone) {
        throw new Error('Telefone é obrigatório.')
    }

    if (telefone.length < 12 || telefone.length > 13) {
        throw new Error('Telefone deve conter DDI, DDD e número. Exemplo: 5514999999999.')
    }
}

function validarDisponibilidades(disponibilidades = []) {
    if (!Array.isArray(disponibilidades)) {
        throw new Error('Disponibilidades deve ser uma lista.')
    }

    for (const item of disponibilidades) {
        if (!item.diaSemana) {
            throw new Error('Dia da semana é obrigatório na disponibilidade.')
        }

        if (!item.periodo) {
            throw new Error('Período é obrigatório na disponibilidade.')
        }

        if (!DIAS_VALIDOS.includes(item.diaSemana)) {
            throw new Error(`Dia da semana inválido: ${item.diaSemana}`)
        }

        if (!PERIODOS_VALIDOS.includes(item.periodo)) {
            throw new Error(`Período inválido: ${item.periodo}`)
        }
    }
}

async function criarPessoa(dados) {
    const nome = dados.nome?.trim()
    const telefone = normalizarTelefone(dados.telefone)
    const congregacao = dados.congregacao?.trim() || null
    const cidade = dados.cidade?.trim() || null
    const tipoPessoa = dados.tipoPessoa || 'APOIADOR'
    const disponibilidades = dados.disponibilidades || []

    if (!nome) {
        throw new Error('Nome é obrigatório.')
    }

    validarTelefone(telefone)

    if (!TIPOS_VALIDOS.includes(tipoPessoa)) {
        throw new Error('Tipo de pessoa inválido. Use APOIADOR ou PROFISSIONAL_SAUDE.')
    }

    validarDisponibilidades(disponibilidades)

    const pessoaExistente = await prisma.pessoa.findUnique({
        where: {
            telefone
        }
    })

    if (pessoaExistente) {
        throw new Error('Já existe uma pessoa cadastrada com este telefone.')
    }

    const pessoa = await prisma.pessoa.create({
        data: {
            nome,
            telefone,
            congregacao,
            cidade,
            tipoPessoa,
            disponibilidades: {
                create: disponibilidades.map((item) => ({
                    diaSemana: item.diaSemana,
                    periodo: item.periodo
                }))
            }
        },
        include: {
            disponibilidades: {
                orderBy: [
                    {
                        diaSemana: 'asc'
                    },
                    {
                        periodo: 'asc'
                    }
                ]
            }
        }
    })

    return pessoa
}

async function listarPessoas() {
    const pessoas = await prisma.pessoa.findMany({
        include: {
            disponibilidades: {
                orderBy: [
                    {
                        diaSemana: 'asc'
                    },
                    {
                        periodo: 'asc'
                    }
                ]
            }
        },
        orderBy: {
            criadoEm: 'desc'
        }
    })

    return pessoas
}

async function buscarPessoaPorId(id) {
    const pessoa = await prisma.pessoa.findUnique({
        where: {
            id
        },
        include: {
            disponibilidades: {
                orderBy: [
                    {
                        diaSemana: 'asc'
                    },
                    {
                        periodo: 'asc'
                    }
                ]
            }
        }
    })

    if (!pessoa) {
        throw new Error('Pessoa não encontrada.')
    }

    return pessoa
}

async function atualizarPessoa(id, dados) {
    const pessoaAtual = await buscarPessoaPorId(id)

    const nome = dados.nome?.trim()
    const telefone = dados.telefone ? normalizarTelefone(dados.telefone) : undefined
    const congregacao = dados.congregacao !== undefined ? dados.congregacao?.trim() || null : undefined
    const cidade = dados.cidade !== undefined ? dados.cidade?.trim() || null : undefined
    const tipoPessoa = dados.tipoPessoa
    const status = dados.status
    const disponibilidades = dados.disponibilidades

    if (telefone) {
        validarTelefone(telefone)

        if (telefone !== pessoaAtual.telefone) {
            const telefoneEmUso = await prisma.pessoa.findUnique({
                where: {
                    telefone
                }
            })

            if (telefoneEmUso) {
                throw new Error('Já existe outra pessoa cadastrada com este telefone.')
            }
        }
    }

    if (tipoPessoa && !TIPOS_VALIDOS.includes(tipoPessoa)) {
        throw new Error('Tipo de pessoa inválido. Use APOIADOR ou PROFISSIONAL_SAUDE.')
    }

    if (status && !STATUS_VALIDOS.includes(status)) {
        throw new Error('Status inválido. Use ATIVO ou INATIVO.')
    }

    if (disponibilidades !== undefined) {
        validarDisponibilidades(disponibilidades)
    }

    const pessoa = await prisma.$transaction(async (tx) => {
        await tx.pessoa.update({
            where: {
                id
            },
            data: {
                nome: nome || pessoaAtual.nome,
                telefone: telefone || pessoaAtual.telefone,
                congregacao: congregacao !== undefined ? congregacao : pessoaAtual.congregacao,
                cidade: cidade !== undefined ? cidade : pessoaAtual.cidade,
                tipoPessoa: tipoPessoa || pessoaAtual.tipoPessoa,
                status: status || pessoaAtual.status
            }
        })

        if (disponibilidades !== undefined) {
            await tx.disponibilidadePessoa.deleteMany({
                where: {
                    pessoaId: id
                }
            })

            if (disponibilidades.length > 0) {
                await tx.disponibilidadePessoa.createMany({
                    data: disponibilidades.map((item) => ({
                        pessoaId: id,
                        diaSemana: item.diaSemana,
                        periodo: item.periodo
                    }))
                })
            }
        }

        const pessoaAtualizada = await tx.pessoa.findUnique({
            where: {
                id
            },
            include: {
                disponibilidades: {
                    orderBy: [
                        {
                            diaSemana: 'asc'
                        },
                        {
                            periodo: 'asc'
                        }
                    ]
                }
            }
        })

        return pessoaAtualizada
    })

    return pessoa
}

async function removerPessoa(id) {
    await buscarPessoaPorId(id)

    const pessoa = await prisma.pessoa.update({
        where: {
            id
        },
        data: {
            status: 'INATIVO'
        },
        include: {
            disponibilidades: true
        }
    })

    return pessoa
}

module.exports = {
    criarPessoa,
    listarPessoas,
    buscarPessoaPorId,
    atualizarPessoa,
    removerPessoa
}