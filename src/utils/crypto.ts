// utils/crypto.ts
// 密码哈希：与后端约定一致 —— SHA-256(UTF-8(明文)) 的小写十六进制字符串（64 位）
// 仅用于提交给服务端，禁止打印到控制台或上报埋点
export async function sha256Hex(text: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(text)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
