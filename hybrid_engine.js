'use strict';
const {N,EMPTY,BLACK,WHITE,other,candidates,winningMoves,isWinAt,attackScore,api}=require('./match_engine.js');
const baseWhite=require('./white_agent_engine.js'); const threatCells=baseWhite.threatCells;
const clone=b=>b.map(row=>row.slice());
function scorePlacement(board,r,c,p,opp,w){board[r][c]=p;const ownWins=winningMoves(board,p).length;const oppWins=winningMoves(board,opp).length;const atk=attackScore(board,r,c,p);const center=Math.max(0,9-Math.abs(r-7)-Math.abs(c-7));board[r][c]=EMPTY;return atk.score+ownWins*w.winPoint-oppWins*w.oppWinPenalty+center*w.center}
function bestNext(board,p,opp,w,limit=6){let best=-Infinity;for(const [r,c] of candidates(board,2).slice(0,limit)){if(board[r][c]!==EMPTY)continue;const s=scorePlacement(board,r,c,p,opp,w);if(s>best)best=s}return best===-Infinity?0:best}
class HybridEngine{
 constructor(color,name='Hybrid-PUCT ThreatSpace'){this.color=color;this.name=name;this.generation=0;this.sims=8;this.exploration=0.45;this.weights={winPoint:240000,oppWinPenalty:900000,doubleThreat:1200000,center:3,policy:1,mcts:0.55,defense:1}}
 evolve(reason='',context={}){this.generation++;const loss=context.loss||{};this.weights.oppWinPenalty=Math.min(2500000,this.weights.oppWinPenalty+120000+(loss.missedDefense||0)*500);this.weights.defense=Math.min(5,this.weights.defense+.25);this.weights.mcts=Math.min(1.2,this.weights.mcts+.05);this.sims=Math.min(18,this.sims+1);return {generation:this.generation,sims:this.sims,weights:this.weights,reason}}
 getEvolution(){return {generation:this.generation,sims:this.sims,weights:{...this.weights}}}
 chooseMove(board,p=this.color,opp=other(p),extra={}){
   const own=winningMoves(board,p);if(own.length)return {move:own[0],reason:'Hybrid 直取胜点',kind:'win'};
   const blocks=winningMoves(board,opp);if(blocks.length)return {move:blocks[0],reason:'Hybrid 封堵直接胜点',kind:'forced-defense'};
   const pool=candidates(board,2);let scored=pool.map(([r,c])=>({r,c,prior:scorePlacement(board,r,c,p,opp,this.weights)})).sort((a,b)=>b.prior-a.prior).slice(0,12);let best=null;
   for(const item of scored){const {r,c}=item;board[r][c]=p;const ownAfter=winningMoves(board,p).length;const oppAfter=winningMoves(board,opp).length;let value=0;const oppPool=candidates(board,2).slice(0,6);for(let s=0;s<this.sims;s++){let v=0;let om=oppPool[s%Math.max(1,oppPool.length)];if(om){board[om[0]][om[1]]=opp;if(isWinAt(board,om[0],om[1],opp))v=-1;else{const ownNext=bestNext(board,p,opp,this.weights,6);const oppNext=bestNext(board,opp,p,this.weights,6);v=Math.tanh((ownNext-oppNext)/180000)}board[om[0]][om[1]]=EMPTY}value+=v}
     board[r][c]=EMPTY;let score=item.prior+this.weights.mcts*(value/Math.max(1,this.sims))*180000; if(ownAfter>=2)score+=1500000000;if(oppAfter)score-=this.weights.oppWinPenalty*this.weights.defense;if(!best||score>best.score)best={move:[r,c],score,ownAfter,oppAfter,prior:item.prior,mcts:value/Math.max(1,this.sims)}}
   if(!best)return {move:[7,7],reason:'Hybrid 占据中心',kind:'shape'};let reason='Hybrid PUCT 选点';if(best.ownAfter>=2)reason='Hybrid 制造双重威胁';else if(best.oppAfter)reason='Hybrid 预防下一层胜点';return {move:best.move,reason,kind:'search',detail:best};
 }
}
module.exports={HybridEngine,BLACK,WHITE,other,clone,api};

