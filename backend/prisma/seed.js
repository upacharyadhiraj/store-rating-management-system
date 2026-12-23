require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient, Role } = require('@prisma/client');

const prisma = new PrismaClient();

const DEMO_USERS = [
  {
    name: 'System Administrator Primary Account',
    email: 'admin@storerate.dev',
    passwordPlain: 'Admin@1234',
    address: '100 Executive Plaza, Suite 400, Bengaluru, Karnataka 560001',
    role: Role.SYSTEM_ADMIN,
  },
  {
    name: 'Aarav Sharma Regular Customer Account',
    email: 'user@storerate.dev',
    passwordPlain: 'User@1234',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    role: Role.NORMAL_USER,
  },
  {
    name: 'Priya Nair Regular Customer Account',
    email: 'priya.nair@storerate.dev',
    passwordPlain: 'Priya@1234',
    address: '18 Koramangala 4th Block, Bengaluru, Karnataka 560034',
    role: Role.NORMAL_USER,
  },
  {
    name: 'Rohan Verma Regular Customer Account',
    email: 'rohan.verma@storerate.dev',
    passwordPlain: 'Rohan@1234',
    address: '77 Jayanagar 3rd Block, Bengaluru, Karnataka 560011',
    role: Role.NORMAL_USER,
  },
  {
    name: 'Vikram Patel Store Owner Primary Account',
    email: 'owner@storerate.dev',
    passwordPlain: 'Owner@1234',
    address: '215 MG Road Commercial Arcade, Bengaluru, Karnataka 560001',
    role: Role.STORE_OWNER,
  },
  {
    name: 'Meera Kulkarni Store Owner Second Account',
    email: 'meera.owner@storerate.dev',
    passwordPlain: 'Owner@5678',
    address: '89 Brigade Road Retail Hub, Bengaluru, Karnataka 560025',
    role: Role.STORE_OWNER,
  },
];

async function main() {
  console.log('Seeding Store Rating Management System database...');

  const userMap = new Map();

  for (const userData of DEMO_USERS) {
    const hashedPassword = await bcrypt.hash(userData.passwordPlain, 12);

    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        name: userData.name,
        address: userData.address,
        role: userData.role,
        password: hashedPassword,
      },
      create: {
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        address: userData.address,
        role: userData.role,
      },
    });

    userMap.set(user.email, user);
  }

  const primaryOwner = userMap.get('owner@storerate.dev');
  const secondaryOwner = userMap.get('meera.owner@storerate.dev');

  const demoStores = [
    {
      name: 'Vertex Electronics Flagship Retail Store',
      email: 'contact@vertexelectronics.dev',
      address: '120 MG Road, Near Metro Station, Bengaluru, Karnataka 560001',
      ownerId: primaryOwner.id,
    },
    {
      name: 'Urban Roasters Specialty Coffee House',
      email: 'hello@urbanroasters.dev',
      address: '54 Church Street, Shanthala Nagar, Bengaluru, Karnataka 560001',
      ownerId: primaryOwner.id,
    },
    {
      name: 'FreshLeaf Organic Grocery Supermarket',
      email: 'support@freshleafgrocery.dev',
      address: '308 12th Main Road, Indiranagar, Bengaluru, Karnataka 560038',
      ownerId: secondaryOwner.id,
    },
    {
      name: 'Skyline Books and Stationery Emporium',
      email: 'info@skylinebooks.dev',
      address: '14 Residency Road, Ashok Nagar, Bengaluru, Karnataka 560025',
      ownerId: secondaryOwner.id,
    },
    {
      name: 'Apex Home Appliances Experience Center',
      email: 'care@apexappliances.dev',
      address: '92 Outer Ring Road, Bellandur, Bengaluru, Karnataka 560103',
      ownerId: primaryOwner.id,
    },
  ];

  const storeMap = new Map();

  for (const storeData of demoStores) {
    const store = await prisma.store.upsert({
      where: { email: storeData.email },
      update: {
        name: storeData.name,
        address: storeData.address,
        ownerId: storeData.ownerId,
      },
      create: storeData,
    });
    storeMap.set(store.email, store);
  }

  const demoRatings = [
    { userEmail: 'user@storerate.dev', storeEmail: 'contact@vertexelectronics.dev', rating: 5 },
    { userEmail: 'priya.nair@storerate.dev', storeEmail: 'contact@vertexelectronics.dev', rating: 4 },
    { userEmail: 'rohan.verma@storerate.dev', storeEmail: 'contact@vertexelectronics.dev', rating: 5 },
    { userEmail: 'user@storerate.dev', storeEmail: 'hello@urbanroasters.dev', rating: 4 },
    { userEmail: 'priya.nair@storerate.dev', storeEmail: 'hello@urbanroasters.dev', rating: 5 },
    { userEmail: 'rohan.verma@storerate.dev', storeEmail: 'support@freshleafgrocery.dev', rating: 4 },
    { userEmail: 'priya.nair@storerate.dev', storeEmail: 'support@freshleafgrocery.dev', rating: 3 },
    { userEmail: 'user@storerate.dev', storeEmail: 'info@skylinebooks.dev', rating: 5 },
    { userEmail: 'rohan.verma@storerate.dev', storeEmail: 'care@apexappliances.dev', rating: 4 },
  ];

  for (const item of demoRatings) {
    const user = userMap.get(item.userEmail);
    const store = storeMap.get(item.storeEmail);

    await prisma.rating.upsert({
      where: {
        userId_storeId: {
          userId: user.id,
          storeId: store.id,
        },
      },
      update: { rating: item.rating },
      create: {
        userId: user.id,
        storeId: store.id,
        rating: item.rating,
      },
    });
  }

  console.log('\nDatabase seed completed successfully!\n');
  console.log('=== DEVELOPMENT DEMO ACCOUNTS ===');
  console.log('SYSTEM_ADMIN : admin@storerate.dev        | Password: Admin@1234');
  console.log('NORMAL_USER  : user@storerate.dev         | Password: User@1234');
  console.log('STORE_OWNER  : owner@storerate.dev        | Password: Owner@1234');
  console.log('STORE_OWNER  : meera.owner@storerate.dev  | Password: Owner@5678');
  console.log('NORMAL_USER  : priya.nair@storerate.dev   | Password: Priya@1234');
  console.log('NORMAL_USER  : rohan.verma@storerate.dev  | Password: Rohan@1234');
  console.log('=================================\n');
}

main()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
