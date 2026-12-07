const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_INDEX = new Map([...ALPHABET].map((character, index) => [character, index]));

export function isSolanaAddress(address) {
  if (typeof address !== "string" || address.length < 32 || address.length > 44) return false;
  let value = 0n;
  for (const character of address) {
    const digit = BASE58_INDEX.get(character);
    if (digit === undefined) return false;
    value = value * 58n + BigInt(digit);
  }
  let bytes = 0;
  while (value > 0n) {
    bytes += 1;
    value >>= 8n;
  }
  for (const character of address) {
    if (character !== "1") break;
    bytes += 1;
  }
  return bytes === 32;
}
