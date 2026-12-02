import React from 'react';

export const ladders = {3:14,8:30,21:42,28:76,50:67,71:92,80:99};
export const snakes = {17:7,54:34,62:19,64:60,87:24,93:73,95:75,98:79};

const squares = Array.from({length:100}, (_, index) => {
  const row = Math.floor(index / 10);
  const column = index % 10;
  return (9 - row) * 10 + (row % 2 ? column + 1 : 10 - column);
});
const pictures = ['📘','✏️','🎒','🌙','⭐','🍎','🏫','🐪','🌴','🌸','🦋','🏠'];

const snakeColors = [
  ['#db567c', '#812b4d'], ['#2ab894', '#146451'],
  ['#b477df', '#603483'], ['#ef9645', '#914719'],
];

function route(from, to) {
  const start = squares.indexOf(Number(from));
  const end = squares.indexOf(to);
  const dx = (end % 10 - start % 10) * 100;
  const dy = (Math.floor(end / 10) - Math.floor(start / 10)) * 100;
  const x = (start % 10) * 100 + 50;
  const y = Math.floor(start / 10) * 100 + 50;
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  return {transform: `translate(${x} ${y}) rotate(${angle})`, length: Math.hypot(dx, dy)};
}

function BoardPaths() {
  return <svg viewBox="0 0 1000 1000" width="100%" height="100%" aria-hidden="true"
    focusable="false" style={{position:'absolute', inset:0, zIndex:2, pointerEvents:'none'}}>
    {Object.entries(ladders).map(([from,to]) => {
      const {transform,length} = route(from,to);
      const rungCount = Math.max(3, Math.round(length / 40));
      const rungs = Array.from({length:rungCount}, (_,i) => {
        const x = length * (i + 1) / (rungCount + 1);
        return `M${x} -17v34`;
      }).join(' ');
      const rails = `M0 -17H${length} M0 17H${length}`;
      return <g key={from} transform={transform} fill="none" strokeLinecap="round">
        <path d={rails + ' ' + rungs} stroke="#fff8e4" strokeWidth="20"/>
        <path d={rungs} stroke="#a56831" strokeWidth="11"/>
        <path d={rails} stroke="#784427" strokeWidth="14"/>
        <path d={rails} stroke="#e9a956" strokeWidth="8"/>
      </g>;
    })}
    {Object.entries(snakes).map(([from,to],index) => {
      const {transform,length} = route(from,to);
      const [color,outline] = snakeColors[index % snakeColors.length];
      const waveCount = Math.max(2, Math.round(length / 115));
      const step = length / waveCount;
      const body = Array.from({length:waveCount}, (_,i) => {
        const rise = (i % 2 ? -1 : 1) * 38;
        return `c${step / 3} ${rise} ${step * 2 / 3} ${rise} ${step} 0`;
      }).join(' ');
      const path = 'M0 0 ' + body;
      return <g key={from} transform={transform}>
        <g fill="none" strokeLinecap="round">
          <path d={path} stroke="white" strokeWidth="30"/>
          <path d={path} stroke={outline} strokeWidth="24"/>
          <path d={path} stroke={color} strokeWidth="18"/>
          <path d={path} stroke="#ffffff80" strokeWidth="5" strokeDasharray="1 24"/>
        </g>
        <path d="M-17 0h-15m0 0-6-5m6 5-6 5" fill="none" stroke={outline}
          strokeWidth="4" strokeLinecap="round"/>
        <ellipse rx="23" ry="17" fill={color} stroke={outline} strokeWidth="4"/>
        {[-8,8].map(y => <g key={y}>
          <circle cx="-8" cy={y} r="5" fill="white"/>
          <circle cx="-9" cy={y} r="2.6" fill="#17253b"/>
        </g>)}
      </g>;
    })}
  </svg>;
}

const tileLabel = {
  zIndex:3,
  background:'#fffffff0',
  padding:'0 3px',
  borderRadius:4,
  lineHeight:1.25,
};

export default function Board({players,activeIndex}) {
  return <div className="board" aria-label="Papan ular tangga 100 petak">
    <BoardPaths/>
    {squares.map(number => {
      const target = ladders[number] ?? snakes[number];
      const kind = ladders[number] ? 'ladder' : snakes[number] ? 'snake' : '';
      const label = kind === 'ladder' ? 'Tangga' : 'Ular';
      const illustration = number === 1 ? '🚩' : number === 100 ? '🏆' : pictures[(number-2)%pictures.length];
      const occupied = players[activeIndex]?.position === number;
      return <div key={number} style={occupied ? {zIndex:'auto'} : undefined} title={kind ? label+' ke petak '+target : 'Petak '+number}
        className={`square ${kind ? kind+'-square' : ''} ${number === 1 ? 'start-square' : ''} ${number === 100 ? 'finish-square' : ''} ${occupied ? 'player-square' : ''}`}>
        <span className="square-number" style={tileLabel}>{number}</span>
        {!kind && <span className="tile-art word-art" aria-hidden="true"
          style={{opacity:number === 1 || number === 100 ? 1 : .24}}>{illustration}</span>}
        {kind && <span className="tile-target" style={tileLabel} aria-label={label+' ke petak '+target}>{kind === 'ladder' ? '↑' : '↓'}{target}</span>}
      </div>;
    })}
    {players.map((player,index)=>{
      const cell=squares.indexOf(player.position);
      const col=cell%10;
      const row=Math.floor(cell/10);
      return <div key={index} className={`board-token ${index===activeIndex?'active-token':''}`}
        style={{'--col':col,'--row':row,'--chip':index,'--player-color':player.color}}
        aria-label={`Pemain ${index+1} di petak ${player.position}`}>{index+1}</div>;
    })}
  </div>;
}
