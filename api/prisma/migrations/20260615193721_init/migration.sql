-- CreateEnum
CREATE TYPE "StatusPessoa" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "StatusEscala" AS ENUM ('AGENDADA', 'AVISO_ENVIADO', 'CONFIRMADA', 'RECUSADA', 'SEM_RESPOSTA', 'SUBSTITUIDA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "StatusConfirmacao" AS ENUM ('PENDENTE', 'CONFIRMADO', 'RECUSADO', 'EXPIRADO');

-- CreateEnum
CREATE TYPE "DirecaoMensagem" AS ENUM ('ENVIADA', 'RECEBIDA');

-- CreateEnum
CREATE TYPE "StatusMensagem" AS ENUM ('PENDING', 'ENVIADA', 'ENTREGUE', 'LIDA', 'ERRO');

-- CreateTable
CREATE TABLE "pessoas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "status" "StatusPessoa" NOT NULL DEFAULT 'ATIVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pessoas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escalas" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "dataHoraInicio" TIMESTAMP(3) NOT NULL,
    "dataHoraFim" TIMESTAMP(3),
    "status" "StatusEscala" NOT NULL DEFAULT 'AGENDADA',
    "avisoEnviado" BOOLEAN NOT NULL DEFAULT false,
    "avisoEnviadoEm" TIMESTAMP(3),
    "confirmadoEm" TIMESTAMP(3),
    "pessoaId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "escalas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "confirmacoes_escala" (
    "id" TEXT NOT NULL,
    "status" "StatusConfirmacao" NOT NULL DEFAULT 'PENDENTE',
    "resposta" TEXT,
    "respondidoEm" TIMESTAMP(3),
    "escalaId" TEXT NOT NULL,
    "pessoaId" TEXT NOT NULL,
    "mensagemId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "confirmacoes_escala_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mensagens_whatsapp" (
    "id" TEXT NOT NULL,
    "whatsappMessageId" TEXT,
    "telefone" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "direcao" "DirecaoMensagem" NOT NULL,
    "status" "StatusMensagem" NOT NULL DEFAULT 'PENDING',
    "escalaId" TEXT,
    "pessoaId" TEXT,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadaEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mensagens_whatsapp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pessoas_telefone_key" ON "pessoas"("telefone");

-- CreateIndex
CREATE UNIQUE INDEX "mensagens_whatsapp_whatsappMessageId_key" ON "mensagens_whatsapp"("whatsappMessageId");

-- AddForeignKey
ALTER TABLE "escalas" ADD CONSTRAINT "escalas_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "pessoas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacoes_escala" ADD CONSTRAINT "confirmacoes_escala_escalaId_fkey" FOREIGN KEY ("escalaId") REFERENCES "escalas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacoes_escala" ADD CONSTRAINT "confirmacoes_escala_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "pessoas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacoes_escala" ADD CONSTRAINT "confirmacoes_escala_mensagemId_fkey" FOREIGN KEY ("mensagemId") REFERENCES "mensagens_whatsapp"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensagens_whatsapp" ADD CONSTRAINT "mensagens_whatsapp_escalaId_fkey" FOREIGN KEY ("escalaId") REFERENCES "escalas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mensagens_whatsapp" ADD CONSTRAINT "mensagens_whatsapp_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "pessoas"("id") ON DELETE SET NULL ON UPDATE CASCADE;
