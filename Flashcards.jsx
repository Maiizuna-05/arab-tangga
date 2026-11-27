import React, {useState} from 'react';
import {Volume2} from 'lucide-react';

export default function Flashcards({lesson, speak}) {
  const [index, setIndex] = useState(0);
  const [show, setShow] = useState(false);
  const [word, meaning] = lesson.vocabulary[index];

  function move(offset) {
    setIndex(index + offset);
    setShow(false);
  }

  return <section className="flashcard">
    <h4>Kartu kosakata <span>{index + 1} / {lesson.vocabulary.length}</span></h4>
    <p>Tebak artinya, lalu buka kartu untuk memeriksa.</p>
    <button className="flashcard-face" aria-expanded={show} onClick={() => setShow(!show)}>
      <b lang="ar" dir="rtl">{word}</b>
      <span>{show ? meaning : 'Lihat arti'}</span>
    </button>
    <div className="flashcard-actions">
      <button className="btn-secondary" disabled={index === 0} onClick={() => move(-1)}>Sebelumnya</button>
      <button className="btn-secondary" aria-label="Dengarkan kosakata" onClick={() => speak(word)}><Volume2 size={18}/></button>
      <button className="btn-primary" disabled={index + 1 === lesson.vocabulary.length} onClick={() => move(1)}>Berikutnya</button>
    </div>
  </section>;
}
