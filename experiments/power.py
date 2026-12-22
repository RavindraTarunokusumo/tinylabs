"""Planning sensitivity only. Run after node test.mjs. Uses NumPy."""
import numpy as np
import json,subprocess
js = """import {budget} from './design.mjs';import r from './receipts.json' with {type:'json'};
console.log(JSON.stringify(r.map((x,i)=>budget(i+1,x).main)))"""
from pathlib import Path
here=Path(__file__).parent
sizes=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=here))
rng=np.random.default_rng(20261220)
def check(n,effect,flip=False):
    # Independent +/-1 pair differences give near-maximum variance on [-1,1].
    # Asymptotic normal cutoffs approximate the final bootstrap tests.
    prob=np.full((2,8),(1+effect)/2)
    if flip:prob[:,[1,2]]=(1-effect)/2
    x=rng.binomial(n//16,prob,size=(50000,2,8))*2/(n//16)-1
    d=x.mean(axis=(1,2))
    sign=np.sign(d)
    overall=np.abs(d)*np.sqrt(n)>2.575829
    waves=(x.mean(axis=2)*sign[:,None]*np.sqrt(n/2)>1.959964).all(axis=1)
    agree=((x.mean(axis=1)*sign[:,None]>1e-12).sum(axis=1)>=7)
    return round(float((overall & waves & agree).mean()),5)
summary=[dict(n=n,null=check(n,0),five=check(n,.05),ten=check(n,.10),twoReversals=check(n,.10,True)) for n in sizes]
print(json.dumps(summary,indent=2))
