import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const farmer = await prisma.user.upsert({
    where: { phone: "17111111" },
    update: {},
    create: {
      phone: "17111111",
      passwordHash,
      name: "Pema Dorji",
      locationName: "Paro",
      language: "dz",
      roles: ["EMPLOYER"],
      employerProfile: { create: { employerType: "FARM", businessName: "Dorji Family Farm" } },
    },
  });

  const worker = await prisma.user.upsert({
    where: { phone: "17222222" },
    update: {},
    create: {
      phone: "17222222",
      passwordHash,
      name: "Tashi Wangmo",
      locationName: "Paro",
      language: "dz",
      roles: ["WORKER"],
      workerProfile: { create: { experienceLevel: "NO_EXPERIENCE_NEEDED" } },
    },
  });

  const job = await prisma.job.upsert({
    where: { id: "seed-apple-harvest-job" },
    update: {},
    create: {
      id: "seed-apple-harvest-job",
      employerId: farmer.id,
      title: "Apple harvest — 5 workers needed",
      category: "Farm Labor",
      experienceLevel: "NO_EXPERIENCE_NEEDED",
      workersNeeded: 5,
      startDate: daysAgo(-2),
      endDate: daysAgo(-5),
      payAmount: 400,
      payCurrency: "BTN",
      payType: "DAY",
      locationName: "Paro",
      description: "Picking and sorting apples. Bring your own gloves.",
    },
  });

  // Admin: platform operator account for the admin dashboard.
  const admin = await prisma.user.upsert({
    where: { phone: "17000000" },
    update: {},
    create: {
      phone: "17000000",
      passwordHash,
      name: "NgaKhom Admin",
      locationName: "Thimphu",
      language: "en",
      roles: ["ADMIN"],
    },
  });

  // Local agent awaiting verification, for the Agents tab.
  const agent = await prisma.user.upsert({
    where: { phone: "17333333" },
    update: {},
    create: {
      phone: "17333333",
      passwordHash,
      name: "Sonam Choden",
      locationName: "Punakha",
      language: "dz",
      roles: ["AGENT"],
      agentVerified: false,
    },
  });

  // A second employer + job in a different category, so the category breakdown chart has more than one bar.
  const eventHost = await prisma.user.upsert({
    where: { phone: "17444444" },
    update: {},
    create: {
      phone: "17444444",
      passwordHash,
      name: "Karma Yangzom",
      locationName: "Thimphu",
      language: "en",
      roles: ["EMPLOYER"],
      employerProfile: { create: { employerType: "EVENT_HOST", businessName: "Yangzom Weddings" } },
    },
  });

  await prisma.job.upsert({
    where: { id: "seed-wedding-job" },
    update: {},
    create: {
      id: "seed-wedding-job",
      employerId: eventHost.id,
      title: "Wedding event help — 8 needed",
      category: "Event Help",
      experienceLevel: "NO_EXPERIENCE_NEEDED",
      workersNeeded: 8,
      startDate: daysAgo(-10),
      endDate: daysAgo(-10),
      payAmount: 800,
      payCurrency: "BTN",
      payType: "EVENT",
      locationName: "Thimphu",
      status: "FILLED",
    },
  });

  // Backfilled signups spread over the last 30 days so the growth chart isn't a flat line.
  for (let i = 0; i < 18; i++) {
    const isWorker = i % 3 !== 0;
    await prisma.user.upsert({
      where: { phone: `179000${String(i).padStart(2, "0")}` },
      update: {},
      create: {
        phone: `179000${String(i).padStart(2, "0")}`,
        passwordHash,
        name: `Demo ${isWorker ? "Worker" : "Employer"} ${i}`,
        locationName: ["Paro", "Thimphu", "Punakha", "Wangdue"][i % 4],
        language: i % 2 === 0 ? "dz" : "en",
        roles: [isWorker ? "WORKER" : "EMPLOYER"],
        createdAt: daysAgo(Math.floor((i / 18) * 29)),
        ...(isWorker
          ? { workerProfile: { create: {} } }
          : { employerProfile: { create: { employerType: "SHOP" } } }),
      },
    });
  }

  // A confirmed payment (trust history) and a disputed one, for the payment-volume chart and Disputes tab.
  await prisma.payment.upsert({
    where: { id: "seed-payment-confirmed" },
    update: {},
    create: {
      id: "seed-payment-confirmed",
      jobId: job.id,
      workerId: worker.id,
      amount: 1600,
      currency: "BTN",
      method: "CASH",
      status: "CONFIRMED",
      markedPaidAt: daysAgo(3),
      confirmedAt: daysAgo(3),
    },
  });

  await prisma.payment.upsert({
    where: { id: "seed-payment-disputed" },
    update: {},
    create: {
      id: "seed-payment-disputed",
      jobId: job.id,
      workerId: worker.id,
      amount: 400,
      currency: "BTN",
      method: "CASH",
      status: "DISPUTED",
      disputeReason: "Employer marked this as paid but I never received the cash.",
    },
  });

  console.log("Seeded:", {
    farmer: farmer.phone,
    worker: worker.phone,
    admin: admin.phone,
    agent: agent.phone,
    password: "password123",
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
