import "dotenv/config";
import { seedDefaultSavedViews } from "../lib/saved-views/service";
import prisma from "../lib/prisma";

async function main() {
  await seedDefaultSavedViews();

  const existingSettings = await prisma.notificationSettings.findFirst();

  if (!existingSettings) {
    await prisma.notificationSettings.create({
      data: {
        emailEnabled: true,
        emailRecipients: "user@example.com",
        whatsappEnabled: false,
        summaryTime: "08:00",
        timezone: "UTC",
        summaryDepth: "standard",
        supplierStuckThresholdDays: 7,
      },
    });
    console.log("Created default notification settings");
  }

  const dealCount = await prisma.deal.count();

  if (dealCount === 0) {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const acme = await prisma.deal.create({
      data: {
        companyName: "Acme Corporation",
        pic: "John Smith",
        contactEmail: "john.smith@acme.com",
        location: "New York, USA",
        inquiry: "RFQ for 500 units athletic apparel",
        brand: "Nike",
        progress: "quoting",
        status: "open",
        dealTotal: 12500,
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "quoting", enteredAt: new Date() }],
        },
        lineItems: {
          create: [
            {
              brand: "Nike",
              itemName: "Performance Tee",
              qty: 300,
              unitPrice: 25,
              amount: 7500,
              totalAmount: 7500,
            },
            {
              brand: "Nike",
              itemName: "Training Shorts",
              qty: 200,
              unitPrice: 25,
              amount: 5000,
              totalAmount: 5000,
            },
          ],
        },
        supplierItems: {
          create: [
            {
              supplierName: "Global Textiles Co.",
              itemDescription: "Performance Tee — 300 pcs",
              status: "waiting_quote",
            },
          ],
        },
      },
    });
    console.log("Created sample deal:", acme.companyName);

    const beta = await prisma.deal.create({
      data: {
        companyName: "Beta Industries",
        pic: "Jane Doe",
        contactEmail: "jane@betaind.com",
        location: "Singapore",
        inquiry: "Corporate uniform program",
        brand: "Adidas",
        progress: "negotiation",
        status: "open",
        dealTotal: 45000,
        deliveryEnd: new Date(now + 10 * day),
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "negotiation", enteredAt: new Date() }],
        },
        supplierItems: {
          create: [
            {
              supplierName: "Pacific Uniforms",
              itemDescription: "Corporate polo shirts",
              status: "po_issued",
              poIssuedDate: new Date(now - 5 * day),
              expectedDeliveryDate: new Date(now + 12 * day),
            },
          ],
        },
      },
    });
    console.log("Created sample deal:", beta.companyName);

    const gamma = await prisma.deal.create({
      data: {
        companyName: "Gamma Retail",
        pic: "Alex Lee",
        contactEmail: "alex@gamma.com",
        location: "Jakarta",
        inquiry: "Seasonal footwear allocation",
        brand: "Puma",
        progress: "inquiry",
        status: "open",
        dealTotal: 0,
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "inquiry", enteredAt: new Date() }],
        },
      },
    });
    console.log("Created sample deal:", gamma.companyName);

    const delta = await prisma.deal.create({
      data: {
        companyName: "Delta Sports Club",
        pic: "Maria Chen",
        contactEmail: "maria@deltasports.com",
        location: "Los Angeles, USA",
        inquiry: "Team kit for 2026 season",
        brand: "Under Armour",
        progress: "won",
        status: "won",
        dealTotal: 78000,
        wonDate: new Date(now - 14 * day),
        deliveryStart: new Date(now - 7 * day),
        deliveryEnd: new Date(now + 3 * day),
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "won", enteredAt: new Date(now - 14 * day) }],
        },
        supplierItems: {
          create: [
            {
              supplierName: "Elite Gear Ltd",
              itemDescription: "Home kit set",
              status: "on_delivery",
              expectedDeliveryDate: new Date(now + 2 * day),
            },
            {
              supplierName: "Elite Gear Ltd",
              itemDescription: "Away kit set",
              status: "po_issued",
              expectedDeliveryDate: new Date(now + 14 * day),
            },
          ],
        },
      },
    });
    console.log("Created sample deal:", delta.companyName);

    const epsilon = await prisma.deal.create({
      data: {
        companyName: "Epsilon Hotels",
        pic: "Tom Wright",
        contactEmail: "tom@epsilon.com",
        location: "Dubai",
        inquiry: "Staff uniform refresh",
        brand: "Brooks Brothers",
        progress: "quoting",
        status: "open",
        dealTotal: 32000,
        isBacklogged: true,
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "quoting", enteredAt: new Date(now - 20 * day) }],
        },
        backlogItem: {
          create: {
            reason: "budget_pending",
            priority: "high",
            notes: "Awaiting Q3 budget approval from finance",
            followUpDate: new Date(now + 7 * day),
          },
        },
      },
    });
    console.log("Created sample deal:", epsilon.companyName);

    const zeta = await prisma.deal.create({
      data: {
        companyName: "Zeta Academy",
        pic: "Priya Patel",
        contactEmail: "priya@zeta.edu",
        location: "Mumbai",
        inquiry: "School sports equipment",
        brand: "Wilson",
        progress: "won",
        status: "won",
        dealTotal: 18500,
        wonDate: new Date(now - 30 * day),
        deliveryEnd: new Date(now - 5 * day),
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "won", enteredAt: new Date(now - 30 * day) }],
        },
      },
    });
    console.log("Created sample deal:", zeta.companyName);
  }

  const supplierMasterCount = await prisma.supplierMaster.count();
  if (supplierMasterCount === 0) {
    const suppliers = [
      {
        companyName: "Global Textiles Co.",
        pic: "Lisa Wong",
        contactTel: "+1 212 555 0101",
        contactEmail: "lisa@globaltextiles.com",
        location: "Guangzhou, China",
        inquiry: "Athletic apparel sourcing",
        brand: "Nike",
        progress: "waiting_quote" as const,
      },
      {
        companyName: "Pacific Uniforms",
        pic: "Ken Tan",
        contactTel: "+65 6123 4567",
        contactEmail: "ken@pacificuniforms.sg",
        location: "Singapore",
        inquiry: "Corporate uniform production",
        brand: "Adidas",
        progress: "po_issued" as const,
      },
      {
        companyName: "Elite Gear Ltd",
        pic: "Sarah Mills",
        contactTel: "+44 20 7946 0958",
        contactEmail: "sarah@elitegear.co.uk",
        location: "Manchester, UK",
        inquiry: "Team kit manufacturing",
        brand: "Under Armour",
        progress: "on_delivery" as const,
      },
    ];

    for (const supplier of suppliers) {
      await prisma.supplierMaster.create({ data: supplier });
      console.log("Created supplier master:", supplier.companyName);
    }
  }

  const productCount = await prisma.productMaster.count();
  if (productCount === 0) {
    const products = [
      {
        sku: "NK-TEE-001",
        name: "Performance Tee",
        brand: "Nike",
        category: "Apparel",
        unitOfMeasure: "pcs",
        listPrice: 25,
        costPrice: 12,
      },
      {
        sku: "NK-SHT-002",
        name: "Training Shorts",
        brand: "Nike",
        category: "Apparel",
        unitOfMeasure: "pcs",
        listPrice: 30,
        costPrice: 15,
      },
      {
        sku: "AD-JKT-001",
        name: "Team Jacket",
        brand: "Adidas",
        category: "Outerwear",
        unitOfMeasure: "pcs",
        listPrice: 85,
        costPrice: 42,
      },
      {
        sku: "WL-BAL-001",
        name: "Match Ball",
        brand: "Wilson",
        category: "Equipment",
        unitOfMeasure: "pcs",
        listPrice: 45,
        costPrice: 22,
      },
    ];

    for (const product of products) {
      await prisma.productMaster.create({ data: product });
      console.log("Created product:", product.name);
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
