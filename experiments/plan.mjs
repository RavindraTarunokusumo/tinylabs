import {plans,version,panel,prices,budget} from './design.mjs'
import receipts from './receipts.json' with {type:'json'}
console.log(JSON.stringify({version,status:'design only',panel,prices,studies:plans.map(s=>({...s,budget:budget(s.id,receipts[s.id-1])}))},null,2))
