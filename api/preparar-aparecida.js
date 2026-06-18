const prisma = require('./src/prismaClient')

async function main() {
    const aparecida = await prisma.pessoa.upsert({
        where: {
            telefone: '5514981439847'
        },
        update: {
            nome: 'Aparecida',
            status: 'ATIVO',
            tipoPessoa: 'APOIADOR'
        },
        create: {
            nome: 'Aparecida',
            telefone: '5514981439847',
            status: 'ATIVO',
            tipoPessoa: 'APOIADOR'
        }
    })

    const dias = [
        'SEGUNDA',
        'TERCA',
        'QUARTA',
        'QUINTA',
        'SEXTA',
        'SABADO',
        'DOMINGO'
    ]

    const periodos = [
        'MANHA',
        'TARDE'
    ]

    const dados = []

    for (const diaSemana of dias) {
        for (const periodo of periodos) {
            dados.push({
                pessoaId: aparecida.id,
                diaSemana,
                periodo
            })
        }
    }

    await prisma.disponibilidadePessoa.createMany({
        data: dados,
        skipDuplicates: true
    })

    const pessoaCompleta = await prisma.pessoa.findUnique({
        where: {
            id: aparecida.id
        },
        include: {
            disponibilidades: true
        }
    })

    console.log(JSON.stringify(pessoaCompleta, null, 2))
}

main()
    .catch((error) => {
        console.error(error)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
