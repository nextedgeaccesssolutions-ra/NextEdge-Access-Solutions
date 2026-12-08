import bcrypt from "bcryptjs";

// On Cloudflare Workers the bundled bcryptjs cannot find Node's crypto module
// and fails to detect Web Crypto, so salting throws "Neither WebCryptoAPI nor a
// crypto module is available". Hand it the runtime's Web Crypto CSPRNG.
// Guarded so test files that mock "bcryptjs" without this function still load.
if (typeof bcrypt.setRandomFallback === "function") bcrypt.setRandomFallback((length: number) => {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes);
});

export default bcrypt;
