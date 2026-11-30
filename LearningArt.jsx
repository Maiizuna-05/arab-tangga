import React from 'react';

const topicArt = {
  salam: ['👋', '💬', '🤝', 'mint'],
  kelas: ['📚', '✏️', '📏', 'blue'],
  angka: ['🔢', '🎲', '🧮', 'peach'],
  keluarga: ['🏡', '👪', '💛', 'peach'],
  rumah: ['🏠', '🪟', '🔑', 'mint'],
  makanan: ['🍽️', '🍎', '🥛', 'peach'],
  sekolah: ['🏫', '🎒', '📖', 'blue'],
  waktu: ['⏰', '☀️', '🌙', 'blue'],
  pasar: ['🧺', '🥕', '🍏', 'mint'],
  nahwu: ['✍️', '📖', '🔤', 'blue'],
  'jumlah-ismiyah': ['🧩', '📝', '💬', 'mint'],
  idafah: ['🔗', '📘', '📌', 'peach'],
};

export function CoverArt() {
  return <div className="learning-cover" aria-hidden="true">
    <div className="learning-cover-image" />
    <span className="learning-cover-sparkle">✦</span>
    <span className="learning-cover-sparkle">✦</span>
    <span className="learning-cover-tile">🎲</span>
    <span className="learning-cover-letter learning-cover-letter-alif">ا</span>
    <span className="learning-cover-letter learning-cover-letter-ba">ب</span>
    <span className="learning-cover-letter learning-cover-letter-ta">ت</span>
  </div>;
}

export function TopicArt({lesson}) {
  const [subject, firstDetail, secondDetail, palette] = topicArt[lesson.id] ||
    [lesson.icon, '📖', '✏️', 'mint'];
  return <div className={`topic-art topic-art-${palette}`} role="img" aria-label={`Ilustrasi ${lesson.subtitle}`}>
    <span className="topic-art-caption" aria-hidden="true">{lesson.subtitle}</span>
    <span className="topic-art-orbit" />
    <span className="topic-art-detail topic-art-detail-start">{firstDetail}</span>
    <span className="topic-art-subject">{subject}</span>
    <span className="topic-art-detail topic-art-detail-end">{secondDetail}</span>
  </div>;
}
