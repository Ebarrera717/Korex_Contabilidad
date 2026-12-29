'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Expand, Printer, Search, X } from 'lucide-react';
import { MANUAL_MODULES } from '@/data/manual/modules';
import { lessons } from '@/data/manual/lessons';
import { screens } from '@/data/manual/screens';

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const topics = MANUAL_MODULES.flatMap((group) =>
  group.submodules.map((item) => {
    const lesson = lessons[item.id];
    const screen = screens[lesson.screen];
    const search = normalize(
      [
        group.title,
        item.id,
        item.title,
        item.description,
        screen.name,
        lesson.title,
        ...lesson.steps,
        ...lesson.example,
        ...lesson.faq.flat(),
        ...(item.rules ?? []),
        ...(item.technicalDetails ?? []),
      ].join(' '),
    );
    return { group, item, lesson, screen, search };
  }),
);
type Topic = (typeof topics)[number];
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer';

function Picture({ topic }: { topic: Topic }) {
  const [marks, setMarks] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const { screen, lesson } = topic;
  const picture = (
    <span className="relative block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={'/manual/' + lesson.screen.replaceAll('/', '-') + '.webp'}
        width="1280"
        height="600"
        className="block w-full"
        alt={'Vista de ejemplo de ' + screen.name}
      />
      {marks &&
        screen.marks.map(([x, y, text], i) => (
          <span
            key={text}
            title={text}
            style={{ left: x + '%', top: y + '%' }}
            className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-blue-700 text-xs text-white font-bold ring-2 ring-white shadow"
          >
            {i + 1}
          </span>
        ))}
    </span>
  );
  const legend = (
    <ol className="flex flex-wrap gap-3 text-xs text-slate-700">
      {screen.marks.map(([, , text], i) => (
        <li key={text}>
          <b className="text-blue-700">{i + 1}.</b> {text}
        </li>
      ))}
    </ol>
  );
  const toggle = (
    <button className={secondary} aria-pressed={marks} onClick={() => setMarks(!marks)}>
      {marks ? 'Ocultar' : 'Mostrar'} marcas
    </button>
  );
  return (
    <figure className="overflow-hidden rounded-xl border border-slate-200">
      <button
        className="block w-full cursor-zoom-in"
        aria-label="Ampliar captura"
        onClick={() => dialog.current?.showModal()}
      >
        {picture}
      </button>
      <figcaption className="space-y-3 p-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <span className="text-xs text-slate-500">Vista inicial con datos simulados</span>
          <div className="flex gap-2 print:hidden">
            {toggle}
            <button className={secondary} onClick={() => dialog.current?.showModal()}>
              <Expand size={15} />
              Ampliar
            </button>
          </div>
        </div>
        {legend}
      </figcaption>
      <dialog ref={dialog} className="m-auto w-[95vw] max-w-6xl rounded-2xl p-4 backdrop:bg-slate-950/70">
        <div className="flex flex-wrap items-center justify-end gap-3 mb-3">
          <b className="mr-auto">{screen.name}</b>
          {toggle}
          <button className={secondary} aria-label="Cerrar captura" onClick={() => dialog.current?.close()}>
            <X size={18} />
          </button>
        </div>
        <div className="overflow-auto mb-3">
          <div className="min-w-[850px]">{picture}</div>
        </div>
        {legend}
      </dialog>
    </figure>
  );
}

function Guide({ topic }: { topic: Topic }) {
  const { item, lesson, screen, group } = topic;
  const [done, setDone] = useState<number[]>([]);
  const steps = ['Abre ' + screen.name + ' desde el menú lateral.', ...lesson.steps];
  const related = topics.filter((t) => t !== topic && t.lesson.screen === lesson.screen);
  return (
    <article className="min-w-0 space-y-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-7 text-sm leading-6 text-slate-700 shadow-sm">
      <header>
        <p className="font-bold text-xs text-blue-700">{group.title}</p>
        <h2 className="text-2xl font-bold tracking-tight text-slate-950 mt-2">{lesson.title}</h2>
        <p className="mt-2">
          {screen.name} · {steps.length} pasos
        </p>
      </header>
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900">Paso a paso</h3>
          <span aria-live="polite">
            {done.length} de {steps.length}
          </span>
        </div>
        <progress
          aria-label="Progreso de esta guía"
          value={done.length}
          max={steps.length}
          className="w-full h-2 accent-blue-600"
        />
        {steps.map((step, i) => (
          <label key={step} className="flex gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 size-4 shrink-0 accent-blue-600"
              checked={done.includes(i)}
              onChange={() => setDone((old) => (old.includes(i) ? old.filter((x) => x !== i) : [...old, i]))}
            />
            <span>
              <b>{i + 1}.</b> {step}
            </span>
          </label>
        ))}
      </section>
      <Picture topic={topic} />
      <section className="rounded-xl bg-blue-50 p-4 space-y-2 break-inside-avoid">
        <h3 className="font-bold text-blue-950">Ejemplo práctico</h3>
        <p>{lesson.example[0]}</p>
        <h4 className="font-bold text-blue-950">Cómo verificarlo</h4>
        <p>{lesson.example[1]}</p>
      </section>
      <section>
        <h3 className="font-bold text-base text-slate-900">Preguntas frecuentes</h3>
        {lesson.faq.map(([q, a]) => (
          <details key={q} className="py-2">
            <summary className="cursor-pointer font-semibold text-blue-800">{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      {item.rules?.length ? (
        <section className="rounded-xl bg-amber-50 p-4">
          <h3 className="font-bold text-amber-950">Reglas de operación</h3>
          <ul className="pl-5 list-disc">
            {item.rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {item.technicalDetails?.length ? (
        <details>
          <summary className="cursor-pointer font-bold">Referencia técnica</summary>
          <p>{item.description}</p>
          <ul className="pl-5 list-disc break-words">
            {item.technicalDetails.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {related.length > 0 && (
        <nav className="print:hidden">
          <h3 className="font-bold">En esta pantalla</h3>
          {related.map((t) => (
            <a className="block text-blue-700 hover:underline" key={t.item.id} href={'#' + t.item.id}>
              {t.lesson.title}
            </a>
          ))}
        </nav>
      )}
    </article>
  );
}

export default function ManualPage() {
  const [id, setId] = useState('tablero');
  const [query, setQuery] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function navigate() {
      setId(location.hash.slice(1) || 'tablero');
      setQuery('');
      if (location.hash) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
    }
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  const words = normalize(query.trim()).split(/\s+/);
  const hits = topics.filter((t) => words.every((w) => t.search.includes(w)));
  const current = hits.find((t) => t.item.id === id) ?? (query.trim() ? hits[0] : undefined);
  const index = current ? topics.indexOf(current) : -1;
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <BookOpen className="text-blue-600" size={28} />
        <div className="mr-auto">
          <h1 className="font-bold text-xl text-slate-900">Manual operativo</h1>
          <p className="text-xs text-slate-500">
            {MANUAL_MODULES.length} módulos · {topics.length} guías de Contabilidad
          </p>
        </div>
        <button className={secondary + ' print:hidden'} onClick={() => window.print()}>
          <Printer size={16} />
          Imprimir
        </button>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] print:block">
        <aside className="rounded-2xl border border-slate-200 bg-white p-3 lg:sticky lg:top-20 print:hidden">
          <label className="flex items-center gap-2 p-2 border rounded-xl border-slate-200 focus-within:ring-2 ring-blue-500">
            <Search size={17} />
            <input
              type="search"
              aria-label="Buscar en el manual"
              placeholder="Buscar una guía…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-w-0 outline-none text-sm"
            />
          </label>
          <p className="text-xs px-2 py-3 text-slate-500" aria-live="polite">
            {hits.length} resultados
          </p>
          <nav className="max-h-56 lg:max-h-[calc(100vh-16rem)] overflow-auto">
            {MANUAL_MODULES.map((m) => {
              const list = hits.filter((t) => t.group === m);
              return (
                list.length > 0 && (
                  <details key={m.id} open={!!query.trim() || current?.group === m}>
                    <summary className="cursor-pointer px-2 py-3 font-bold text-sm text-slate-800">
                      {m.title}
                    </summary>
                    {list.map((t) => (
                      <a
                        key={t.item.id}
                        href={'#' + t.item.id}
                        aria-current={t === current ? 'page' : undefined}
                        onClick={() => {
                          setQuery('');
                          setId(t.item.id);
                          panel.current?.scrollIntoView();
                        }}
                        className="block text-sm rounded-lg px-3 py-2 hover:bg-slate-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-700"
                      >
                        {t.lesson.title}
                      </a>
                    ))}
                  </details>
                )
              );
            })}
          </nav>
        </aside>
        <div ref={panel} className="min-w-0 scroll-mt-20">
          {current ? (
            <>
              <Guide key={current.item.id} topic={current} />
              <nav className="flex justify-between gap-2 py-4 print:hidden">
                {index > 0 && (
                  <a className={secondary} href={'#' + topics[index - 1].item.id}>
                    <ChevronLeft size={16} />
                    Anterior
                  </a>
                )}
                {index < topics.length - 1 && (
                  <a className={secondary + ' ml-auto'} href={'#' + topics[index + 1].item.id}>
                    Siguiente
                    <ChevronRight size={16} />
                  </a>
                )}
              </nav>
            </>
          ) : (
            <p>
              {hits.length ? 'Guía no disponible.' : 'Sin coincidencias. Prueba con otro término.'}{' '}
              <a className="text-blue-700" href="#tablero" onClick={() => setQuery('')}>
                Volver al inicio
              </a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
