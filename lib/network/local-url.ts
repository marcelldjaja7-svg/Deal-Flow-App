import { networkInterfaces } from "os";

export type LocalNetworkInfo = {
  port: number;
  hostname: string;
  laptopUrl: string;
  phoneUrls: string[];
  recommendedAppUrl: string | null;
};

function isPrivateIpv4(ip: string) {
  if (ip.startsWith("10.")) return true;
  if (ip.startsWith("192.168.")) return true;
  const match = /^172\.(\d+)\./.exec(ip);
  if (match) {
    const second = Number(match[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}

export function getLocalNetworkInfo(port = 3000): LocalNetworkInfo {
  const interfaces = networkInterfaces();
  const ips: string[] = [];

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family !== "IPv4" || entry.internal) continue;
      if (isPrivateIpv4(entry.address)) {
        ips.push(entry.address);
      }
    }
  }

  const uniqueIps = [...new Set(ips)];
  const phoneUrls = uniqueIps.map((ip) => `http://${ip}:${port}`);
  const recommended = phoneUrls[0] ?? null;

  return {
    port,
    hostname: "0.0.0.0",
    laptopUrl: `http://localhost:${port}`,
    phoneUrls,
    recommendedAppUrl: recommended,
  };
}
