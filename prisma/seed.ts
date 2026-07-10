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

  if (dealCount === 0) {
    const samples = [
      {
        companyName: "Acme Corporation",
        pic: "John Smith",
        contactEmail: "john.smith@acme.com",
        location: "New York, USA",
        inquiry: "RFQ for 500 units athletic apparel",
        brand: "Nike",
        progress: "quoting" as const,
        dealTotal: 12500,
      },
      {
        companyName: "Beta Industries",
        pic: "Jane Doe",
        contactEmail: "jane@betaind.com",
        location: "Singapore",
        inquiry: "Corporate uniform program",
        brand: "Adidas",
        progress: "negotiation" as const,
        dealTotal: 45000,
        deliveryEnd: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      },
      {
        companyName: "Gamma Retail",
        pic: "Alex Lee",
        contactEmail: "alex@gamma.com",
        location: "Jakarta",
        inquiry: "Seasonal footwear allocation",
        brand: "Puma",
        progress: "inquiry" as const,
        dealTotal: 0,
      },
    ];

    for (const sample of samples) {
      const deal = await prisma.deal.create({
        data: {
          companyName: sample.companyName,
          pic: sample.pic,
          contactEmail: sample.contactEmail,
          location: sample.location,
          inquiry: sample.inquiry,
          brand: sample.brand,
          progress: sample.progress,
          status: "open",
          dealTotal: sample.dealTotal,
          deliveryEnd: sample.deliveryEnd,
          currency: "USD",
          activities: { create: [{ actionType: "created", actor: "system" }] },
          stageHistory: {
            create: [{ stage: sample.progress, enteredAt: new Date() }],
          },
        },
      });
      console.log("Created sample deal:", deal.companyName);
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
