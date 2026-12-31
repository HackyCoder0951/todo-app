-- AlterTable
ALTER TABLE "users" ADD COLUMN     "compactTasks" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "defaultPriority" "TaskPriority" NOT NULL DEFAULT 'LOW',
ADD COLUMN     "theme" TEXT NOT NULL DEFAULT 'dark';
