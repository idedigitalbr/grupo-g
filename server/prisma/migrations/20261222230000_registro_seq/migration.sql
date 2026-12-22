-- AlterTable
ALTER TABLE "record" ADD COLUMN     "seq" SERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "record_seq_key" ON "record"("seq");
