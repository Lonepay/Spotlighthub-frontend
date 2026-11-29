'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export type DocsSection = { id: string; title: string };

/**
 * The docs' table of contents: a sticky list on wide screens, a collapsible
 * one on phones. Highlights the section being read.
 */
export function DocsToc({ sections }: { sections: DocsSection[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-96px 0px -60% 0px' },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  const list = (
    <ol className="space-y-1 text-sm">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            onClick={() => setOpen(false)}
            className={`flex gap-2 rounded-lg px-3 py-1.5 transition-colors ${active === s.id ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
          >
            <span className="tabular-nums w-5 shrink-0">{i + 1}.</span>
            <span>{s.title}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <div className="lg:hidden glass rounded-2xl">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full flex items-center justify-between px-4 py-3 font-medium">
          Contents
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && <div className="px-2 pb-3">{list}</div>}
      </div>
      <nav aria-label="Contents" className="hidden lg:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
        <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contents</p>
        {list}
      </nav>
    </>
  );
}
