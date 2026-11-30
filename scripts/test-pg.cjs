const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.$connect()
  .then(() => {
    console.log('PostgreSQL is UP');
    return prisma.$disconnect();
  })
  .catch((e) => {
    console.log('PostgreSQL is DOWN:', e.message);
  });
