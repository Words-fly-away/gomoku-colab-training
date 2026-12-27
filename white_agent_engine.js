'use strict';
const N=15, EMPTY=0, BLACK=1, WHITE=2, CENTER=7;
const dirs=[[1,0],[0,1],[1,1],[1,-1]];
const inside=(r,c)=>r>=0&&r<N&&c>=0&&c<N;
const key=(r,c)=>`${r},${c}`;
function clone(b){return b.map(row=>row.slice())}
function countDir(b,r,c,p,dr,dc){let n=0,rr=r+dr,cc=c+dc;while(inside(rr,cc)&&b[rr][cc]===p){n++;rr+=dr;cc+=dc}return n}
function isWinAt(b,r,c,p){return dirs.some(([dr,dc])=>1+countDir(b,r,c,p,dr,dc)+countDir(b,r,c,p,-dr,-dc)>=5)}
function immediateWins(b,p){const out=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(b[r][c]===EMPTY){b[r][c]=p;if(isWinAt(b,r,c,p))out.push([r,c]);b[r][c]=EMPTY}return out}
function around(b,radius=2){const s=new Set(),occ=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(b[r][c])occ.push([r,c]);if(!occ.length)return [[CENTER,CENTER]];for(const [r,c] of occ)for(let dr=-radius;dr<=radius;dr++)for(let dc=-radius;dc<=radius;dc++){const rr=r+dr,cc=c+dc;if(inside(rr,cc)&&b[rr][cc]===EMPTY)s.add(key(rr,cc))}return [...s].map(x=>x.split(',').map(Number))}
function lineInfo(b,r,c,p,dr,dc){const left=countDir(b,r,c,p,-dr,-dc),right=countDir(b,r,c,p,dr,dc);let open=0;const lr=r-(left+1)*dr,lc=c-(left+1)*dc,rr=r+(right+1)*dr,rc=c+(right+1)*dc;if(inside(lr,lc)&&b[lr][lc]===EMPTY)open++;if(inside(rr,rc)&&b[rr][rc]===EMPTY)open++;return {len:1+left+right,open}}
function shapeScore(b,r,c,p){let score=0,maxLen=0,maxOpen=0;for(const [dr,dc] of dirs){const {len,open}=lineInfo(b,r,c,p,dr,dc);maxLen=Math.max(maxLen,len);maxOpen=Math.max(maxOpen,open);if(len>=5)score+=1e7;else if(len===4&&open===2)score+=1.2e5;else if(len===4&&open===1)score+=2.6e4;else if(len===3&&open===2)score+=6.5e3;else if(len===3&&open===1)score+=950;else if(len===2&&open===2)score+=260;else if(len===2&&open===1)score+=60}score+=Math.max(0,9-Math.abs(r-CENTER)-Math.abs(c-CENTER))*3;return {score,maxLen,maxOpen}}
function threatSummary(board,r,c,p){board[r][c]=p;const immediate=isWinAt(board,r,c,p), wins=immediate?[]:immediateWins(board,p);let open4=0,open3=0;for(const [dr,dc] of dirs){const x=lineInfo(board,r,c,p,dr,dc);if(x.len===4&&x.open===2)open4++;if(x.len===3&&x.open===2)open3++}const shape=shapeScore(board,r,c,p);board[r][c]=EMPTY;const danger=(immediate?1e10:0)+(wins.length>=2?5e8:0)+open4*8e6+(open3>=2?3e6:0)+open3*4e5+shape.score;return {r,c,immediate,wins,open4,open3,shape,danger}}
function threatCells(board,p){return around(board,2).map(([r,c])=>threatSummary(board,r,c,p)).sort((a,b)=>b.danger-a.danger)}
function forkCells(board,p){return threatCells(board,p).filter(x=>!x.immediate&&x.wins.length>=2).map(x=>[x.r,x.c])}
function safeCandidateScore(b,r,c,p,op){b[r][c]=p;const ownWins=immediateWins(b,p),opWins=immediateWins(b,op),sh=shapeScore(b,r,c,p);let score=sh.score;if(ownWins.length>=2)score+=1e9;else if(ownWins.length===1)score+=2.5e5;if(sh.maxLen===4&&sh.maxOpen===2)score+=4e5;if(sh.maxLen===3&&sh.maxOpen===2)score+=3e4;if(opWins.length)score-=2e8+opWins.length*1e5;b[r][c]=EMPTY;return {score,ownWins,opWins,shape:sh}}
let evolution={generation:0,defenseWeight:1,lookahead:2};
function evolve(reason='',context={}){evolution.generation++;evolution.defenseWeight=Math.min(8,evolution.defenseWeight+0.75);evolution.lookahead=Math.min(3,evolution.lookahead+1);return {...evolution,reason}}
function chooseMove(board,p=WHITE,opponent=BLACK,api={}){
  const ownWins=immediateWins(board,p);if(ownWins.length)return {move:ownWins[0],reason:'白方直取胜点',kind:'win',winsAfter:0};
  const opWins=immediateWins(board,opponent);if(opWins.length===1)return {move:opWins[0],reason:'白方封堵黑方直接胜点',kind:'block',winsAfter:0};
  if(opWins.length>1)return {move:opWins[0],reason:'黑方已有双重胜点，白方只能延缓',kind:'emergency',winsAfter:0};
  // Threat-space defense: stop black moves that would create an open four or two open threes.
  const dangers=threatCells(board,opponent);const urgent=dangers.filter(x=>x.open4>0||x.open3>=2||x.wins.length>=2);
  if(urgent.length){let best=urgent[0];for(const x of urgent){const white=shapeScore(board,x.r,x.c,p).score;const blackDanger=x.danger+white*.01;if(blackDanger>best.danger)best=x}return {move:[best.r,best.c],reason:urgent.length===1?'抢占黑方强制威胁点':'优先封堵黑方最高威胁点',kind:'threat-block',winsAfter:0};}
  const cand=around(board,2);let best=null;
  for(const [r,c] of cand){const a=safeCandidateScore(board,r,c,p,opponent);let score=a.score;
    // After the white move, assess the strongest two-layer black threat.
    board[r][c]=p;const next=threatCells(board,opponent);const top=next[0]||{danger:0};board[r][c]=EMPTY;
    score-=evolution.defenseWeight*top.danger*.35;
    board[r][c]=opponent;const blackAttack=shapeScore(board,r,c,opponent).score;board[r][c]=EMPTY;score+=blackAttack*.25;
    if(api&&api.noise)score+=(api.random?api.random():Math.random())*api.noise;
    if(!best||score>best.score)best={move:[r,c],score,winsAfter:a.ownWins.length,shape:a.shape};
  }
  if(!best)return {move:[CENTER,CENTER],reason:'白方占据中心',kind:'shape',winsAfter:0};
  let reason='白方扩展威胁线路';if(best.winsAfter>=2)reason=`白方制造双重威胁：${best.winsAfter} 个胜点`;else if(best.shape.maxLen===4&&best.shape.maxOpen===2)reason='白方做出活四';else if(best.shape.maxLen===3&&best.shape.maxOpen===2)reason='白方做出活三';return {move:best.move,reason,kind:'shape',winsAfter:best.winsAfter};
}
function getEvolution(){return {...evolution}}
module.exports={N,EMPTY,BLACK,WHITE,inside,clone,immediateWins,isWinAt,around,shapeScore,threatSummary,threatCells,forkCells,chooseMove,evolve,getEvolution};
