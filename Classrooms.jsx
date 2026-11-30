import React, {useEffect, useState} from 'react';
import {supabase} from './supabase.js';
import {LESSONS} from './content-data.js';

export default function Classrooms({teacher}) {
  const [classes, setClasses] = useState([]);
  const [selected, setSelected] = useState('');
  const [report, setReport] = useState(null);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    supabase.rpc('arabtangga_list_classes').then(({data, error}) => {
      if (!active) return;
      if (error) {
        setError('Daftar kelas belum dapat dimuat.');
        return;
      }
      setClasses(data);
      setSelected(previous => data.some(room => room.id === previous) ? previous : data[0]?.id || '');
    });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    if (!teacher || !selected) return;
    let active = true;
    setReport(null);
    supabase.rpc('arabtangga_class_report', {class_id: selected}).then(({data, error}) => {
      if (!active) return;
      if (error) setError('Rekap kelas belum dapat dimuat.');
      else setReport({classId: selected, students: data});
    });
    return () => { active = false; };
  }, [teacher, selected, revision]);

  const submit = async event => {
    event.preventDefault();
    if (busy || !input.trim()) return;
    setBusy(true);
    setError('');
    const {data, error} = teacher
      ? await supabase.rpc('arabtangga_create_class', {class_name: input.trim()})
      : await supabase.rpc('arabtangga_join_class', {code: input.trim()});
    setBusy(false);
    if (error) {
      setError(teacher ? 'Kelas belum berhasil dibuat.' : 'Gagal bergabung. Periksa kode kelas dari gurumu.');
      return;
    }
    setInput('');
    setSelected(data);
    setRevision(value => value + 1);
  };

  const room = classes.find(item => item.id === selected);
  const students = report?.classId === selected ? report.students : null;
  return <section className="dashboard-panel auth-panel">
    <h2>{teacher ? 'Rekap siswa per kelas' : 'Kelas saya'}</h2>
    <form onSubmit={submit}>
      <label htmlFor="class-input">{teacher ? 'Nama kelas' : 'Kode kelas dari guru'}</label>
      <input id="class-input" className="auth-input" value={input}
        onChange={event => setInput(event.target.value)} required maxLength={teacher ? 60 : 32}
        placeholder={teacher ? 'Contoh VII A' : 'Tempel kode kelas'} />
      <button className="btn-primary" disabled={busy}>{teacher ? 'Buat kelas' : 'Gabung kelas'}</button>
    </form>
    {!teacher && <p className="muted-copy">Bergabung akan membagikan nama, waktu masuk terakhir, dan progres latihan akunmu kepada guru kelas.</p>}
    {error && <p role="alert">{error}</p>}
    {!teacher && classes.length > 0 && <ul>{classes.map(item => <li key={item.id}>{item.name}</li>)}</ul>}
    {teacher && classes.length > 0 && <>
      <label htmlFor="class-select">Pilih kelas</label>
      <select className="auth-input" id="class-select" value={selected}
        onChange={event => {setError(''); setSelected(event.target.value);}}>
        {classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      {room && <>
        <label htmlFor="class-code">Kode untuk dibagikan ke siswa</label>
        <input id="class-code" className="auth-input" readOnly value={room.join_code}
          onFocus={event => event.target.select()} />
        <button className="btn-secondary" onClick={() => {setError(''); setRevision(value => value + 1);}}>
          Muat ulang rekap
        </button>
        {students === null ? !error && <p role="status">Memuat rekap kelas…</p> :
          students.length === 0 ? <p>Belum ada siswa yang bergabung.</p> :
          students.map(student => <div className="activity-row" key={student.student_id}>
            <div>
              <b>{student.display_name}</b>
              <small>{student.last_sign_in_at
                ? 'Masuk terakhir ' + new Date(student.last_sign_in_at).toLocaleString('id-ID')
                : 'Belum tercatat masuk'}</small>
              {student.progress.length ? <ul>{student.progress.map(entry => <li key={entry.lesson_id}>
                {LESSONS.find(lesson => lesson.id === entry.lesson_id)?.subtitle || entry.lesson_id}
                {' · '}{entry.score} poin {' · '}{entry.correct_count} jawaban benar
              </li>)}</ul> : <small>Belum ada skor tersimpan.</small>}
            </div>
          </div>)}
      </>}
    </>}
  </section>;
}
