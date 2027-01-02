import "dotenv/config";
import { hashPassword } from "../lib/password";
import { prisma } from "../lib/prisma";

const OWNER_ACCOUNT = {
  email: "owner@niskala.test",
  username: "owner",
  name: "Owner Niskala",
  password: "owner-password-123",
} as const;

const MEMBER_ACCOUNT = {
  email: "member@niskala.test",
  username: "member",
  name: "Member Niskala",
  password: "member-password-123",
} as const;

async function main() {
  const [ownerPasswordHash, memberPasswordHash] = await Promise.all([
    hashPassword(OWNER_ACCOUNT.password),
    hashPassword(MEMBER_ACCOUNT.password),
  ]);

  const owner = await prisma.user.upsert({
    where: { email: OWNER_ACCOUNT.email },
    update: {
      name: OWNER_ACCOUNT.name,
      username: OWNER_ACCOUNT.username,
      passwordHash: ownerPasswordHash,
      status: "ACTIVE",
    },
    create: {
      name: OWNER_ACCOUNT.name,
      username: OWNER_ACCOUNT.username,
      email: OWNER_ACCOUNT.email,
      passwordHash: ownerPasswordHash,
      status: "ACTIVE",
    },
  });

  const member = await prisma.user.upsert({
    where: { email: MEMBER_ACCOUNT.email },
    update: {
      name: MEMBER_ACCOUNT.name,
      username: MEMBER_ACCOUNT.username,
      passwordHash: memberPasswordHash,
      status: "ACTIVE",
    },
    create: {
      name: MEMBER_ACCOUNT.name,
      username: MEMBER_ACCOUNT.username,
      email: MEMBER_ACCOUNT.email,
      passwordHash: memberPasswordHash,
      status: "ACTIVE",
    },
  });

  const team = await prisma.team.upsert({
    where: { slug: "tim-uji-lokal" },
    update: {
      name: "Tim Uji Lokal",
      description: "Tim untuk pengujian lokal Niskala",
    },
    create: {
      name: "Tim Uji Lokal",
      slug: "tim-uji-lokal",
      description: "Tim untuk pengujian lokal Niskala",
      createdById: owner.id,
    },
  });

  await prisma.teamMember.upsert({
    where: {
      teamId_userId: { teamId: team.id, userId: owner.id },
    },
    update: { role: "OWNER" },
    create: { teamId: team.id, userId: owner.id, role: "OWNER" },
  });

  await prisma.teamMember.upsert({
    where: {
      teamId_userId: { teamId: team.id, userId: member.id },
    },
    update: { role: "MEMBER" },
    create: { teamId: team.id, userId: member.id, role: "MEMBER" },
  });

  const project = await prisma.project.upsert({
    where: {
      createdById_slug: {
        createdById: owner.id,
        slug: "proyek-contoh",
      },
    },
    update: {
      name: "Proyek Contoh",
      description: "Proyek untuk pengujian lokal Niskala",
      deletedAt: null,
    },
    create: {
      name: "Proyek Contoh",
      slug: "proyek-contoh",
      description: "Proyek untuk pengujian lokal Niskala",
      createdById: owner.id,
    },
  });

  await prisma.projectMember.upsert({
    where: {
      projectId_userId: { projectId: project.id, userId: owner.id },
    },
    update: { role: "OWNER" },
    create: { projectId: project.id, userId: owner.id, role: "OWNER" },
  });

  await prisma.projectMember.upsert({
    where: {
      projectId_userId: { projectId: project.id, userId: member.id },
    },
    update: { role: "MEMBER" },
    create: { projectId: project.id, userId: member.id, role: "MEMBER" },
  });

  await prisma.projectTeam.upsert({
    where: {
      projectId_teamId: { projectId: project.id, teamId: team.id },
    },
    update: {},
    create: { projectId: project.id, teamId: team.id },
  });

  const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.task.upsert({
    where: { id: "seed-task-1" },
    update: {
      title: "Siapkan struktur proyek",
      description: "Contoh task berstatus TODO untuk pengujian lokal.",
      status: "TODO",
      priority: "HIGH",
      position: 0,
      projectId: project.id,
      assigneeId: member.id,
      dueDate,
      completedAt: null,
    },
    create: {
      id: "seed-task-1",
      title: "Siapkan struktur proyek",
      description: "Contoh task berstatus TODO untuk pengujian lokal.",
      status: "TODO",
      priority: "HIGH",
      position: 0,
      projectId: project.id,
      createdById: owner.id,
      assigneeId: member.id,
      dueDate,
    },
  });

  await prisma.task.upsert({
    where: { id: "seed-task-2" },
    update: {
      title: "Implementasi halaman dashboard",
      description: "Contoh task berstatus IN_PROGRESS untuk pengujian lokal.",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      position: 1,
      projectId: project.id,
      assigneeId: owner.id,
      dueDate: null,
      completedAt: null,
    },
    create: {
      id: "seed-task-2",
      title: "Implementasi halaman dashboard",
      description: "Contoh task berstatus IN_PROGRESS untuk pengujian lokal.",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      position: 1,
      projectId: project.id,
      createdById: owner.id,
      assigneeId: owner.id,
    },
  });

  console.log("[seed] Seed lokal selesai:");
  console.log(`- OWNER : ${OWNER_ACCOUNT.email} / ${OWNER_ACCOUNT.password}`);
  console.log(`- MEMBER: ${MEMBER_ACCOUNT.email} / ${MEMBER_ACCOUNT.password}`);
  console.log(`- Tim   : ${team.name} (${team.id})`);
  console.log(`- Proyek: ${project.name} (${project.id})`);
  console.log("- Task  : seed-task-1, seed-task-2");
}

main()
  .catch((error) => {
    console.error("[seed] Gagal menjalankan seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
