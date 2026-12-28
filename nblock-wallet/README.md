# NBlock Wallet — Local development prototype

**สถานะ: Development only / ห้ามใช้สินทรัพย์จริง** — WDK และ wallet modules ยังเป็น beta.
ต้นแบบนี้ใช้ WDK core จาก fork ของ NESBlockchain (commit ที่ระบุใน
[`vendor/wdk/UPSTREAM.md`](vendor/wdk/UPSTREAM.md)) และโมดูล WDK EVM, Solana, Bitcoin
ที่กำหนดเวอร์ชันไว้ตายตัว

| เครือข่าย | ความสามารถในต้นแบบ |
| --- | --- |
| EVM | สร้าง address, เซ็นข้อความ และตรวจลายเซ็นแบบออฟไลน์ |
| Solana | สร้าง address, เซ็นข้อความ และตรวจลายเซ็นแบบออฟไลน์ |
| Bitcoin | สร้าง Native SegWit (BIP-84) address บน regtest, เซ็นข้อความและตรวจลายเซ็น |

**EVM และ Solana:** address ไม่มีตัวบอกเครือข่ายทดสอบหรือ mainnet; ห้ามโอนเงินเข้า address
จากต้นแบบนี้เด็ดขาด ไม่ได้เชื่อม RPC, ไม่ตรวจยอดเงิน, ไม่เซ็นธุรกรรมและไม่ broadcast

## ทดสอบบน Windows PowerShell / Linux / macOS
ต้องใช้ Node.js 22 ขึ้นไป (แนะนำ 24 LTS) และ npm; มี lockfile และปิด lifecycle scripts ใน .npmrc

```powershell
npm ci --omit=dev
npm test
npm run demo
```

`demo` สร้าง seed สุ่มชั่วคราวในหน่วยความจำ ตรวจลายเซ็นทั้งสามเครือข่าย และปฏิเสธข้อความ
ที่แก้ไข โดยไม่บันทึก seed หรือแสดง address ที่ไม่สามารถกู้คืนได้

## กระเป๋าทดสอบแบบคงอยู่บนเครื่อง

```powershell
npm run wallet -- init
npm run wallet -- addresses
npm run wallet -- self-test
```

- สร้างและเก็บ vault ที่เข้ารหัสด้วย AES-256-GCM และ scrypt บนเครื่องเท่านั้น
- รหัสผ่านกรอกผ่าน terminal ไม่แสดงผล ไม่ใช่ argument หรือ environment variable
- ระบบไม่ทับ vault ที่มีอยู่ และไม่ส่ง seed/private key/passphrase ออกจากเครื่อง
- ที่เก็บคือ `~/.nblock-wallet-dev/wallet.vault.json` (บน Windows อยู่ใน user profile)
- สำรองเฉพาะไฟล์เข้ารหัสและเก็บรหัสผ่านแยกกัน ใน Windows ตรวจ ACL ของโฟลเดอร์ให้มี
  เฉพาะเจ้าของ บน Unix สร้าง vault ด้วย mode 0600
- ไม่มีการนำเข้า seed จริง, ไม่มีการส่งออก seed, ไม่มีการกู้คืนรหัสผ่าน
- การล้าง buffer เป็นเพียง best effort; JavaScript ไม่รับประกันการล้างทุกสำเนาในหน่วยความจำ
- ยังไม่ผ่าน independent security audit: ห้ามใช้เก็บเงินจริงหรือเป็นผลิตภัณฑ์รับฝากเงิน

## ต่อกับ NESBlockchain Identity (ยังไม่เปิดใช้งาน)

ขั้นตอนที่ต้องพัฒนาต่อก่อนขึ้น Production:

1. เข้าสู่ระบบ ORCID ที่ `auth.nesblockchain.com` และยืนยัน session กับระบบสมาชิก
2. Server สร้าง nonce แบบใช้ครั้งเดียวที่ผูกกับ `nes_id`, session, origin, chain/network,
   address, วัตถุประสงค์, วันหมดอายุ และ CSRF protection
3. ผู้ใช้ตรวจข้อความบนอุปกรณ์และอนุมัติให้เซ็นเฉพาะข้อความยืนยันการเป็นเจ้าของ
4. Server ตรวจลายเซ็นจาก address สาธารณะ (EVM ใช้มาตรฐาน SIWE/EIP-4361 ตามความเหมาะสม;
   Solana/BTC ต้องเลือก format ที่รองรับของแต่ละ wallet/chain) และ consume nonce แบบ atomic
5. ผูกบัญชีแบบ unique ด้วย chain + network + address ไม่เก็บ private key หรือ seed
6. ทดสอบ login, nonce replay, session binding, origin checks, wallet change,
   account recovery และกรณีเชื่อม address ที่เป็นของสมาชิกคนอื่น ก่อนเผยแพร่

โครงการนี้ไม่เปลี่ยน Cloudflare Access หรือ production Worker และไม่ใช่ระบบ auth ที่ทดสอบแล้ว
บนเว็บไซต์ ไม่มี WalletConnect project ID หรือการเชื่อม browser extension ในต้นแบบนี้

## Source
- WDK core จาก fork: https://github.com/nes-block-chain/wdk
- WDK docs: https://docs.wdk.tether.io/
- WDK BTC: https://docs.wdk.tether.io/sdk/wallet-modules/wallet-btc/
- WDK source license: Apache-2.0 (เก็บ license ต้นฉบับไว้ใน vendor/wdk/LICENSE)
