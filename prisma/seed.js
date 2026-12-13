import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const HOSTELS = ["Hostel A", "Hostel B", "Hostel C", "Hostel D"];

const CATEGORIES = [
  { name: "Water and plumbing", defaultSeverity: "HIGH" },
  { name: "Electricity", defaultSeverity: "HIGH" },
  { name: "Internet and Wi-Fi", defaultSeverity: "NORMAL" },
  { name: "Cleanliness and housekeeping", defaultSeverity: "NORMAL" },
  { name: "Furniture and room repair", defaultSeverity: "NORMAL" },
  { name: "Mess", defaultSeverity: "NORMAL" },
  { name: "Safety and security", defaultSeverity: "CRITICAL", isConfidential: true },
  { name: "Harassment and ragging", defaultSeverity: "CRITICAL", isConfidential: true },
  { name: "Other", defaultSeverity: "LOW" },
];

const HOUR = 60;
const DAY = 24 * HOUR;

const DEFAULT_POLICIES = [
  { severity: "CRITICAL", ackMinutes: 15, resolveMinutes: 4 * HOUR, clockMode: "CALENDAR", l2WindowMinutes: 2 * HOUR },
  { severity: "HIGH", ackMinutes: 2 * HOUR, resolveMinutes: 24 * HOUR, clockMode: "CALENDAR", l2WindowMinutes: 24 * HOUR },
  { severity: "NORMAL", ackMinutes: 8 * HOUR, resolveMinutes: 3 * DAY, clockMode: "WORKING_HOURS", l2WindowMinutes: 48 * HOUR },
  { severity: "LOW", ackMinutes: 24 * HOUR, resolveMinutes: 7 * DAY, clockMode: "WORKING_HOURS", l2WindowMinutes: 72 * HOUR },
];

async function seedHostels() {
  for (const name of HOSTELS) {
    await prisma.hostel.upsert({ where: { name }, update: {}, create: { name } });
  }
}

async function seedCategories() {
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }
}

async function seedPolicies() {
  for (const policy of DEFAULT_POLICIES) {
    const existing = await prisma.slaPolicy.findFirst({
      where: { severity: policy.severity, categoryId: null },
    });
    if (!existing) {
      await prisma.slaPolicy.create({ data: { ...policy, warnPercent: 75 } });
    }
  }
}

async function seedCalendar() {
  await prisma.workingCalendar.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, workingDays: [1, 2, 3, 4, 5, 6], startMinute: 9 * 60, endMinute: 18 * 60 },
  });
}

async function main() {
  await seedHostels();
  await seedCategories();
  await seedPolicies();
  await seedCalendar();

  const [hostels, categories, policies, calendars] = await Promise.all([
    prisma.hostel.count(),
    prisma.category.count(),
    prisma.slaPolicy.count(),
    prisma.workingCalendar.count(),
  ]);
  console.log({ hostels, categories, policies, calendars });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());