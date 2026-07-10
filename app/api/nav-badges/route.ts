import { jsonOk } from "@/lib/api-response";
import { getNavBadges } from "@/lib/dashboard/service";

export async function GET() {
  const badges = await getNavBadges();
  return jsonOk(badges);
}
