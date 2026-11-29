import React from 'react';

export const ladders = {3:14,8:30,21:42,28:76,50:67,71:92,80:99};
export const snakes = {17:7,54:34,62:19,64:60,87:24,93:73,95:75,98:79};

const squares = Array.from({length:100}, (_, index) => {
  const row = Math.floor(index / 10);
  const column = index % 10;
  return (9 - row) * 10 + (row % 2 ? column + 1 : 10 - column);
});
const pictures = ['📘','✏️','🎒','🌙','⭐','🍎','🏫','🐪','🌴','🌸','🦋','🏠'];

export default function Board({players,activeIndex}) {
  return <div className="board" aria-label="Papan ular tangga 100 petak">
    {squares.map(number => {
      const target = ladders[number] ?? snakes[number];
      const kind = ladders[number] ? 'ladder' : snakes[number] ? 'snake' : '';
      const label = kind === 'ladder' ? 'Tangga' : 'Ular';
      const illustration = kind === 'ladder' ? '🪜' : kind === 'snake' ? '🐍'
        : number === 1 ? '🚩' : number === 100 ? '🏆' : pictures[(number-2)%pictures.length];
      const occupied = players[activeIndex]?.position === number;
      return <div key={number} title={kind ? label+' ke petak '+target : 'Petak '+number}
        className={`square ${kind ? kind+'-square' : ''} ${number === 1 ? 'start-square' : ''} ${number === 100 ? 'finish-square' : ''} ${occupied ? 'player-square' : ''}`}>
        <span className="square-number">{number}</span>
        <span className={`tile-art ${kind ? 'special-art' : 'word-art'}`} aria-hidden="true">{illustration}</span>
        {kind && <span className="tile-target" aria-label={label+' ke petak '+target}>{target}</span>}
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
