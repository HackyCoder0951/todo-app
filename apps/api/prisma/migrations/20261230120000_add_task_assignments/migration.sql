-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED', 'CANCELLED', 'COMPLETED');

-- CreateTable
CREATE TABLE "task_assignments" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "assignedById" UUID NOT NULL,
    "assignedToId" UUID NOT NULL,
    "requiresAcceptance" BOOLEAN NOT NULL DEFAULT false,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'PENDING',
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "task_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_assignments_assignedToId_status_assignedAt_idx"
ON "task_assignments"("assignedToId", "status", "assignedAt");

CREATE INDEX "task_assignments_assignedById_status_assignedAt_idx"
ON "task_assignments"("assignedById", "status", "assignedAt");

CREATE INDEX "task_assignments_taskId_assignedAt_idx"
ON "task_assignments"("taskId", "assignedAt");

-- Prisma schema indexes cannot express a partial unique index. This enforces
-- one pending or active assignment per task, including concurrent requests.
CREATE UNIQUE INDEX "task_assignments_one_open_per_task_key"
ON "task_assignments"("taskId")
WHERE "status" IN ('PENDING', 'ACTIVE');

-- AddForeignKey
ALTER TABLE "task_assignments"
ADD CONSTRAINT "task_assignments_taskId_fkey"
FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "task_assignments"
ADD CONSTRAINT "task_assignments_assignedById_fkey"
FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "task_assignments"
ADD CONSTRAINT "task_assignments_assignedToId_fkey"
FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
