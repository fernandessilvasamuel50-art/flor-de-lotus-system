import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@sublimepes.pt';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) throw new Error('SEED_ADMIN_PASSWORD deve ser configurada para executar seed.');

  const existingAdmin = await prisma.admin.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    await prisma.admin.create({
      data: {
        name: 'Admin Sublime Pés',
        email: adminEmail,
        password: hashedPassword,
      },
    });
  }

  const services = [
    {
      name: 'Manicure com Verniz e Gel',
      description: 'Serviço profissional de manicure com verniz e gel.',
      price: 25,
      priceText: '25 €',
      durationMinutes: 60,
      active: true,
      requiresImage: false,
    },
    {
      name: 'Pedicure com Verniz e Gel',
      description: 'Serviço profissional de pedicure com verniz e gel.',
      price: 30,
      priceText: '30 €',
      durationMinutes: 60,
      active: true,
      requiresImage: false,
    },
    {
      name: 'Podologia',
      description: 'Atendimento de podologia com valor definido por avaliação.',
      price: null,
      priceText: 'Por avaliação',
      durationMinutes: 60,
      active: true,
      requiresImage: true,
    },
  ];

  for (const service of services) {
    const existingService = await prisma.service.findFirst({
      where: { name: service.name },
    });

    if (!existingService) {
      await prisma.service.create({
        data: service,
      });
    }
  }

  const existingSettings = await prisma.businessSetting.findFirst();

  if (!existingSettings) {
    await prisma.businessSetting.create({
      data: {
        businessName: 'Sublime Pés',
        phone: '+351 922 296 253',
        notificationEmail: 'roselipereiradasilva2411@gmail.com',
        address: 'Rua Mouzinho de Albuquerque, Loja D, Monte Choro, Albufeira, Código Postal 8200-356',
        city: 'Albufeira',
        country: 'Portugal',
        workingHoursStart: '09:00',
        workingHoursEnd: '18:00',
        workingDays: '1,2,3,4,5',
        defaultDurationMinutes: 60,
      },
    });
  }

  console.log('Seed executado com sucesso.');
  console.log('Admin inicial:');
}

main()
  .catch(() => {
    console.error('Erro ao executar seed. Verifique a configuração no servidor.');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
