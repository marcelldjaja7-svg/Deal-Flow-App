import "dotenv/config";
import { seedDefaultSavedViews } from "../lib/saved-views/service";
import prisma from "../lib/prisma";

async function seedProducts() {
  const products = [
    {
      sku: "NK-AMX-001",
      name: "Nike Air Max",
      brand: "Nike",
      category: "Footwear",
      unitOfMeasure: "pairs",
      listPrice: 10000,
      costPrice: 6200,
      unitCostSampleCount: 4,
    },
    {
      sku: "PM-SPD-001",
      name: "Puma Speedcat",
      brand: "Puma",
      category: "Footwear",
      unitOfMeasure: "pairs",
      listPrice: 20000,
      costPrice: 11500,
      unitCostSampleCount: 3,
    },
    {
      sku: "NK-TEE-001",
      name: "Performance Tee",
      brand: "Nike",
      category: "Apparel",
      unitOfMeasure: "pcs",
      listPrice: 25,
      costPrice: 12,
      unitCostSampleCount: 5,
    },
    {
      sku: "NK-SHT-002",
      name: "Training Shorts",
      brand: "Nike",
      category: "Apparel",
      unitOfMeasure: "pcs",
      listPrice: 30,
      costPrice: 15,
      unitCostSampleCount: 4,
    },
    {
      sku: "AD-JKT-001",
      name: "Team Jacket",
      brand: "Adidas",
      category: "Apparel",
      unitOfMeasure: "pcs",
      listPrice: 85,
      costPrice: 42,
      unitCostSampleCount: 2,
    },
    {
      sku: "UA-KIT-001",
      name: "Team Kit Bundle",
      brand: "Under Armour",
      category: "Apparel",
      unitOfMeasure: "sets",
      listPrice: 120,
      costPrice: 68,
      unitCostSampleCount: 2,
    },
  ];

  const map = new Map<string, string>();
  for (const product of products) {
    const row = await prisma.productMaster.upsert({
      where: { sku: product.sku },
      create: product,
      update: product,
    });
    map.set(product.sku, row.id);
  }
  return map;
}

async function seedSuppliers() {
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
    {
      companyName: "Stride Footwear Mfg",
      pic: "Rina Patel",
      contactTel: "+62 21 555 8800",
      contactEmail: "rina@stridefootwear.id",
      location: "Jakarta, Indonesia",
      inquiry: "Footwear OEM",
      brand: "Puma",
    },
  ];

  const map = new Map<string, string>();
  for (const supplier of suppliers) {
    const existing = await prisma.supplierMaster.findFirst({
      where: { companyName: supplier.companyName },
    });
    const row = existing
      ? await prisma.supplierMaster.update({
          where: { id: existing.id },
          data: supplier,
        })
      : await prisma.supplierMaster.create({ data: supplier });
    map.set(supplier.companyName, row.id);
  }
  return map;
}

async function seedBestPracticeDeals(
  products: Map<string, string>,
  suppliers: Map<string, string>,
) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const nikeAir = products.get("NK-AMX-001")!;
  const pumaSpeed = products.get("PM-SPD-001")!;
  const nikeTee = products.get("NK-TEE-001")!;
  const nikeShorts = products.get("NK-SHT-002")!;
  const uaKit = products.get("UA-KIT-001")!;

  const deals = [
    {
      companyName: "Gamma Retail",
      pic: "Alex Lee",
      contactTel: "+62 812 555 0100",
      contactEmail: "alex@gamma.com",
      location: "Jakarta",
      inquiry: "Seasonal footwear allocation — Nike Air Max bulk order",
      brand: "Nike",
      progress: "po_received" as const,
      poNumber: "GR-PO-2026-0142",
      dealTotal: 2_050_000,
      currency: "USD",
      inquiryDate: new Date(now - 45 * day),
      poDate: new Date(now - 20 * day),
      expectedDeliveryDate: new Date(now + 4 * day),
      customerDeliveryStatus: "preparing_item" as const,
      wonDate: new Date(now - 20 * day),
      lineItems: [
        {
          productId: nikeAir,
          brand: "Nike",
          itemName: "Nike Air Max",
          qty: 205,
          unitPrice: 10000,
          amount: 2_050_000,
          totalAmount: 2_050_000,
        },
      ],
      supplierItems: [
        {
          supplierMasterId: suppliers.get("Stride Footwear Mfg"),
          supplierName: "Stride Footwear Mfg",
          category: "Footwear",
          poNumber: "STR-PO-8821",
        },
      ],
    },
    {
      companyName: "Acme Corporation",
      pic: "John Smith",
      contactTel: "+1 212 555 0199",
      contactEmail: "john.smith@acme.com",
      location: "New York, USA",
      inquiry: "RFQ for 500 units athletic apparel",
      brand: "Nike",
      progress: "quote" as const,
      dealTotal: 5_000_000,
      currency: "USD",
      inquiryDate: new Date(now - 12 * day),
      lineItems: [
        {
          productId: nikeAir,
          brand: "Nike",
          itemName: "Nike Air Max",
          qty: 500,
          unitPrice: 10000,
          amount: 5_000_000,
          totalAmount: 5_000_000,
        },
      ],
      supplierItems: [
        {
          supplierMasterId: suppliers.get("Global Textiles Co."),
          supplierName: "Global Textiles Co.",
          category: "Footwear",
        },
      ],
    },
    {
      companyName: "Nova Athletics",
      pic: "Sam Rivera",
      contactEmail: "sam@novaathletics.com",
      location: "Austin, TX",
      inquiry: "Small team trial order",
      brand: "Nike",
      progress: "quote" as const,
      dealTotal: 20_000,
      currency: "USD",
      inquiryDate: new Date(now - 3 * day),
      lineItems: [
        {
          productId: nikeTee,
          brand: "Nike",
          itemName: "Performance Tee",
          qty: 400,
          unitPrice: 25,
          amount: 10_000,
          totalAmount: 10_000,
        },
        {
          productId: nikeShorts,
          brand: "Nike",
          itemName: "Training Shorts",
          qty: 333,
          unitPrice: 30,
          amount: 10_000,
          totalAmount: 10_000,
        },
      ],
      supplierItems: [
        {
          supplierMasterId: suppliers.get("Global Textiles Co."),
          supplierName: "Global Textiles Co.",
          category: "Apparel",
        },
      ],
    },
    {
      companyName: "Beta Industries",
      pic: "Jane Doe",
      contactEmail: "jane@betaind.com",
      location: "Singapore",
      inquiry: "Corporate uniform program",
      brand: "Adidas",
      progress: "po_received" as const,
      poNumber: "BI-PO-2026-0091",
      dealTotal: 45_000,
      currency: "USD",
      inquiryDate: new Date(now - 30 * day),
      poDate: new Date(now - 10 * day),
      expectedDeliveryDate: new Date(now + 12 * day),
      customerDeliveryStatus: "preparing_item" as const,
      wonDate: new Date(now - 10 * day),
      supplierItems: [
        {
          supplierMasterId: suppliers.get("Pacific Uniforms"),
          supplierName: "Pacific Uniforms",
          category: "Apparel",
        },
      ],
    },
    {
      companyName: "Delta Sports Club",
      pic: "Maria Chen",
      contactEmail: "maria@deltasports.com",
      location: "Los Angeles, USA",
      inquiry: "Team kit for 2026 season",
      brand: "Under Armour",
      progress: "po_received" as const,
      poNumber: "DSC-PO-4401",
      dealTotal: 78_000,
      wonDate: new Date(now - 14 * day),
      poDate: new Date(now - 14 * day),
      expectedDeliveryDate: new Date(now + 3 * day),
      customerDeliveryStatus: "to_be_delivered" as const,
      currency: "USD",
      inquiryDate: new Date(now - 28 * day),
      lineItems: [
        {
          productId: uaKit,
          brand: "Under Armour",
          itemName: "Team Kit Bundle",
          qty: 650,
          unitPrice: 120,
          amount: 78_000,
          totalAmount: 78_000,
        },
      ],
      supplierItems: [
        {
          supplierMasterId: suppliers.get("Elite Gear Ltd"),
          supplierName: "Elite Gear Ltd",
          category: "Apparel",
          poNumber: "EGL-PO-2201",
        },
      ],
    },
    {
      companyName: "Horizon Hotels Group",
      pic: "Elena Voss",
      contactEmail: "elena@horizonhotels.com",
      location: "Dubai, UAE",
      inquiry: "Staff uniform refresh — completed project",
      brand: "Brooks Brothers",
      progress: "done" as const,
      poNumber: "HHG-PO-2025-7710",
      dealTotal: 156_000,
      currency: "USD",
      inquiryDate: new Date(now - 90 * day),
      poDate: new Date(now - 60 * day),
      expectedDeliveryDate: new Date(now - 15 * day),
      customerDeliveryStatus: "delivered" as const,
      wonDate: new Date(now - 60 * day),
      deliveryNotes: "Delivered to all properties; signed off by procurement.",
      lineItems: [
        {
          productId: nikeTee,
          brand: "Nike",
          itemName: "Performance Tee",
          qty: 4000,
          unitPrice: 25,
          amount: 100_000,
          totalAmount: 100_000,
        },
        {
          productId: nikeShorts,
          brand: "Nike",
          itemName: "Training Shorts",
          qty: 1867,
          unitPrice: 30,
          amount: 56_000,
          totalAmount: 56_000,
        },
      ],
      supplierItems: [
        {
          supplierMasterId: suppliers.get("Pacific Uniforms"),
          supplierName: "Pacific Uniforms",
          category: "Apparel",
          poNumber: "PU-PO-9982",
        },
      ],
    },
    {
      companyName: "Epsilon Hotels",
      pic: "Tom Wright",
      contactEmail: "tom@epsilon.com",
      location: "Dubai",
      inquiry: "Staff uniform refresh",
      brand: "Brooks Brothers",
      progress: "no_response" as const,
      lostReason: "no_budget" as const,
      dealTotal: 32_000,
      currency: "USD",
      inquiryDate: new Date(now - 30 * day),
    },
    {
      companyName: "Puma Retail Partners",
      pic: "Chris Tan",
      contactEmail: "chris@pumaretail.com",
      location: "Singapore",
      inquiry: "Speedcat allocation for Q3",
      brand: "Puma",
      progress: "inquiry" as const,
      dealTotal: 0,
      currency: "USD",
      inquiryDate: new Date(now - 2 * day),
      lineItems: [
        {
          productId: pumaSpeed,
          brand: "Puma",
          itemName: "Puma Speedcat",
          qty: 100,
          unitPrice: 20000,
          amount: 2_000_000,
          totalAmount: 2_000_000,
        },
      ],
    },
  ];

  for (const deal of deals) {
    const existing = await prisma.deal.findFirst({
      where: { companyName: deal.companyName },
    });
    if (existing) continue;

    const { lineItems, supplierItems, ...dealData } = deal;

    await prisma.deal.create({
      data: {
        ...dealData,
        activities: { create: [{ actionType: "created", actor: "system" }] },
        stageHistory: {
          create: [{ stage: dealData.progress, enteredAt: new Date() }],
        },
        ...(lineItems
          ? {
              lineItems: {
                create: lineItems.map((item, index) => ({
                  ...item,
                  sortOrder: index,
                })),
              },
            }
          : {}),
        ...(supplierItems
          ? {
              supplierItems: {
                create: supplierItems,
              },
            }
          : {}),
      },
    });
    console.log("Created demo deal:", deal.companyName);
  }
}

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

  const products = await seedProducts();
  console.log(`Ensured ${products.size} products`);

  const suppliers = await seedSuppliers();
  console.log(`Ensured ${suppliers.size} suppliers`);

  const forceDemo = process.env.SEED_DEMO === "true";
  if (forceDemo) {
    await prisma.dealLineItem.deleteMany();
    await prisma.supplierPipelineItem.deleteMany();
    await prisma.dealActivity.deleteMany();
    await prisma.stageHistory.deleteMany();
    await prisma.deal.deleteMany();
    console.log("SEED_DEMO=true — cleared deals for fresh demo dataset");
  }

  await seedBestPracticeDeals(products, suppliers);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
