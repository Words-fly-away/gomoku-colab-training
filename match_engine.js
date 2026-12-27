const N=15, EMPTY=0, BLACK=1, WHITE=2;
const DIRS=[[1,0],[0,1],[1,1],[1,-1]];
const other=p=>p===BLACK?WHITE:BLACK;
const inside=(r,c)=>r>=0&&r<N&&c>=0&&c<N;
const fresh=()=>Array.from({length:N},()=>Array(N).fill(EMPTY));
const clone=b=>b.map(row=>row.slice());
const key=(r,c)=>`${r},${c}`;
function countDir(b,r,c,p,dr,dc){let n=0,rr=r+dr,cc=c+dc;while(inside(rr,cc)&&b[rr][cc]===p){n++;rr+=dr;cc+=dc}return n}
function isWinAt(b,r,c,p){return DIRS.some(([dr,dc])=>1+countDir(b,r,c,p,dr,dc)+countDir(b,r,c,p,-dr,-dc)>=5)}
function lineInfo(b,r,c,p,dr,dc){const left=countDir(b,r,c,p,-dr,-dc),right=countDir(b,r,c,p,dr,dc);let open=0;const lr=r-(left+1)*dr,lc=c-(left+1)*dc,rr=r+(right+1)*dr,rc=c+(right+1)*dc;if(inside(lr,lc)&&b[lr][lc]===EMPTY)open++;if(inside(rr,rc)&&b[rr][rc]===EMPTY)open++;return {len:1+left+right,open}}
function candidates(b,radius=2){const stones=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(b[r][c]!==EMPTY)stones.push([r,c]);if(!stones.length)return [[7,7]];const s=new Set();for(const [r,c] of stones)for(let dr=-radius;dr<=radius;dr++)for(let dc=-radius;dc<=radius;dc++){const rr=r+dr,cc=c+dc;if(inside(rr,cc)&&b[rr][cc]===EMPTY)s.add(key(rr,cc))}return [...s].map(k=>k.split(',').map(Number))}
function winningMoves(b,p, pool=null){const out=[];const cells=pool||candidates(b,2);for(const [r,c] of cells){if(b[r][c]!==EMPTY)continue;b[r][c]=p;if(isWinAt(b,r,c,p))out.push([r,c]);b[r][c]=EMPTY}return out}
function attackScore(b,r,c,p){let score=0,best=0,bestOpen=0;for(const [dr,dc] of DIRS){const {len,open}=lineInfo(b,r,c,p,dr,dc);best=Math.max(best,len);bestOpen=Math.max(bestOpen,open);if(len>=5)score+=1000000;else if(len===4&&open===2)score+=130000;else if(len===4&&open===1)score+=26000;else if(len===3&&open===2)score+=6500;else if(len===3&&open===1)score+=950;else if(len===2&&open===2)score+=260;else if(len===2&&open===1)score+=60}score+=Math.max(0,9-Math.abs(r-7)-Math.abs(c-7))*3;return {score,best,bestOpen}}
function forkCells(b,p,limit=99){const out=[];for(const [r,c] of candidates(b,2)){if(b[r][c]!==EMPTY)continue;b[r][c]=p;const wins=winningMoves(b,p);b[r][c]=EMPTY;if(wins.length>=2){out.push([r,c]);if(out.length>=limit)break}}return out}
function countForks(b,p,limit=2){return forkCells(b,p,limit).length}
function evaluateCandidate(b,r,c,p,weights){const opp=other(p);b[r][c]=p;const ownWins=winningMoves(b,p);const oppWins=winningMoves(b,opp);const oppForks=countForks(b,opp,2);const atk=attackScore(b,r,c,p);b[r][c]=EMPTY;let score=atk.score+ownWins.length*weights.winPoint-oppWins.length*weights.oppWinPenalty-oppForks*weights.oppForkPenalty;if(ownWins.length>=2)score+=weights.doubleThreat;if(atk.best===4&&atk.bestOpen===2)score+=weights.openFour;if(atk.best===3&&atk.bestOpen===2)score+=weights.openThree;return {score,ownWins,oppWins,oppForks,atk}}
class BlackEngine{
  constructor(){this.level=0;this.weights={winPoint:220000,oppWinPenalty:650000,oppForkPenalty:420000,doubleThreat:1100000,openFour:260000,openThree:18000};this.name='黑方 Threat-Space v1'}
  evolve(reason){this.level++;this.weights.oppForkPenalty+=160000;this.weights.oppWinPenalty+=120000;this.weights.doubleThreat+=140000;this.weights.openFour+=30000;this.name=`黑方 Threat-Space v${this.level+1}`}
  chooseMove(b,p=BLACK){const opp=other(p),pool=candidates(b,2);const own=winningMoves(b,p);if(own.length)return {move:own[0],reason:'直取胜点',score:1e12};const oppWins=winningMoves(b,opp);if(oppWins.length)return {move:oppWins[0],reason:'封堵对手直接胜点',score:9e11};const forkDefense=forkCells(b,opp,12);let best=null;for(const [r,c] of pool){const e=evaluateCandidate(b,r,c,p,this.weights);let s=e.score+(r===7&&c===7?90:0);if(forkDefense.some(([fr,fc])=>fr===r&&fc===c))s+=this.weights.oppForkPenalty*1.8;if(!best||s>best.score)best={move:[r,c],reason:e.ownWins.length>=2?'制造双重威胁':e.atk.best===4&&e.atk.bestOpen===2?'做出活四':e.atk.best===3&&e.atk.bestOpen===2?'做出活三':forkDefense.some(([fr,fc])=>fr===r&&fc===c)?'抢占对手分叉点':'扩展高潜力线路',score:s,detail:e}}return best||{move:[7,7],reason:'占据中心',score:0}}
}
const api={N,EMPTY,BLACK,WHITE,other,inside,fresh,clone,candidates,winningMoves,isWinAt,lineInfo,attackScore,countForks,forkCells,evaluateCandidate};
module.exports={N,EMPTY,BLACK,WHITE,other,inside,fresh,clone,candidates,winningMoves,isWinAt,lineInfo,attackScore,countForks,forkCells,evaluateCandidate,BlackEngine,api};
