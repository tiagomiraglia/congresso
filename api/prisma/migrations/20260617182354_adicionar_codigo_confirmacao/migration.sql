/*
  Warnings:

  - A unique constraint covering the columns `[codigo]` on the table `confirmacoes_escala` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "confirmacoes_escala" ADD COLUMN     "codigo" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "confirmacoes_escala_codigo_key" ON "confirmacoes_escala"("codigo");
