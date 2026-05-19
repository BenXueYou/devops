import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";

@Injectable()
export class CryptoService {
  private readonly algorithm = "aes-256-cbc";
  private readonly secret = process.env.TOKEN_ENCRYPTION_KEY || "devops-studio-token-key";

  encrypt(value: string): string {
    const iv = randomBytes(16);
    const cipher = createCipheriv(this.algorithm, this.getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
  }

  decrypt(payload: string): string {
    const [ivHex, encryptedHex] = payload.split(":");
    const decipher = createDecipheriv(this.algorithm, this.getKey(), Buffer.from(ivHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  }

  private getKey(): Buffer {
    return createHash("sha256").update(this.secret).digest();
  }
}