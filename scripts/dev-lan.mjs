#!/usr/bin/env node
import { networkInterfaces } from "node:os";
import { spawn } from "node:child_process";

const port = process.env.PORT ?? "3000";

function getLanIps() {
  const ips = [];
  for (const entries of Object.values(networkInterfaces())) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family !== "IPv4" || entry.internal) continue;
      ips.push(entry.address);
    }
  }
  return [...new Set(ips)];
}

const ips = getLanIps().filter(
  (ip) =>
    ip.startsWith("192.168.") ||
    ip.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip),
);

console.log("\n  Deal Flow — LAN dev server\n");
console.log(`  Laptop:  http://localhost:${port}`);
for (const ip of ips) {
  console.log(`  Phone:   http://${ip}:${port}`);
}
if (ips[0]) {
  console.log(`\n  Tip: set APP_URL=http://${ips[0]}:${port} in .env\n`);
} else {
  console.log("\n  No LAN IP found yet — phone access may need your manual IP.\n");
}

const child = spawn(
  "npx",
  ["next", "dev", "--turbopack", "--hostname", "0.0.0.0", "--port", port],
  { stdio: "inherit", shell: true },
);

child.on("exit", (code) => process.exit(code ?? 0));
