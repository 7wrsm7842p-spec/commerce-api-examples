import {readFileSync} from 'node:fs'
function compare(stripe,bank){
 function fail(m){throw Error(m)}
 function parse(s,required,label){
  let rows=[],row=[],v='',q=false,end=false
  s=s.replace(/^\uFEFF/,'')+'\n'
  for(let i=0;i<s.length;i++){
   let c=s[i]
   if(q){if(c!=='"')v+=c;else if(s[i+1]==='"'){v+='"';i++}else{q=false;end=true}continue}
   if(c===','||c==='\r'||c==='\n'){
    row.push(v.trim());v='';end=false
    if(c!==','){if(row.some(Boolean))rows.push(row);row=[]}
   }else if(c==='"'&&!v&&!end)q=true
   else if(c==='"'||end)fail(label+' has invalid CSV quoting')
   else v+=c
  }
  if(q)fail(label+' has an unfinished quote')
  let h=(rows.shift()||[]).map(x=>x.toLowerCase())
  if(new Set(h).size!==h.length||!rows.length||required.some(k=>!h.includes(k)))fail(label+' needs rows and unique headers including '+required.join(', '))
  return rows.map((a,i)=>{
   let name=label+' record '+(i+1)
   if(a.length!==h.length)fail(name+' has missing or extra columns')
   let get=k=>a[h.indexOf(k)]||''
   if(get('currency').toUpperCase()!=='USD')fail(name+' must use USD')
   let x=get(required.at(-1))
   if(!/^-?\d{1,13}(\.\d{1,2})?$/.test(x))fail(name+' needs a plain dollar amount with at most two decimals')
   let [major,minor='']=x.replace('-','').split('.')
   let amount=BigInt(major+minor.padEnd(2,'0'))*(x.startsWith('-')?-1n:1n)
   let id=get('automatic_payout_id')
   if((label==='Stripe'||id)&&!/^po_[a-zA-Z0-9]+$/.test(id))fail(name+' needs a valid payout ID')
   return {id,amount,tx:get('balance_transaction_id'),n:i+1}
  })
 }
 let totals=new Map(),seen=new Map(),duplicates=0
 for(let {id,amount,tx,n} of parse(stripe,['automatic_payout_id','balance_transaction_id','currency','net'],'Stripe')){
  if(!/^txn_[a-zA-Z0-9]+$/.test(tx))fail('Invalid transaction ID in Stripe record '+n)
  let key=id+' '+amount
  if(seen.has(tx)){if(seen.get(tx)!==key)fail('Conflicting Stripe transaction '+tx);duplicates++;continue}
  seen.set(tx,key);totals.set(id,(totals.get(id)||0n)+amount)
 }
 let known=new Map(),unknown=[],counts=new Map(),byAmount=new Map(),rows=[]
 for(let b of parse(bank,['currency','amount'],'Bank')){
  if(b.id){if(known.has(b.id))fail('Repeated bank payout ID '+b.id+' — review split or duplicate deposits');known.set(b.id,b)}
  else{unknown.push(b);if(!byAmount.has(b.amount))byAmount.set(b.amount,[]);byAmount.get(b.amount).push(b)}
 }
 for(let [id,x] of totals)if(!known.has(id))counts.set(x,(counts.get(x)||0)+1)
 function usd(x){if(x===undefined)return '';let a=x<0n?-x:x;return (x<0n?'-':'')+String(a/100n)+'.'+String(a%100n).padStart(2,'0')}
 function add(id,x,b,state){rows.push([id,b?.n||'',usd(x),usd(b?.amount),x!==undefined&&b?usd(b.amount-x):'',state])}
 for(let [id,x] of totals){
  let b=known.get(id),matches=byAmount.get(x)||[]
  if(b)add(id,x,b,x===b.amount?'Matched by ID':'Amount differs')
  else if(matches.length===1&&counts.get(x)===1){matches[0].used=true;add(id,x,matches[0],'Possible amount match')}
  else add(id,x,null,matches.length?'Ambiguous amount':'No matching deposit')
 }
 for(let [id,b] of known)if(!totals.has(id))add(id,undefined,b,'Bank ID absent from Stripe')
 for(let b of unknown)if(!b.used)add('',undefined,b,'Unlinked bank record')
 let review=rows.filter(r=>r[5]!=='Matched by ID').length
 return {rows,duplicates,review,payouts:totals.size,csv:['payout_id,bank_record,stripe_usd,bank_usd,bank_minus_stripe_usd,status',...rows.map(r=>r.join(','))].join('\r\n')}
}
try{
 if(process.argv.length!==4)throw Error('Usage: node payouts.mjs stripe.csv deposits.csv')
 const r=compare(...process.argv.slice(2).map(p=>readFileSync(p,'utf8')))
 console.log(r.csv);console.error(JSON.stringify({payouts:r.payouts,review:r.review,duplicates:r.duplicates}));process.exitCode=r.review?2:0
}catch(e){console.error(e.message);process.exitCode=1}
