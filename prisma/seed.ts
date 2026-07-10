import "dotenv/config";
import prisma from "../lib/prisma";

async function main() {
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

  if (dealCount === 0 && process.env.SEED_SAMPLE_DATA === "true") {
    const deal = await prisma.deal.create({
      data: {
        companyName: "Acme Corporation",
        pic: "John Smith",
        contactTel: "+1 555-0100",
        contactEmail: "john.smith@acme.com",
        location: "New York, USA",
        inquiry: "RFQ for 500 units athletic apparel",
        brand: "Nike",
        progress: "quoting",
        status: "open",
        currency: "USD",
        tags: ["apparel", "priority"],
        lineItems: {
          create: [
            {
              brand: "Nike",
              itemName: "Performance T-Shirt",
              qty: 500,
              unitPrice: 25,
              amount: 12500,
              taxPercent: 0,
              totalAmount: 12500,
              sortOrder: 0,
            },
          ],
        },
        supplierItems: {
          create: [
            {
              supplierName: "Global Fabrics Ltd",
              itemDescription: "Moisture-wicking fabric roll",
              status: "waiting_quote",
            },
          ],
        },
        activities: {
          create: [
            {
              actionType: "created",
              actor: "system",
            },
          ],
        },
        stageHistory: {
          create: [
            {
              stage: "inquiry",
              enteredAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
              exitedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            },
            {
              stage: "quoting",
              enteredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            },
          ],
        },
      },
    });

    await prisma.deal.update({
      where: { id: deal.id },
      data: { dealTotal: 12500 },
    });

    console.log("Created sample deal:", deal.companyName);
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
