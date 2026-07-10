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
        progress: "quote",
        dealTotal: 12500,
        currency: "USD",
        inquiryDate: new Date(now - 5 * day),
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "quote", enteredAt: new Date() }],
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
              category: "Apparel",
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
        progress: "po_received",
        dealTotal: 45000,
        currency: "USD",
        inquiryDate: new Date(now - 20 * day),
        poDate: new Date(now - 5 * day),
        expectedDeliveryDate: new Date(now + 12 * day),
        customerDeliveryStatus: "preparing_item",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "po_received", enteredAt: new Date(now - 5 * day) }],
        },
        supplierItems: {
          create: [
            {
              supplierName: "Pacific Uniforms",
              category: "Apparel",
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
        dealTotal: 0,
        currency: "USD",
        inquiryDate: new Date(now - 2 * day),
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
        progress: "po_received",
        dealTotal: 78000,
        wonDate: new Date(now - 14 * day),
        poDate: new Date(now - 14 * day),
        expectedDeliveryDate: new Date(now + 3 * day),
        customerDeliveryStatus: "to_be_delivered",
        currency: "USD",
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "po_received", enteredAt: new Date(now - 14 * day) }],
        },
        supplierItems: {
          create: [
            {
              supplierName: "Elite Gear Ltd",
              category: "Apparel",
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
        progress: "no_response",
        lostReason: "no_budget",
        dealTotal: 32000,
        currency: "USD",
        inquiryDate: new Date(now - 30 * day),
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: "no_response", enteredAt: new Date(now - 20 * day) }],
        },
      },
    });
    console.log("Created sample deal:", epsilon.companyName);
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
      },
      {
        companyName: "Pacific Uniforms",
        pic: "Ken Tan",
        contactTel: "+65 6123 4567",
        contactEmail: "ken@pacificuniforms.sg",
        location: "Singapore",
        inquiry: "Corporate uniform production",
        brand: "Adidas",
      },
      {
        companyName: "Elite Gear Ltd",
        pic: "Sarah Mills",
        contactTel: "+44 20 7946 0958",
        contactEmail: "sarah@elitegear.co.uk",
        location: "Manchester, UK",
        inquiry: "Team kit manufacturing",
        brand: "Under Armour",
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
        unitCostSampleCount: 3,
      },
      {
        sku: "NK-SHT-002",
        name: "Training Shorts",
        brand: "Nike",
        category: "Apparel",
        unitOfMeasure: "pcs",
        listPrice: 30,
        costPrice: 15,
        unitCostSampleCount: 2,
      },
      {
        sku: "AD-JKT-001",
        name: "Team Jacket",
        brand: "Adidas",
        category: "Outerwear",
        unitOfMeasure: "pcs",
        listPrice: 85,
        costPrice: 42,
        unitCostSampleCount: 1,
      },
      {
        sku: "WL-BAL-001",
        name: "Match Ball",
        brand: "Wilson",
        category: "Equipment",
        unitOfMeasure: "pcs",
        listPrice: 45,
        costPrice: 22,
        unitCostSampleCount: 1,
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
