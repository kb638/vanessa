import { prisma } from '../db/prisma.js';

async function main() {
  await prisma.lead.upsert({
    where: { phone: '+15550000001' },
    update: {},
    create: { phone: '+15550000001', ownerName: 'Ava Homeowner' },
  });
  await prisma.lead.upsert({
    where: { phone: '+15550000002' },
    update: {},
    create: { phone: '+15550000002', ownerName: 'Ben Owner' },
  });
  console.log('Seeded leads.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => prisma.$disconnect());
