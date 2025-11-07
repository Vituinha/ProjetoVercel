const SECRET = '78C535285F3C620FCDE51F7F0174FF06';
const IV = crypto.getRandomValues(new Uint8Array(16));

export async function decrypt(data: string): Promise<string> {
  const [ivHex, dataHex] = data.split(':');
  const IV = new Uint8Array(ivHex.match(/.{1,2}/g)!.map(h => parseInt(h,16)));
  const encryptedBytes = new Uint8Array(dataHex.match(/.{1,2}/g)!.map(h => parseInt(h,16)));
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(SECRET.padEnd(32,'0')),
    'AES-CBC',
    false,
    ['decrypt']
  );
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: IV }, key, encryptedBytes);
  return new TextDecoder().decode(decrypted);
}