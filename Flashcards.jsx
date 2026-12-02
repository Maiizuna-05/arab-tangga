import React, {useState} from 'react';
import {Volume2} from 'lucide-react';

export default function Flashcards({lesson, speak}) {
  const [index, setIndex] = useState(0);
  const [word, meaning] = lesson.vocabulary[index];

  function move(offset) {
    setIndex(current => current + offset);
  }

  return <section className="flashcard">
    <h4>Kartu kosakata <span>{index + 1} / {lesson.vocabulary.length}</span></h4>
    <div className="flashcard-face" aria-live="polite" aria-atomic="true">
      <b lang="ar" dir="rtl">{word}</b>
      <span>{meaning}</span>
    </div>
    <div className="flashcard-actions">
      <button className="btn-secondary" disabled={index === 0} onClick={() => move(-1)}>Sebelumnya</button>
      <button className="btn-secondary" aria-label="Dengarkan kosakata" onClick={() => speak(word)}><Volume2 size={18}/></button>
      <button className="btn-primary" disabled={index + 1 === lesson.vocabulary.length} onClick={() => move(1)}>Berikutnya</button>
    </div>
  </section>;
}
