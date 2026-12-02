import "server-only";
import dns from "node:dns";
import https from "node:https";
import net from "node:net";

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]);
    const first = v.split(":")[0];
    if (first.length !== 4 || first.startsWith("2002")) return false;
    return first[0] === "2" || first[0] === "3";
  }
  return false;
}

type LookupCb = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void;

function pinnedLookup(hostname: string, options: dns.LookupOptions, cb: LookupCb) {
  dns.lookup(hostname, { all: true }, (err, addrs) => {
    if (err) return cb(err, "");
    const ok = addrs.filter((a) => isPublicIp(a.address));
    if (!ok.length || ok.length !== addrs.length) return cb(Object.assign(new Error("blocked address"), { code: "EBLOCKED" }), "");
    if (options.all) return cb(null, ok);
    cb(null, ok[0].address, ok[0].family);
  });
}

export function fetchPublicBytes(raw: string, maxBytes = 8 * 1024 * 1024): Promise<Buffer | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return Promise.resolve(null);
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return Promise.resolve(null);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) return Promise.resolve(null);

  return new Promise((resolve) => {
    const req = https.get(url, { lookup: pinnedLookup as never, timeout: 10_000, headers: { "user-agent": "Mozilla/5.0 (kit-pdf)" } }, (res) => {
      if (res.statusCode !== 200 || Number(res.headers["content-length"] || 0) > maxBytes) {
        res.resume();
        return resolve(null);
      }
      const chunks: Buffer[] = [];
      let total = 0;
      res.on("data", (c: Buffer) => {
        total += c.length;
        if (total > maxBytes) {
          req.destroy();
          return resolve(null);
        }
        chunks.push(c);
      });
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", () => resolve(null));
    });
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(null));
  });
}
