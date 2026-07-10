import prisma from "@/lib/prisma";

export type SimilarDeal = {
  id: string;
  companyName: string;
  inquiry: string | null;
  progress: string;
  status: string;
  similarity: "exact" | "company" | "fuzzy";
};

export async function findSimilarDeals(
  companyName: string,
  inquiry?: string | null,
  excludeId?: string,
): Promise<SimilarDeal[]> {
  const normalizedCompany = companyName.trim().toLowerCase();
  const normalizedInquiry = inquiry?.trim().toLowerCase() ?? "";

  if (!normalizedCompany) return [];

  const candidates = await prisma.deal.findMany({
    where: {
      ...(excludeId ? { id: { not: excludeId } } : {}),
      OR: [
        { companyName: { contains: companyName.trim() } },
        { inquiry: inquiry?.trim() ? { contains: inquiry.trim() } : undefined },
      ].filter((clause) => Object.values(clause).some(Boolean)),
    },
    take: 10,
    select: {
      id: true,
      companyName: true,
      inquiry: true,
      progress: true,
      status: true,
    },
  });

  return candidates
    .map((deal) => {
      const companyMatch =
        deal.companyName.trim().toLowerCase() === normalizedCompany;
      const inquiryMatch =
        normalizedInquiry &&
        (deal.inquiry?.trim().toLowerCase() ?? "") === normalizedInquiry;

      let similarity: SimilarDeal["similarity"] = "fuzzy";
      if (companyMatch && inquiryMatch) similarity = "exact";
      else if (companyMatch) similarity = "company";

      return { ...deal, similarity };
    })
    .filter((deal) => deal.similarity !== "fuzzy" || normalizedInquiry.length > 0)
    .sort((a, b) => {
      const rank = { exact: 0, company: 1, fuzzy: 2 };
      return rank[a.similarity] - rank[b.similarity];
    });
}
