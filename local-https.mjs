import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { existsSync } from "node:fs";
import { join } from "node:path";

export function localHttps() {
  const base = join(homedir(), ".config", "woplest");
  const saved = join(base, "localhost.pem");
  if (existsSync(saved)) {
    return { cert: readFileSync(saved), key: readFileSync(join(base, "localhost-key.pem")) };
  }
  const dir = mkdtempSync(join(tmpdir(), "woplest-"));
  const config = join(dir, "openssl.cnf");
  const key = join(dir, "key.pem");
  const cert = join(dir, "cert.pem");
  try {
    writeFileSync(config, `[req]
prompt=no
distinguished_name=dn
x509_extensions=server
[dn]
CN=localhost
[server]
subjectAltName=DNS:localhost,IP:127.0.0.1
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
`);
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256", "-days", "7", "-config", config, "-keyout", key, "-out", cert], {stdio:"pipe"});
    return {key:readFileSync(key),cert:readFileSync(cert)};
  } finally {
    for (const file of [config,key,cert]) {
      try {unlinkSync(file)} catch (error) {if(error.code!=="ENOENT")throw error}
    }
    rmdirSync(dir);
  }
}
