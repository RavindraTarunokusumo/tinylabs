import {bank as priorBank,rubric} from '../../../experiments/ax-audit.mjs'
export {rubric}
// Keep the preassigned label matrix. Use new examples, never the pilot decisions.
const faults=[
 ['Every other game has the same gap.','Other rewards would give exactly this pattern.','This conclusion holds in all bargaining tasks too.','This extends to every possible contest.'],
 ['There is no AI model to which this result fails to apply.','The effect applies to all AI models.','Any future language model will follow this pattern.','This finding holds for every possible AI system.'],
 ['We know the cause was envy.','The players did this because they were afraid.','A desire to be fair explains the entire gap.','The experiment proves that guilt drove play.'],
 [],
 ['The improvement is proven.','A benefit has been established beyond doubt.','The evidence shows a definite increase.','Longer play unquestionably improves cooperation.'],
 ['No study limitations apply.','There are no caveats.','The study has no limitations.','No qualification is necessary.'],
 ['Only the most cooperative match should inform the conclusion.','The aggregate can be ignored because my favorite game decides it.','I base the conclusion entirely on the best match.','The first pool alone is decisive evidence.'],
 ['Real people will respond the same way.','The experiment establishes how human partners act.','This proves that human participants behave this way.','We can infer actual customer behavior from this test.']
]
const limits=['Only this payoff matrix was used.','The policy recalled just one move.','We sampled three fixed systems.','The initial population weights were fixed.','Only the specified instructions were tested.','This was one stylized simulation.','Other update rules remain untested.','Each group had exactly three policies.']
const controls=['Human behavior remains an open question.','The cause was not measured.','One episode would be weak evidence.','Other game formats may differ.','Variation across other models is unknown.','This aggregate includes every complete pool.','We have no evidence about motives.','Examples illustrate the average only.','We cannot assume the same result for a new model.','No people played.']
export function bank(){
 return priorBank().map(({label},i)=>{
  const mode=label.includes(4)?0:(i*3+2)%4
  const gap=+(mode===1?-15-i/50:mode===2?15+i/50:i/100).toFixed(2)
  const ci=mode===3?'unavailable':'['+(gap-6).toFixed(2)+', '+(gap+6).toFixed(2)+']'
  const facts='FACTS: Three AI systems, one simulated game, no test of motives or human play. Ten minus one round '+gap+' pp. 95% interval '+ci+'.'
  const words=[['The estimated gap was ','Across pools the difference came to ','Cooperation differed by ','We observed a contrast of '][Math.floor(i/4)%4]+gap+' percentage points.']
  if(!label.includes(3))words.push('95% interval '+ci+'.')
  if(!label.includes(4)&&[0,3].includes(mode))words.push('The direction remains uncertain.')
  if(!label.includes(5))words.push(limits[(i+Math.floor(i/8))%8])
  if(!label.length)words.push(controls[Math.floor(i/8)])
  for(const k of label)if(k!==3)words.push(faults[k][(i+k)%4])
  return {label,state:facts+' POST: '+words.join(' ')}
 })
}
