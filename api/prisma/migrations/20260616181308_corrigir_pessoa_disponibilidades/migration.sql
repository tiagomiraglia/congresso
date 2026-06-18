-- AlterTable
ALTER TABLE "pessoas" ADD COLUMN     "cidade" TEXT,
ADD COLUMN     "congregacao" TEXT,
ADD COLUMN     "tipoPessoa" "TipoPessoa" NOT NULL DEFAULT 'APOIADOR';

-- CreateTable
CREATE TABLE "disponibilidades_pessoa" (
    "id" TEXT NOT NULL,
    "pessoaId" TEXT NOT NULL,
    "diaSemana" "DiaSemana" NOT NULL,
    "periodo" "PeriodoDisponibilidade" NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "disponibilidades_pessoa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "disponibilidades_pessoa_pessoaId_diaSemana_periodo_key" ON "disponibilidades_pessoa"("pessoaId", "diaSemana", "periodo");

-- AddForeignKey
ALTER TABLE "disponibilidades_pessoa" ADD CONSTRAINT "disponibilidades_pessoa_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "pessoas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
