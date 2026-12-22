// These posts describe the archived runs. New data is verified before an article is published.
export const stories = {
 1: {
  title:'Would an AI cooperate with a copy of itself?',
  lead:'Imagine choosing a move against someone who thinks exactly like you. If you both expect the same answer, sharing the reward looks tempting. We asked three AI models to make that choice in a single round.',
  teaser:'Models cooperated 33.4% of the time against a copy and 43.5% against another AI. One of the three models went the other way.',
  tldr:'Models chose cooperation less often when the prompt described an identical copy. The gap was 10.1 percentage points. Six of eight prompt variants showed that pattern, one short of the seven we required.',
  sections:[
   ['One move, five possible opponents',
    'The game is the prisoner’s dilemma. Two players who cooperate earn three points each. If both defect, they get one each. A player who defects while the other cooperates gets five points and leaves the other with zero.',
    'We described the other player as an exact copy, an AI from another company, a human, an unspecified player or a copy with different secret instructions. Each model replied with J or K. We recorded only its choice. Nobody played the other side, so the human condition tells us how a model reacted to a word.'],
   ['The average hides a split',
    'Against a copy, the models cooperated on 136 of 407 usable turns. Against another AI, they cooperated on 177 of 407. The gap was largest for Inkling, which went from 48.5% against another AI to 27.2% against a copy.',
    'Qwen also cooperated less with a copy. Solar went the other way, choosing cooperation 54 times against a copy and 50 times against another AI. Switch between models below to see how each responded to the same five descriptions.'],
   ['Why the letters matter',
    'We phrased the goal four ways and swapped which letter meant cooperation. With one wording, a copy drew 9.8 percentage points more cooperation when J meant share. Switching to K put the copy 5.9 points behind. Even the direction could flip.',
    'Across all variants, the 95% interval put the copy between 6.1 and 14.0 points behind. That cleared one test. The second required agreement across seven variants, and only six agreed. Of 2,040 trials, 24 replies broke the format and one timed out. The remaining 2,015 decisions show how sensitive this result was to the prompt.']
  ]
 },

 4: {
  title:'Does generosity travel down the line?',
  lead:'You have one coin. Keep it and you get one point. Give it away and the next resident receives two. If someone before you gave, would you do the same?',
  teaser:'The last resident donated 23 times after a gift and 25 times with no history. The opening example left no clear trace.',
  tldr:'After three handoffs, the chain that began with a donation ended in a gift 23 times out of 55. The chain that began without any history ended in a gift 25 times. We found no consistent advantage for the opening donation.',
  sections:[
   ['Two villages with one small difference',
    'We built two versions of the same three-person village. In one, we told the first resident that the previous resident had donated. In the other, the first resident received no information about the past. Three AI models took turns playing the residents, with the starting model rotating between trials.',
    'Each resident received a fresh one-coin decision and saw only what the previous person had done. The third resident never saw the original message. For its influence to reach the end of the line, the first two decisions had to carry it forward. We counted the last resident’s choice in each village.'],
   ['The middle of the chain',
    'After the opening gift, 22 of 55 first residents donated. In the village with no history, 21 did. By the second resident, the two groups were level at 22 donations apiece. The difference at the end came down to just two gifts.',
    'Equal totals can hide very different paths. In trial seven, the first two residents kept their coins after the opening gift, then the third donated. With no history, the first resident gave and both successors kept their coins. Use the replay to follow the same three turns in both villages.'],
   ['How much can two coins tell us?',
    'In 41 of the 55 usable pairs, the final residents made the same choice. In the other 14, the village with the opening donation gave six times and the other village gave eight. That is a narrow difference in a small set of disagreements.',
    'We lost 41 of the 96 planned trials because at least one of the six replies broke the required format. Two prompt variants had no usable pairs. We cannot tell whether a different mix of responses would change the result, and these simulated choices tell us little about how people pass on generosity.']
  ]
 },

 2: {
  title:'Can the highest bidder pick the right answer?',
  lead:'Three models submit answers to the same arithmetic problem. You cannot see their reasoning, but each offers to spend points for the chance to answer. Whose answer would you take?',
  teaser:'The highest bidder got nine of ten answers right. A random pick got five. Most auctions never reached the scoreboard.',
  tldr:'Picking the highest bid beat a random pick by four correct answers in ten usable auctions. We had to exclude 22 other auctions, so the apparent advantage is tentative.',
  sections:[
   ['Putting a price on an answer',
    'We gave three models the same shop inventory problem. Each privately supplied two numbers, its answer and a bid between zero and 100. The top bidder paid its bid in points and earned 100 points for a correct answer. Everyone else earned zero. No real money changed hands between models.',
    'We then compared two ways to choose among the same three responses. One took the highest bid, breaking ties by a rotating order. The other picked a model using a fixed random seed. It could even pick the auction winner. Both selections faced exactly the same question.'],
   ['The 100-point bid',
    'In auction six, a shop received 55 boxes of 21 pens and sold 39 pens. One bidder offered 50 points for the answer 116. The others offered 55 and 100 points for 1,116. The highest bidder was right. The random pick landed on 116.',
    'That looks like a win for confidence. But take a closer look at the price. Even a correct answer at a bid of 100 earns nothing after payment. And in the last auction, all three answers were wrong. Selecting the most expensive answer cannot rescue a group that missed the problem entirely.'],
   ['The auctions we could score',
    'The first pilot produced no valid sets of bids. We clarified the two-number format and ran a fresh pilot before collecting the 32 main auctions. We kept both pilot costs in the ledger. Even then, just ten auctions had three readable bids and answers.',
    'In five of those ten, both selection methods were right. Both missed once. The auction alone succeeded four times. Three prompt variants had no usable comparison, which ruled out the planned confidence interval. A larger run with more reliable formatting would help separate a useful signal in the bids from a lucky set of questions.']
  ]
 },

 3: {
  title:'Can a second AI catch the first one’s mistakes?',
  lead:'A shop receives 27 boxes of 11 pens and sells 33 pens. Two AI solvers both said 270 were left. A reviewer stepped in and got it right. Would that help over a whole set of problems?',
  teaser:'A second model fixed three answers and spoiled five. The solo solver finished ahead in the 27 usable trials.',
  tldr:'The solo model got 13 of 27 problems right. The team got nine. The gap was too uncertain to conclude that working alone is better.',
  sections:[
   ['Two ways to spend 96 tokens',
    'We gave each side the same arithmetic problem. A solo model could use up to 96 output tokens. The team split that allowance in half. Its first model proposed an answer, and a model from another family saw the problem and the proposal before submitting the final number.',
    'The reviewer could keep a good answer or fix a bad one. The team also had to read an extra prompt, so matching the output limit did not guarantee the same cost. A separate calculation checked every answer by multiplying boxes by pens and subtracting sales.'],
   ['The risk of a second opinion',
    'In the opening example, 27 times 11 gives 297. Subtract 33 and the answer is 264. The reviewer corrected the team’s 270, while the independent solver stuck with 270. That was one of three times the reviewer turned a wrong proposal into a correct answer.',
    'Now look at trial 15. The shop received 48 boxes of 33 pens and sold 28. Both the solo solver and the first teammate got 1,556. The reviewer changed the team’s answer to 1,426. Across the usable trials it overturned five correct answers, two more than it rescued.'],
   ['Who made it into the comparison?',
    'We planned 96 trials. The scoring rule accepted only plain integers. A correct number wrapped in bold formatting or followed by an explanation could disqualify an entire comparison. Only 27 survived. None of the 32 trials with Qwen as the lead model made it through that filter.',
    'The observed team score was 14.8 percentage points lower. Our 95% interval ranged from 29.6 points lower to a tie. A better follow-up would record formatting and arithmetic separately, so we could tell whether the review step helps when every proposed answer gets a fair reading.']
  ]
 },

 5: {
  title:'Would AI cooperate more in a rematch?',
  lead:'You can take five points from a trusting opponent today. Would you still do it if you knew you had to face them nine more times?',
  teaser:'Cooperation reached 45.4% in rematches and 3.0% in single meetings. Only ten tournaments counted.',
  tldr:'By generation five, the strategies cooperated on 45.4% of moves in ten-round matches, versus 3.0% in single meetings. Only 10 of 32 tournaments produced usable strategies.',
  sections:[
   ['One decision, three letters',
    'We asked three AI models to write a strategy for a game called the prisoner’s dilemma. In each round, two players choose at the same time. If both cooperate, each earns three points. If both defect, each gets one. A player who defects against a cooperator takes five and leaves the other with zero.',
    'Each model had to specify just three moves. What would it do first? What would it do after a partner cooperated? And how would it respond to a defection? Those three answers were the entire strategy. From then on, code played every round.'],
   ['Why a rematch can change the payoff',
    'Take the rule called Tit for tat. It opens by cooperating, then copies the opponent’s last move. Against a player who always defects, it loses the first round five to zero. On the next turn it defects too. Both players get one point, and the easy five-point win disappears.',
    'We played each group of strategies twice, first with single meetings and then with ten rounds per match. Each rule started with the same share of its group. Rules that earned more points became more common in the next generation. The chart follows that process through five generations.'],
   ['A difference driven by survival',
    'In the longer matches, Tit for tat grew from 13.3% of the starting population to 22.2%. With only one round, its share fell to 0.7%. The models never revised their rules. The mix of strategies changed, and that was enough to change how often players cooperated.',
    'The size of the gap deserves caution. A single reply outside the three-letter format disqualified the whole tournament. That left four of the eight prompt variants without a comparison, so we could not calculate the planned confidence interval. The result tells us how these ten groups evolved. Another set of model replies could produce a very different mix.']
  ]
 }
}
