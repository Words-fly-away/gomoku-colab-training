'use strict';
/**
 * Deep review helper for the 15x15 match runner.
 * It never mutates the existing HTML or engines. It reads match_results.json and
 * emits a per-ply threat audit that can be consumed by the page or a report.
 */
const fs=require('fs');
const path=require('path');
const engine=require('./match_engine.js');
const {N,EMPTY,BLACK,WHITE,inside,candidates,isWinAt}=engine;
const DIRS=[[1,0],[0,1],[1,1],[1,-1]];
const other=p=>p===BLACK?WHITE:BLACK;
const fresh=()=>Array.from({length:N},()=>Array(N).fill(EMPTY));
function countDir(b,r,c,p,dr,dc){let n=0,rr=r+dr,cc=c+dc;while(inside(rr,cc)&&b[rr][cc]===p){n++;rr+=dr;cc+=dc}return n}
function lineInfo(b,r,c,p,dr,dc){const left=countDir(b,r,c,p,-dr,-dc),right=countDir(b,r,c,p,dr,dc);let open=0;const lr=r-(left+1)*dr,lc=c-(left+1)*dc,rr=r+(right+1)*dr,rc=c+(right+1)*dc;if(inside(lr,lc)&&b[lr][lc]===EMPTY)open++;if(inside(rr,rc)&&b[rr][rc]===EMPTY)open++;return {len:1+left+right,open}}
function allWinningMoves(b,p){const out=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(b[r][c]===EMPTY){b[r][c]=p;if(isWinAt(b,r,c,p))out.push([r,c]);b[r][c]=EMPTY}return out}
function pointKey([r,c]){return `${r},${c}`}
function coord([r,c]){return String.fromCharCode(65+c)+(r+1)}
function profile(board,p){
  const directWins=allWinningMoves(board,p);
  const pool=candidates(board,2);
  const openThreePoints=[],openFourPoints=[],forkPoints=[];
  for(const [r,c] of pool){
    if(board[r][c]!==EMPTY)continue;
    board[r][c]=p;
    let open3=0,open4=0;
    for(const [dr,dc] of DIRS){const x=lineInfo(board,r,c,p,dr,dc);if(x.len===3&&x.open===2)open3++;if(x.len===4&&x.open===2)open4++}
    const winsAfter=allWinningMoves(board,p).length;
    board[r][c]=EMPTY;
    if(open3)openThreePoints.push({move:[r,c],coord:coord([r,c]),lines:open3});
    if(open4)openFourPoints.push({move:[r,c],coord:coord([r,c]),lines:open4});
    if(winsAfter>=2)forkPoints.push({move:[r,c],coord:coord([r,c]),winsAfter});
  }
  return {directWins,directWinCoords:directWins.map(coord),openThreePoints,openFourPoints,forkPoints};
}
function threatCount(p){return p.directWins.length+p.openFourPoints.length+p.forkPoints.length}
function isForcedProfile(p){return p.directWins.length>0||p.openFourPoints.length>0||p.forkPoints.length>0||p.openThreePoints.length>=2}
function classify(pre,moverAfter,opponentAfter,player){
  const beforeOpp=pre.opponentProfile||pre.opponent;
  const wasDefense=beforeOpp.directWins.length>0||beforeOpp.openFourPoints.length>0||beforeOpp.openThreePoints.length>0||beforeOpp.forkPoints.length>0;
  const won=moverAfter.directWins.length>0;
  const fork=moverAfter.forkPoints.length>0;
  const four=moverAfter.openFourPoints.length>0;
  const three=moverAfter.openThreePoints.length>0;
  const missedDefense=isForcedProfile(opponentAfter);
  let kind='quiet';
  if(won)kind='win';else if(wasDefense&& !missedDefense)kind='forced-defense';else if(fork)kind='fork';else if(four)kind='open-four';else if(three)kind='open-three';else if(missedDefense)kind='missed-defense';else kind='shape';
  return {kind,wasForcedDefense:wasDefense,createdDirectWin:moverAfter.directWins.length>0,createdFork:fork,createdOpenFour:four,createdOpenThree:three,missedDefense};
}
function analyzePosition(board,sideToMove,opponent=other(sideToMove)){
  const side=profile(board,sideToMove),opp=profile(board,opponent);
  return {sideToMove,opponent,side,opponentProfile:opp,forcedDefense:isForcedProfile(opp),forcingAttack:side.directWins.length>0||side.openFourPoints.length>0||side.forkPoints.length>0};
}
function analyzeMove(beforeBoard,move,player){
  const opponent=other(player),before=analyzePosition(beforeBoard,player,opponent);
  const after=beforeBoard.map(row=>row.slice());
  const legal=Array.isArray(move)&&move.length===2&&inside(move[0],move[1])&&after[move[0]][move[1]]===EMPTY;
  if(!legal)return {legal:false,move,player,coord:Array.isArray(move)?coord(move):null,before};
  after[move[0]][move[1]]=player;
  const moverAfter=profile(after,player),opponentAfter=profile(after,opponent);
  const decision=classify(before,moverAfter,opponentAfter,player);
  return {legal:true,move:[...move],coord:coord(move),player,before:{directWins:before.side.directWins.length,opponentDirectWins:before.opponentProfile.directWins.length,openThree:before.side.openThreePoints.length,openFour:before.side.openFourPoints.length,forkPoints:before.side.forkPoints.length,opponentOpenThree:before.opponentProfile.openThreePoints.length,opponentOpenFour:before.opponentProfile.openFourPoints.length,opponentForkPoints:before.opponentProfile.forkPoints.length,forcedDefense:before.forcedDefense,forcingAttack:before.forcingAttack},after:{directWins:moverAfter.directWins.length,openThree:moverAfter.openThreePoints.length,openFour:moverAfter.openFourPoints.length,forkPoints:moverAfter.forkPoints.length,opponentDirectWins:opponentAfter.directWins.length,opponentOpenThree:opponentAfter.openThreePoints.length,opponentOpenFour:opponentAfter.openFourPoints.length,opponentForkPoints:opponentAfter.forkPoints.length},decision};
}
function historyOf(game){return game&&Array.isArray(game.history)?game.history:(game&&Array.isArray(game.log)?game.log:[])}
function reviewGame(game){
  const board=fresh(),plies=[];for(const h of historyOf(game)){const move=Array.isArray(h.move)?h.move:(Array.isArray(h.coord)?h.coord:null);const player=h.color===BLACK||h.player===BLACK?BLACK:(h.color===WHITE||h.player===WHITE?WHITE:Number(h.color)||WHITE);const audit=analyzeMove(board,move,player);audit.ply=h.ply||plies.length+1;audit.engineReason=h.reason||'';plies.push(audit);if(audit.legal)board[move[0]][move[1]]=player;}
  const counts={win:0,'forced-defense':0,fork:0,'open-four':0,'open-three':0,'missed-defense':0,shape:0,quiet:0};for(const p of plies){const k=p.decision&&p.decision.kind;if(k)counts[k]=(counts[k]||0)+1}
  return {round:game.round,winner:game.winner,plies:game.plies||plies.length,counts,plies};
}
function reviewMatch(match,limit=50){const games=Array.isArray(match)?match:(match&&Array.isArray(match.games)?match.games:[]);const reviewed=games.slice(0,limit).map(reviewGame);const total={games:reviewed.length,black:0,white:0,draw:0,illegalMoves:0,missedDefense:0,forcedDefense:0,forks:0,openFours:0,openThrees:0};for(const g of reviewed){if(g.winner===BLACK||g.winner==='黑')total.black++;else if(g.winner===WHITE||g.winner==='白')total.white++;else total.draw++;for(const p of g.plies){if(!p.legal)total.illegalMoves++;if(p.decision){if(p.decision.missedDefense)total.missedDefense++;if(p.decision.wasForcedDefense)total.forcedDefense++;if(p.decision.createdFork)total.forks++;if(p.decision.createdOpenFour)total.openFours++;if(p.decision.createdOpenThree)total.openThrees++}}}return {generatedAt:new Date().toISOString(),limit,summary:total,games:reviewed}}
if(require.main===module){const input=process.argv[2]||path.join(__dirname,'match_results.json');const output=process.argv[3]||path.join(__dirname,'deep_review.json');const match=JSON.parse(fs.readFileSync(input,'utf8'));const review=reviewMatch(match,Number(process.argv[4]||50));fs.writeFileSync(output,JSON.stringify(review,null,2));console.log(JSON.stringify(review.summary,null,2));}
module.exports={allWinningMoves,profile,analyzePosition,analyzeMove,reviewGame,reviewMatch};



