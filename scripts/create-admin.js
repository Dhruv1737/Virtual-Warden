import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password.js";

const prisma = new PrismaClient();

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const name = (process.env.ADMIN_NAME || "Admin").trim();

async function main() {
  if (!email.includes("@")) throw new Error("Set ADMIN_EMAIL to a valid email.");
  if (password.length < 8 || password.length > 72) {
    throw new Error("ADMIN_PASSWORD must be 8 to 72 characters.");
  }

  const passwordHash = await hashPassword(password);

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      passwordHash,
      role: "ADMIN",
      emailVerifiedAt: new Date(),
    },
    update: { name, passwordHash, role: "ADMIN", emailVerifiedAt: new Date(), active: true },
  });

  console.log(`Admin account ready for ${email}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());