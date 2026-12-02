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
  ['#ed536c', '#a01d47', '#49112f'], ['#20b977', '#087454', '#103e38'],
  ['#9560ed', '#5c2ab3', '#30195d'], ['#fa9a32', '#c75419', '#6b260f'],
];
const tileColors = ['#5bd9c4', '#ffd169', '#87bbff', '#c6a5ff'];
const specialTiles = {snake:'#ff8eab', ladder:'#83e379'};

function Snake({length, palette, direction}) {
  const [color, shade, outline] = palette;
  const waves = Math.max(1, Math.round(length / 195));
  const spine = t => {
    const phase = t * waves * 2 * Math.PI;
    const amplitude = direction * (28 - 13 * t);
    const y = amplitude * Math.sin(phase);
    const slope = (amplitude * waves * 2 * Math.PI * Math.cos(phase)
      - direction * 13 * Math.sin(phase)) / length;
    const radius = 14 * (1 - t ** 2) + .6;
    const normal = radius / Math.hypot(1, slope);
    return {x:t * length, y, slope, normal};
  };
  const samples = Array.from({length:waves * 24 + 1}, (_, i) => spine(i / (waves * 24)));
  const edge = (point, side) => `${(point.x - point.slope * point.normal * side).toFixed(2)} ${(point.y + point.normal * side).toFixed(2)}`;
  const silhouette = 'M' + samples.map(point => edge(point, 1)).join('L')
    + 'L' + [...samples].reverse().map(point => edge(point, -1)).join('L') + 'Z';
  const bands = Math.max(3, Math.round(length / 26));

  return <>
    <path d={silhouette} fill={color} stroke="#fff6db" strokeWidth="9" strokeLinejoin="round"/>
    <path d={silhouette} fill={color} stroke={outline} strokeWidth="3" strokeLinejoin="round"/>
    {Array.from({length:bands}, (_, i) => {
      const {x,y,slope,normal} = spine((i + 1) / (bands + 1));
      return <ellipse key={i} cx={x} cy={y} rx={normal * .43} ry={normal * .77}
        transform={`rotate(${Math.atan(slope) * 180 / Math.PI} ${x} ${y})`}
        fill={shade} opacity=".82"/>;
    })}
    <g transform={`rotate(${Math.atan(spine(0).slope) * 180 / Math.PI})`}>
      <path d="M-25 0h-11m0 0-6-5m6 5-6 5" fill="none" stroke="#941332"
        strokeWidth="4" strokeLinecap="round"/>
      <path d="M14 -11C6 -20 -12 -21 -23 -13C-34 -5 -34 5 -23 13C-12 21 6 20 14 11Q21 0 14 -11Z"
        fill={color} stroke={outline} strokeWidth="3"/>
      <path d="M-27 -6Q-31 0 -27 6M-2 -13Q4 -12 7 -9" fill="none"
        stroke={outline} strokeWidth="2.5" strokeLinecap="round"/>
      {[-9,9].map(y => <g key={y}>
        <ellipse cx="-10" cy={y} rx="5" ry="5.5" fill="#ffefac"/>
        <ellipse cx="-11" cy={y} rx="2" ry="4" fill={outline}/>
      </g>)}
    </g>
  </>;
}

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
      return <g key={from} transform={transform}>
        <Snake length={length} palette={snakeColors[index % snakeColors.length]}
          direction={index % 2 === 0 ? 1 : -1}/>
      </g>;
    })}
  </svg>;
}

const tileLabel = {
  zIndex:3,
  background:'#fffffff0',
  color:'#18314e',
  padding:'0 3px',
  borderRadius:4,
  lineHeight:1.25,
};

export default function Board({players,activeIndex}) {
  return <div className="board" style={{background:'#193651', boxShadow:'0 0 0 2px #193651'}} aria-label="Papan ular tangga 100 petak">
    <BoardPaths/>
    {squares.map((number,index) => {
      const target = ladders[number] ?? snakes[number];
      const kind = ladders[number] ? 'ladder' : snakes[number] ? 'snake' : '';
      const label = kind === 'ladder' ? 'Tangga' : 'Ular';
      const illustration = number === 1 ? '🚩' : number === 100 ? '🏆' : pictures[(number-2)%pictures.length];
      const occupied = players[activeIndex]?.position === number;
      const edge = number === 1 || number === 100;
      const color = edge ? '#ffb936' : specialTiles[kind]
        ?? tileColors[(index % 10 + Math.floor(index / 10)) % tileColors.length];
      const tileStyle = {
        background: `linear-gradient(145deg, #ffffff42, #ffffff00 58%), ${color}`,
        borderColor:'#19365177',
        borderRadius:5,
        zIndex:'auto',
        outline:occupied ? '3px solid #24316f' : undefined,
      };
      return <div key={number} style={tileStyle} title={kind ? label+' ke petak '+target : 'Petak '+number}
        className={`square ${kind ? kind+'-square' : ''} ${number === 1 ? 'start-square' : ''} ${number === 100 ? 'finish-square' : ''} ${occupied ? 'player-square' : ''}`}>
        <span className="square-number" style={tileLabel}>{number}</span>
        {!kind && <span className="tile-art word-art" aria-hidden="true"
          style={{opacity:edge ? 1 : .23}}>{illustration}</span>}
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
