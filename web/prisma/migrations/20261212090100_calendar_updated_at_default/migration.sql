-- Samakan dengan schema.prisma (@updatedAt diisi Prisma, bukan default database).
ALTER TABLE "calendar_agendas" ALTER COLUMN "updated_at" DROP DEFAULT;
