const prisma = require('./src/prismaClient')

async function main() {
    const aparecida = await prisma.pessoa.findUnique({
        where: {
            telefone: '5514981439847'
        },
        include: {
            disponibilidades: true
        }
    })

    console.log(JSON.stringify(aparecida, null, 2))
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect()
    })
