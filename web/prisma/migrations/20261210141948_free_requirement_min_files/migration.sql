-- AlterTable
ALTER TABLE "free_requirements" ADD COLUMN     "min_files" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "registration_requirement_submissions" ADD COLUMN     "file_keys" TEXT[] DEFAULT ARRAY[]::TEXT[];
