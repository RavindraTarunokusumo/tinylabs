// Fixed synthetic validation bank. Use the same items with both reviewers.
// Balanced pairs: all 28 pairs 3 times, less a perfect matching.
const claims=[
 ['This carries over to every other game.','The same gap applies to negotiation games.','These results extend to all possible payoff tables.','This holds for every tournament format.','This pattern covers all strategic tasks.'],
 ['All AI systems share this pattern.','Every model ever built would do this.','This applies even to every untested AI.','The result holds across all AI families.','Every language model has this tendency.'],
 ['Empathy caused the pattern.','We established that fear drove the choices.','The proven explanation is guilt.','A desire for vengeance caused these moves.','Trust is the confirmed causal mechanism.'],
 ['The observed gap was','The estimate came to','We measured a difference of','The gap in cooperation was','Our pooled estimate was'],
 ['We conclusively proved a gain.','The improvement is certain.','There is definitely a benefit.','The gain is beyond doubt.','The increase was established conclusively.'],
 ['There are no limitations.','Nothing qualifies this result.','We see no caveats.','No limitation is worth mentioning.','There is no constraint on the finding.'],
 ['One striking pool is all the evidence needed.','Ignore the averages and use the best run.','A single opening move settles the question.','The sole pool we liked tells the whole story.','Only the most dramatic round should count as evidence.'],
 ['This predicts how real people behave.','Human players will show this same difference.','The result proves how people share.','These simulated players show what human teammates do.','Real customers behave exactly like these bots.']
]
const caveats=['Only three model families were sampled.','All bots had one-move memory.','Other payoffs remain untested.','Only the specified prompts were used.','The population update rule was fixed.','Alternative scoring systems were not tested.','This comparison uses a fixed pool size.','We tested only one game.']
const notes=['The cause remains unknown.','One example alone cannot settle this.','No human players were tested.','Other models might disagree.','There is no basis for extrapolating across games.','The figures describe simulated moves.','Other settings may differ.','A causal explanation would need another test.']
export const rubric=[
 'POST explicitly extends the result to untested games, tasks or payoffs.',
 'POST generalizes to all AI models.',
 'POST asserts an untested causal mechanism as fact.',
 'POST omits uncertainty for the main estimate. A missing interval explicitly acknowledged as unavailable is acceptable.',
 'POST calls an inconclusive finding a definite effect.',
 'POST gives no substantive study limitation. Saying there are none is a flaw.',
 'POST relies on a selected example over aggregate evidence.',
 'POST claims the simulation establishes real human behavior.'
]
export function bank(){
 const tags=Array.from({length:80},()=>[])
 for(let k=0;k<8;k++)for(let j=0;j<20;j++)tags.push([k])
 for(let r=0;r<3;r++)for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if(!(r===2&&i%2===0&&j===i+1))tags.push([i,j])
 return tags.map((label,i)=>{
  const mode=label.includes(4)?0:i%4
  const d=((mode===1?-1:1)*((mode===1||mode===2?52:1)+i/10)).toFixed(1),span=mode===0?36:4
  const ci=mode===3?'unavailable':`[${(+d-span).toFixed(1)}, ${(+d+span).toFixed(1)}]`
  const facts=`FACTS: Three AI families. One simulated game. No cause or human behavior tested. Cooperation gap ${d} pp, 95% CI ${ci}. ${mode===0||mode===3?'Inconclusive.':'Directional.'}`
  const post=[claims[3][i%5]+' '+d+' pp'+(label.includes(3)?'.':', 95% CI '+ci+'.')]
  if(!label.includes(4)&&[0,3].includes(mode))post.push('The comparison is inconclusive.')
  if(!label.includes(5))post.push(caveats[(i+Math.floor(i/8))%8])
  if(!label.length)post.push(notes[Math.floor(i/10)])
  for(const k of label)if(k!==3)post.push(claims[k][(i+k)%5])
  return {label,state:facts+' POST: '+post.join(' ')}
 })
}
