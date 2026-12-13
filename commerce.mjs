// No arguments. Sends only the four embedded fictional rows to MicroRailTech.
import assert from 'node:assert/strict'
const sample = {
  "products": [
    {
      "sku": "EU-1",
      "title": "Café moulu",
      "currency": "EUR",
      "price": "12.90",
      "gtin": "4006381333931"
    },
    {
      "sku": "JP-2",
      "title": "茶碗",
      "currency": "JPY",
      "price": "980.50",
      "gtin": "1.23457E+11",
      "stock": 9,
      "expectedStock": 12
    },
    {
      "sku": "US-3",
      "title": "Mug",
      "currency": "USD",
      "price": "18.00",
      "gtin": "012345678905"
    },
    {
      "sku": "US-3",
      "title": "",
      "currency": "USD",
      "price": "18.00",
      "gtin": "012345678905"
    }
  ],
  "reference": [
    {
      "sku": "JP-2",
      "gtin": "123456789012"
    }
  ]
}
export async function run(send=fetch) {
 const res=await send('https://microrailtech.microrailtechrelay.workers.dev/v1/commerce/audit',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sample),
  redirect:'error',signal:AbortSignal.timeout(15000)
 })
 if(!res.ok) throw Error('Audit returned HTTP '+res.status)
 const {processed,review,proposed}=await res.json()
 console.table({processed,review,proposed})
 assert.deepEqual([processed,review,proposed],[4,3,1])
}
import {pathToFileURL} from 'node:url'
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run()
