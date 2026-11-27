import React from 'react';

export const ladders = {3:14,8:30,21:42,28:76,50:67,71:92,80:99};
export const snakes = {17:7,54:34,62:19,64:60,87:24,93:73,95:75,98:79};

const squares = Array.from({length:100}, (_, index) => {
  const row = Math.floor(index / 10);
  const column = index % 10;
  return (9 - row) * 10 + (row % 2 ? column + 1 : 10 - column);
});

export default function Board({position, secondPosition}) {
  return <div className="board" aria-label="Papan ular tangga 100 petak">
    {squares.map(number => {
      const target = ladders[number] ?? snakes[number];
      const kind = ladders[number] ? 'ladder' : snakes[number] ? 'snake' : null;
      const label = kind === 'ladder' ? 'Tangga' : 'Ular';
      return <div key={number}
        className={`square ${kind ? kind + '-square' : ''} ${number === 1 ? 'start-square' : ''} ${number === 100 ? 'finish-square' : ''} ${number === position ? 'player-square' : ''} ${number === secondPosition ? 'second-player-square' : ''}`}>
        <span className="square-number">{number}</span>
        {kind && <img className="tile-art" src={`/art/${kind}.webp`} alt={`${label} ke petak ${target}`}/>}
        {kind && <span className="tile-target" aria-hidden="true">{target}</span>}
        {number === 1 && <span className="tile-art" aria-label="Mulai">🚩</span>}
        {number === 100 && <span className="tile-art" aria-label="Selesai">🏆</span>}
        {number === position && <div className="pawn" aria-label="Pemain 1">🔵</div>}
        {number === secondPosition && <div className="pawn second-pawn" aria-label="Pemain 2">🟠</div>}
      </div>;
    })}
  </div>;
}
