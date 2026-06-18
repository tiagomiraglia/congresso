/*
  Warnings:

  - The values [AMBOS] on the enum `PeriodoDisponibilidade` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PeriodoDisponibilidade_new" AS ENUM ('MANHA', 'TARDE');
ALTER TYPE "PeriodoDisponibilidade" RENAME TO "PeriodoDisponibilidade_old";
ALTER TYPE "PeriodoDisponibilidade_new" RENAME TO "PeriodoDisponibilidade";
DROP TYPE "public"."PeriodoDisponibilidade_old";
COMMIT;
