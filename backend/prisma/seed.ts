import 'dotenv/config';
import { PrismaClient, CouponType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const runtimeProcess = (globalThis as typeof globalThis & {
  process: {
    env: Record<string, string | undefined>;
    exit(code?: number): never;
  };
}).process;

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding TravelAndGift database...');

  // 1. Roles
  const roleNames = [
    { name: 'customer', description: 'Standard storefront customer' },
    { name: 'admin', description: 'Catalog, order, and customer manager' },
    { name: 'super_admin', description: 'Full platform administrator including role management' },
  ];

  for (const role of roleNames) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  // 2. Initial Super Admin (credentials MUST come from env — never hardcoded)
  const adminEmail = runtimeProcess.env.SEED_ADMIN_EMAIL;
  const adminPassword = runtimeProcess.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword && !adminPassword.includes('CHANGE_ME')) {
    const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'super_admin' } });
    const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    const adminUser = await prisma.user.upsert({
      where: { email: adminEmail.toLowerCase() },
      update: {},
      create: {
        email: adminEmail.toLowerCase(),
        passwordHash,
        fullName: 'TravelAndGift Admin',
        isActive: true,
      },
    });

    await prisma.userRole.createMany({
      data: [
        { userId: adminUser.id, roleId: superAdminRole.id },
        { userId: adminUser.id, roleId: adminRole.id },
      ],
      skipDuplicates: true,
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.warn('Skipping admin seed: set SEED_ADMIN_EMAIL and a non-placeholder SEED_ADMIN_PASSWORD in .env');
  }

  // 2b. Demo Customer (for storefront testing)
  const customerEmail = runtimeProcess.env.SEED_CUSTOMER_EMAIL;
  const customerPassword = runtimeProcess.env.SEED_CUSTOMER_PASSWORD;
  if (customerEmail && customerPassword && !customerPassword.includes('CHANGE_ME')) {
    const customerRole = await prisma.role.findUniqueOrThrow({ where: { name: 'customer' } });
    const customerPasswordHash = await bcrypt.hash(customerPassword, 12);
    const customer = await prisma.user.upsert({
      where: { email: customerEmail.toLowerCase() },
      update: {},
      create: {
        email: customerEmail.toLowerCase(),
        passwordHash: customerPasswordHash,
        fullName: 'TravelAndGift Demo Customer',
        phone: '+91 98765 43210',
        whatsappOptIn: true,
        isActive: true,
      },
    });

    await prisma.userRole.createMany({
      data: [{ userId: customer.id, roleId: customerRole.id }],
      skipDuplicates: true,
    });
    console.log(`Seeded demo customer account: ${customerEmail}`);
  }

  // 3. Categories & Subcategories
  const travelGear = await prisma.category.upsert({
    where: { slug: 'travel-gear' },
    update: {},
    create: {
      name: 'Travel Gear',
      slug: 'travel-gear',
      description: 'Durable luggage, organizers, and comfort essentials for smooth journeys.',
      sortOrder: 1,
    },
  });

  const giftBoxes = await prisma.category.upsert({
    where: { slug: 'curated-gifts' },
    update: {},
    create: {
      name: 'Curated Gifts',
      slug: 'curated-gifts',
      description: 'Thoughtfully assembled gift hampers for travelers, celebrations, and corporate gifting.',
      sortOrder: 2,
    },
  });

  const passportWallets = await prisma.category.upsert({
    where: { slug: 'passport-wallets' },
    update: {
      name: 'Passport & Tech Organizers',
      description: 'RFID-blocking passport holders and cable pouches.',
      parentId: travelGear.id,
      isActive: true,
    },
    create: {
      name: 'Passport & Tech Organizers',
      slug: 'passport-wallets',
      description: 'RFID-blocking passport holders and cable pouches.',
      parentId: travelGear.id,
      sortOrder: 3,
    },
  });

  const luggage = await prisma.category.upsert({
    where: { slug: 'luggage' },
    update: {
      name: 'Luggage',
      description: 'Cabin bags, backpacks, and travel cases.',
      parentId: travelGear.id,
      isActive: true,
    },
    create: {
      name: 'Luggage',
      slug: 'luggage',
      description: 'Cabin bags, backpacks, and travel cases.',
      parentId: travelGear.id,
      sortOrder: 4,
    },
  });

  const travelComfort = await prisma.category.upsert({
    where: { slug: 'travel-comfort' },
    update: {
      name: 'Travel Comfort',
      description: 'Comfort essentials for flights, trains, and road trips.',
      parentId: travelGear.id,
      isActive: true,
    },
    create: {
      name: 'Travel Comfort',
      slug: 'travel-comfort',
      description: 'Comfort essentials for flights, trains, and road trips.',
      parentId: travelGear.id,
      sortOrder: 5,
    },
  });

  const corporateGifts = await prisma.category.upsert({
    where: { slug: 'corporate-gifts' },
    update: {
      name: 'Corporate Gifts',
      description: 'Branded and premium gift options for teams and clients.',
      parentId: giftBoxes.id,
      isActive: true,
    },
    create: {
      name: 'Corporate Gifts',
      slug: 'corporate-gifts',
      description: 'Branded and premium gift options for teams and clients.',
      parentId: giftBoxes.id,
      sortOrder: 6,
    },
  });

  // 4. Sample Products
  const sampleProducts = [
    {
      categoryId: luggage.id,
      name: 'Nomad 35L Cabin Carry-On Backpack',
      slug: 'nomad-35l-cabin-carry-on-backpack',
      sku: 'TAG-TRV-001',
      shortDesc: 'Water-resistant clamshell travel backpack with padded 16" laptop sleeve.',
      description: 'Engineered for overhead cabin bins, the Nomad 35L opens flat like a suitcase, includes compression straps, hidden passport pocket, and breathable shoulder harness.',
      price: '4499.00',
      compareAtPrice: '5499.00',
      stockQuantity: 28,
      isFeatured: true,
      imageUrl: 'https://raw.githubusercontent.com/your-github-org-or-user/travelandgift-media/main/products/nomad-backpack.jpg',
    },
    {
      categoryId: passportWallets.id,
      name: 'Heritage Leather RFID Passport Wallet',
      slug: 'heritage-leather-rfid-passport-wallet',
      sku: 'TAG-ORG-002',
      shortDesc: 'Full-grain vegetable-tanned leather passport sleeve with SIM pin and pen slot.',
      description: 'Keep boarding passes, two passports, four cards, and foreign currency neatly arranged with built-in RFID shielding.',
      price: '1699.00',
      compareAtPrice: '2199.00',
      stockQuantity: 45,
      isFeatured: true,
      imageUrl: 'https://raw.githubusercontent.com/your-github-org-or-user/travelandgift-media/main/products/rfid-passport-wallet.jpg',
    },
    {
      categoryId: giftBoxes.id,
      name: 'Wanderlust Explorer Gift Box',
      slug: 'wanderlust-explorer-gift-box',
      sku: 'TAG-GFT-003',
      shortDesc: 'Curated gift hamper with insulated tumbler, leather luggage tag, and travel journal.',
      description: 'Presented in a reusable magnetic keepsake box with a personalized greeting card option. Ideal for birthdays, farewells, and festive gifting.',
      price: '2899.00',
      compareAtPrice: '3499.00',
      stockQuantity: 15,
      isFeatured: true,
      imageUrl: 'https://raw.githubusercontent.com/your-github-org-or-user/travelandgift-media/main/products/wanderlust-gift-box.jpg',
    },
    {
      categoryId: travelComfort.id,
      name: 'CloudRest Memory Foam Neck Pillow',
      slug: 'cloudrest-memory-foam-neck-pillow',
      sku: 'TAG-TRV-004',
      shortDesc: 'Ergonomic 360-degree chin support travel pillow with washable bamboo cover.',
      description: 'Compresses to half its size inside the included snap-on carry pouch. Ideal for long-haul flights and road trips.',
      price: '1299.00',
      compareAtPrice: '1599.00',
      stockQuantity: 4, // Low stock sample for admin alert
      isFeatured: false,
      imageUrl: 'https://raw.githubusercontent.com/your-github-org-or-user/travelandgift-media/main/products/neck-pillow.jpg',
    },
    {
      categoryId: luggage.id,
      name: 'AeroShell 55L Hard-Shell Suitcase',
      slug: 'aeroshell-55l-hard-shell-suitcase',
      sku: 'TAG-TRV-005',
      shortDesc: 'Lightweight four-wheel suitcase with TSA lock and impact-resistant shell.',
      description: 'A 55-liter check-in suitcase with 360-degree spinner wheels, recessed handle, expandable compartment, and an integrated TSA-approved combination lock.',
      price: '6999.00',
      compareAtPrice: '8499.00',
      stockQuantity: 12,
      lowStockThresh: 3,
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=900&q=80',
    },
    {
      categoryId: passportWallets.id,
      name: 'Orbit 3-in-1 Travel Cable Pouch',
      slug: 'orbit-3-in-1-travel-cable-pouch',
      sku: 'TAG-ORG-006',
      shortDesc: 'Compact organizer for cables, adapters, power banks, and earbuds.',
      description: 'Three padded compartments, elastic cable loops, and a water-resistant outer shell keep tech accessories visible and tangle-free.',
      price: '899.00',
      compareAtPrice: '1199.00',
      stockQuantity: 52,
      lowStockThresh: 8,
      isFeatured: false,
      imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    },
    {
      categoryId: travelComfort.id,
      name: 'SkyWeave Silk Sleep Mask',
      slug: 'skyweave-silk-sleep-mask',
      sku: 'TAG-CMF-007',
      shortDesc: 'Contoured mulberry silk eye mask with soft adjustable strap.',
      description: 'A breathable, light-blocking sleep mask in a reusable travel pouch, designed to avoid pressure on the eyes.',
      price: '799.00',
      compareAtPrice: '999.00',
      stockQuantity: 38,
      lowStockThresh: 6,
      isFeatured: false,
      imageUrl: 'https://images.unsplash.com/photo-1526481280695-3c687fd643ed?auto=format&fit=crop&w=900&q=80',
    },
    {
      categoryId: giftBoxes.id,
      name: 'Weekend Escape Gift Hamper',
      slug: 'weekend-escape-gift-hamper',
      sku: 'TAG-GFT-008',
      shortDesc: 'A travel journal, passport cover, and enamel mug gift set.',
      description: 'A carefully packed gift hamper for anniversary trips, honeymoon plans, and weekend getaways, complete with a personalized message card.',
      price: '2199.00',
      compareAtPrice: '2799.00',
      stockQuantity: 20,
      lowStockThresh: 4,
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=80',
    },
    {
      categoryId: corporateGifts.id,
      name: 'Executive Travel Desk Gift Set',
      slug: 'executive-travel-desk-gift-set',
      sku: 'TAG-CORP-009',
      shortDesc: 'Premium notebook, metal pen, card holder, and wireless charger.',
      description: 'A sophisticated corporate gift set suited for client appreciation, employee milestones, and conference welcome kits.',
      price: '3499.00',
      compareAtPrice: '3999.00',
      stockQuantity: 18,
      lowStockThresh: 5,
      isFeatured: true,
      imageUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=80',
    },
    {
      categoryId: corporateGifts.id,
      name: 'Team Explorer Welcome Kit',
      slug: 'team-explorer-welcome-kit',
      sku: 'TAG-CORP-010',
      shortDesc: 'Branded tote, insulated bottle, organizer, and travel journal.',
      description: 'A practical team welcome kit for offsites and retreats, customizable with organization branding.',
      price: '2499.00',
      compareAtPrice: '2999.00',
      stockQuantity: 0,
      lowStockThresh: 5,
      isFeatured: false,
      imageUrl: 'https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=900&q=80',
    },
  ];

  for (const item of sampleProducts) {
    const { imageUrl, ...productData } = item;
    const product = await prisma.product.upsert({
      where: { sku: productData.sku },
      update: productData,
      create: productData,
    });

    const primaryImage = await prisma.productImage.findFirst({
      where: { productId: product.id, isPrimary: true },
    });
    if (primaryImage) {
      await prisma.productImage.update({
        where: { id: primaryImage.id },
        data: { url: imageUrl, altText: product.name, sortOrder: 0 },
      });
    } else {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: imageUrl,
          altText: product.name,
          sortOrder: 0,
          isPrimary: true,
        },
      });
    }
  }

  // 5. Sample Coupon
  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      type: CouponType.percentage,
      value: '10.00',
      minOrderAmount: '999.00',
      maxDiscount: '500.00',
      usageLimit: 500,
      isActive: true,
    },
  });

  console.log('Seed complete.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    runtimeProcess.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
