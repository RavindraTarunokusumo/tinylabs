const O="#ff591f",D="#191919",W="#fffdf7",L="#a79afa",M="#6cd7b5",Y="#ffcf4c";
export function Star({x,y,s=1,c=D}){return <g transform={`translate(${x} ${y}) scale(${s})`}><path className="twinkle" fill={c} strokeWidth="2" d="M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12Z"/></g>}
export function Bot({x=0,y=0,s=1,c=O,flip=false,smile=true}){
return <g transform={`translate(${x} ${y}) scale(${flip?-s:s} ${s})`} strokeWidth="3.3">
<path d="M-9 -52v-24" strokeWidth="4"/><circle cx="-9" cy="-77" r="8" fill={c}/><circle cx="-11" cy="-79" r="2" fill={W} stroke="none"/>
<rect x="-72" y="-35" width="145" height="51" rx="14" fill={D}/>
<rect x="-75" y="-31" width="145" height="40" rx="11" fill={c}/>
<rect x="-62" y="-57" width="125" height="103" rx="32" fill={D}/>
<rect x="-64" y="-59" width="123" height="100" rx="31" fill={c}/>
<path d="M-54-32q3-18 25-18h11" stroke={W} strokeWidth="5"/>
<rect x="-46" y="-39" width="97" height="64" rx="23" fill={W}/>
<rect x="-45" y="-38" width="95" height="59" rx="22" fill={D}/>
<g className="eyes" fill={W} stroke="none"><rect x="-26" y="-25" width="11" height="24" rx="6"/><rect x="14" y="-25" width="11" height="24" rx="6"/></g>
{smile?<path d="M-10 3q8 11 16 0" stroke={W}/>:<ellipse cx="0" cy="7" rx="4" ry="5" fill={W}/>}
<path d="M-34 2h7M26 2h7" stroke="#ff9165" strokeWidth="4"/>
</g>}
function Glove({x,y,s=1}){return <g transform={`translate(${x} ${y}) scale(${s})`} strokeWidth="3.6" fill={W}><path d="M-25 16q-7-11-3-22t17-12q12-13 24-5 15 1 17 21 5 17-11 23-22 9-44-5Z"/><path d="M-10-17q-7 6-7 15M11-22Q1-19 1-5M18-17q-6 7-5 13" fill="none"/></g>}
function Tube({x,c,level}){return <g transform={`translate(${x} 0)`}><path d="M-10 196v73a10 10 0 0 0 20 0v-73" fill={W}/><path d={`M-8 ${level}q8-5 16 0V268a8 8 0 0 1-16 0Z`} fill={c} stroke="none"/><rect x="-14" y="191" width="28" height="8" rx="4" fill={W}/><path d="M-4 213v38" stroke={W} strokeWidth="3"/></g>}
export function HeroArt(){return <svg className="heroart" viewBox="0 0 560 330" aria-hidden="true" stroke={D} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
<ellipse cx="292" cy="297" rx="236" ry="9" fill="#e6e2d9" stroke="none"/>
<path d="M37 291H532M8 291h15m515 0h13"/>
<g><path fill={D} d="M205 286Q182 247 152 228L119 197l12-17q35 19 64 50l31 42Z"/><path d="M139 198l-8 9m18-1-8 10m19 0-9 10m20 1-9 10m19 1-9 10" stroke={W} strokeWidth="2"/>
<path d="M209 290v-45q0-34 34-34h79q32 1 32 41v38Z" fill={O}/><path d="M219 258q-6-35 33-37" stroke={W} strokeWidth="5"/>
<rect x="236" y="236" width="90" height="54" rx="11" fill={W}/><circle cx="304" cy="252" r="6" fill={M}/><path d="M248 251h32m-32 10h19"/>
<path d="M350 231q62-3 32 51h-29q22-30-2-29z" fill={D}/><rect x="247" y="194" width="62" height="26" rx="9" fill={D}/><path d="M256 213h41" stroke={W}/>
</g>
<g className="head"><g transform="rotate(-8 274 136)"><Bot x={276} y={148} s={1.52}/></g></g>
<g className="flask">
<Glove x={119} y={184} s={1.04}/>
<g transform="rotate(-12 105 145)">
<path d="M90 73h30v43l39 62q6 15-12 15H61q-14 0-11-15l40-62Z" fill={W}/>
<path d="M80 143q14 6 27-1t22-1l24 39q4 7-8 7H65q-13 0-8-7Z" stroke="none" fill={L}/>
<path d="M79 144q14 6 27-1t24-1M91 95h9m-9 12h6m-9 13h8" strokeWidth="2.6"/>
<rect x="83" y="68" width="44" height="11" rx="5" fill={W}/><path d="M68 175l10-17" stroke={W} strokeWidth="5"/>
<circle cx="112" cy="158" r="5" fill={W} strokeWidth="2"/><circle cx="124" cy="174" r="4" fill={D} stroke="none"/>
</g>
{[0,1,2,3].map((n)=><circle className={'bubble b'+n} key={n} cx={[86,65,112,92][n]} cy={[52,28,21,35][n]} r={[6,9,5,3][n]} strokeWidth="2.5" fill={n%2?W:L}/>)}
</g>
<g><Tube x={411} level={231} c={O}/><Tube x={448} level={209} c={M}/><Tube x={485} level={226} c={Y}/>
<rect x="388" y="222" width="9" height="63" fill={W}/><rect x="499" y="222" width="9" height="63" fill={W}/><rect x="380" y="217" width="136" height="10" rx="4" fill={Y}/><rect x="379" y="280" width="138" height="11" rx="4" fill={Y}/>
<circle className="bubble b1" cx="450" cy="171" r="6" fill={M}/><circle className="bubble" cx="440" cy="150" r="3" fill={M}/>
</g>
<path d="M86 262l136 2q-12 11 0 25H83q-24-14 3-27" fill={L}/><path d="M91 270h124v11H91q-12-5 0-11" fill={W} strokeWidth="2.5"/>
<path d="M99 235l89-10q23 3 12 26l-101 11q10-15 0-27Z" fill={Y}/><path d="M104 241l83-9q13 1 7 12l-90 10" fill={W} strokeWidth="2.5"/>
<Glove x={352} y={269} s={.91}/>
<Star x={176} y={62} s={1.1} c={Y}/><Star x={412} y={89} s={1.45} c={Y}/><Star x={41} y={121} s={.64}/><Star x={489} y={134} s={.6}/><Star x={361} y={39} s={.65}/>
<path d="M375 99l13-10m-9 24 16-3M139 107l13-8m-9 18 15-2"/>
</svg>}
function Note({x,y,s=1,c=W}){return <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}><rect x="-32" y="-21" width="64" height="42" rx="4"/><path d="M-30-18-4 3q4 3 8 0l26-21M-29 17l18-16m40 16L11 1" fill="none"/></g>}
function Coin({x,y,s=1}){return <g transform={`translate(${x} ${y}) scale(${s})`}><circle cx="0" cy="0" r="20" fill="#f3a91a"/><circle cx="-4" cy="-2" r="19" fill={Y}/><path d="M1-9q-10-5-11 2t7 6q9 7-6 7M-4-14V10"/></g>}
function Paddle({x,y,a,num,c}){return <g transform={`translate(${x} ${y}) rotate(${a})`}><rect x="-9" y="0" width="18" height="110" rx="9" fill={W}/><circle cx="3" cy="4" r="35" fill={D}/><circle r="35" fill={c}/><circle r="27" strokeWidth="2" fill={W}/><text x="0" y="11" textAnchor="middle" stroke="none" fill={D} fontSize="32" fontWeight="950">{num}</text><Glove x={0} y={73} s={.77}/></g>}
function House({x,y,c}){return <g transform={`translate(${x} ${y})`}><rect x="-37" y="-23" width="74" height="65" rx="4" fill={W}/><path fill={c} d="M-47-19 0-62l47 43-8 9L0-44-39-10Z"/><path d="M-12 42V7q12-17 24 0v35" fill={c}/><circle cx="0" cy="-21" r="7" fill={Y}/></g>}
export function Art({id}){return <svg viewBox="0 0 380 205" aria-hidden="true" stroke={D} strokeWidth="3.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
<ellipse cx="190" cy="177" rx={id===1?116:139} ry="9" fill={D} opacity=".13" stroke="none"/>
<Star x={41} y={76} c={W} s={.82}/><Star x={325} y={41} s={.72}/><Star x={348} y={127} c={W} s={.97}/>
{id===1?<><path fill={D} d="M207 34q77-33 102 34 9 23 0 90l-125 21 1-102Z"/>
<path d="M177 178V86q0-57 61-65 61-9 61 46v91Z" fill={Y}/><path d="M188 166V87q0-49 50-55 51-6 51 39v79Z" fill="#c6eef7"/>
<g className="reflection"><Bot x={238} y={102} s={.63} c="#ff9568" flip/><Note x={241} y={140} s={.67}/></g>
<path d="M200 119l62-66m-42 63 58-62m-11 77 17-18" opacity=".62" stroke={W} strokeWidth="5"/>
<g className="float"><path fill={O} d="M81 174v-25q4-30 47-27t44 28v24Z"/><Bot x={127} y={99} s={.85}/><Note x={134} y={153} s={.99}/><Glove x={93} y={155} s={.52}/><Glove x={173} y={155} s={.52}/></g><Star x={294} y={73} c={W}/></>:
id===2?<><g className="raise"><Paddle x={99} y={88} a={-24} c={O} num="1"/></g><g className="raise late"><Paddle x={278} y={83} a={24} c={M} num="3"/></g><g className="float"><Paddle x={189} y={64} a={-4} c={L} num="2"/></g><path d="M139 45l-10-10m19 1-3-15m91 26 13-9m-18-4 4-12"/><Coin x={69} y={157} s={.72}/><Coin x={306} y={151} s={.86}/></>:
id===3?<><g className="float"><Bot x={96} y={116} s={.71}/></g><g className="reflection"><Bot x={266} y={74} s={.46} c={Y}/><Bot x={235} y={139} s={.49} c={L} flip/><Bot x={306} y={136} s={.46} c="#68b7ff"/></g><path d="M188 31l-17 57h18l-16 79" strokeWidth="4"/><circle cx="182" cy="103" r="21" fill={D}/><text x="181" y="110" textAnchor="middle" fill={W} fontSize="19" fontWeight="900" stroke="none">VS</text><path d="M129 57l11-12m-5 22 17-4"/></>:
id===6?<><g className="float"><Bot x={115} y={110} s={.82}/></g><path d="M169 102h45m-12-11 13 11-13 12" strokeWidth="4"/><g className="reflection"><rect x="220" y="42" width="107" height="114" rx="12" fill={W}/><path d="M238 65h70m-70 13h52m-52 13h61" strokeWidth="3"/><Note x={274} y={122} s={1.04} c={Y}/></g><Star x={191} y={42} s={.9} c={Y}/><circle cx="111" cy="155" r="17" fill={M}/><path d="M103 155l6 6 11-13" strokeWidth="3.5"/></>:
id===4?<><House x={90} y={130} c={O}/><House x={283} y={130} c={L}/><House x={188} y={136} c={M}/><path d="M89 54Q192-13 288 55" strokeDasharray="3 9"/><g className="trade"><Coin x={190} y={40}/></g></>:
<><g className="float"><Bot x={95} y={126} s={.64} c={O}/><Bot x={282} y={126} s={.64} c={L} flip/></g><g className="reflection"><path fill={Y} d="M157 57h-29q0 50 42 46m53-46h29q0 50-42 46"/><path d="M152 43h76q0 65-32 72v23h16v13h-44v-13h16v-23q-32-7-32-72Z" fill={Y}/><Star x={190} y={73} c={W} s={1.6}/><rect x="158" y="151" width="64" height="18" rx="5" fill={D}/></g></>}
</svg>}

