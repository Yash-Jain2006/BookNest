import React, { useState } from 'react';
import { BookOpen, Layers, Sparkles, Terminal, Cpu, Database, Code2 } from 'lucide-react';

export default function BookCover({ book, className = '', isDetailed = false }) {
  const [hasError, setHasError] = useState(false);

  // Derive theme styling based on subject and title
  const getCoverTheme = (subject = '', title = '') => {
    const s = subject.toLowerCase();
    const t = title.toLowerCase();

    if (s.includes('computer') || t.includes('algorithm') || t.includes('clean')) {
      return {
        bg: 'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900',
        border: 'border-indigo-800/40',
        accent: 'text-cyan-300',
        accentBg: 'bg-cyan-500/10 border-cyan-400/20',
        lineColor: 'border-cyan-400/30',
        Icon: Cpu,
        glyph: 'λ'
      };
    }
    if (s.includes('system') || t.includes('data') || t.includes('design')) {
      return {
        bg: 'bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950',
        border: 'border-amber-900/40',
        accent: 'text-amber-300',
        accentBg: 'bg-amber-500/10 border-amber-400/20',
        lineColor: 'border-amber-400/30',
        Icon: Database,
        glyph: '⬡'
      };
    }
    if (s.includes('program') || t.includes('java') || t.includes('c ')) {
      return {
        bg: 'bg-gradient-to-br from-emerald-950 via-slate-950 to-teal-950',
        border: 'border-emerald-800/40',
        accent: 'text-emerald-300',
        accentBg: 'bg-emerald-500/10 border-emerald-400/20',
        lineColor: 'border-emerald-400/30',
        Icon: Code2,
        glyph: '{;}'
      };
    }

    return {
      bg: 'bg-gradient-to-br from-slate-950 via-library-950 to-slate-900',
      border: 'border-library-800/40',
      accent: 'text-amber-300',
      accentBg: 'bg-amber-500/10 border-amber-400/20',
      lineColor: 'border-amber-400/30',
      Icon: BookOpen,
      glyph: '§'
    };
  };

  const theme = getCoverTheme(book?.subject, book?.title);
  const Icon = theme.Icon;

  // If book has an image and it hasn't failed, render it with fallback listener
  if (book?.cover_image_url && !hasError) {
    return (
      <div className={`relative overflow-hidden w-full h-full bg-slate-900 ${className}`}>
        <img
          src={book.cover_image_url}
          alt={book.title || 'Book Cover'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          onError={() => setHasError(true)}
        />
        {/* Subtle Depth Shadow */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/40 via-black/10 to-transparent pointer-events-none" />
      </div>
    );
  }

  // Fallback: Editorial 3D Typographic Textbook Jacket
  return (
    <div className={`relative w-full h-full ${theme.bg} text-white p-5 flex flex-col justify-between overflow-hidden select-none border ${theme.border} ${className}`}>
      
      {/* 3D Spine Lighting Crease on Left Edge */}
      <div className="absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/60 via-black/20 to-transparent z-10" />
      <div className="absolute inset-y-0 left-3.5 w-[1px] bg-white/10 z-10" />

      {/* Background Architectural Watermark / Geometry */}
      <div className="absolute -right-4 -bottom-4 text-white/[0.04] text-8xl font-serif font-black select-none pointer-events-none">
        {theme.glyph}
      </div>
      <div className="absolute top-0 right-0 w-40 h-40 bg-white/[0.03] rounded-full blur-xl pointer-events-none" />

      {/* Top Banner: Subject & Seal */}
      <div className="relative z-10 pl-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full border ${theme.accentBg} ${theme.accent}`}>
            {book?.subject || 'Reference'}
          </span>
          <Icon className="w-4 h-4 text-white/40" />
        </div>

        {book?.edition && (
          <span className="inline-block mt-2 text-[9px] font-mono tracking-wider uppercase text-slate-400">
            {book.edition}
          </span>
        )}
      </div>

      {/* Center: Bold Editorial Title & Author */}
      <div className="relative z-10 pl-2 my-auto py-2">
        <h3 className={`font-serif-title font-bold text-white tracking-tight leading-snug drop-shadow-md ${
          isDetailed ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg line-clamp-3'
        }`}>
          {book?.title || 'Library Title'}
        </h3>

        <div className={`mt-2.5 pt-2 border-t ${theme.lineColor} max-w-[85%]`}>
          <p className="text-xs font-semibold text-slate-300 tracking-wide">
            {book?.author || 'Academic Author'}
          </p>
        </div>
      </div>

      {/* Bottom Bar: Publisher Seal & Simulated Barcode */}
      <div className="relative z-10 pl-2 pt-2 border-t border-white/10 flex items-end justify-between">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            BookNest Academic
          </p>
          <p className="text-[8px] font-mono text-slate-500">
            {book?.isbn || 'ISBN-978-0-LOCAL'}
          </p>
        </div>

        {/* Crisp CSS Barcode Motif */}
        <div className="flex items-end gap-[1.5px] h-4 opacity-40">
          <span className="w-[1.5px] h-full bg-white" />
          <span className="w-[3px] h-full bg-white" />
          <span className="w-[1px] h-full bg-white" />
          <span className="w-[2px] h-full bg-white" />
          <span className="w-[4px] h-full bg-white" />
          <span className="w-[1.5px] h-full bg-white" />
          <span className="w-[3px] h-full bg-white" />
          <span className="w-[1px] h-full bg-white" />
        </div>
      </div>
    </div>
  );
}
