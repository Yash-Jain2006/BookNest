import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Users, ArrowRight, Bookmark, Sparkles, BookOpen } from 'lucide-react';
import BookCover from './BookCover';

export default function BookCard({ book, onQuickReserve, onQuickWaitlist, isReserving }) {
  const isAvailable = book.available_copies > 0;
  const primaryShelf = book.copies?.[0]?.shelf_location || 'Circulation Stacks';

  return (
    <div 
      className="rounded-3xl overflow-hidden book-card-shadow transition-all duration-300 flex flex-col group hover:-translate-y-1.5"
      style={{
        backgroundColor: '#FAF8F5',
        border: '1px solid rgba(217, 199, 162, 0.7)',
        boxShadow: '0 10px 30px -10px rgba(41, 44, 39, 0.08)'
      }}
    >
      
      {/* 3D Book Cover Container */}
      <div 
        className="relative h-60 overflow-hidden book-spine-depth"
        style={{ backgroundColor: '#102720' }}
      >
        <Link to={`/books/${book.id}`} className="block w-full h-full">
          <BookCover book={book} className="h-full" />
        </Link>

        {/* Bottom Real-time Status Badge */}
        <div className="absolute bottom-3.5 right-4 z-20 pointer-events-none">
          {isAvailable ? (
            <span 
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-md"
              style={{
                backgroundColor: '#193D32',
                color: '#FAF8F5',
                border: '1px solid rgba(217, 199, 162, 0.55)',
                boxShadow: '0 4px 12px rgba(16, 39, 32, 0.35)'
              }}
            >
              <span className="w-2 h-2 rounded-full bg-[#A5B69C] animate-pulse" />
              {book.available_copies} of {book.total_copies} on Shelf
            </span>
          ) : (
            <span 
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-md"
              style={{
                backgroundColor: '#292C27',
                color: '#E5C378',
                border: '1px solid rgba(217, 199, 162, 0.45)'
              }}
            >
              <Clock className="w-3.5 h-3.5 text-[#E5C378]" />
              Checked Out
            </span>
          )}
        </div>
      </div>

      {/* Book Metadata & Editorial Body */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <Link to={`/books/${book.id}`} className="block transition-colors hover:text-[#193D32]">
            <h3 className="font-serif-title font-bold text-[#292C27] text-lg leading-snug line-clamp-2">
              {book.title}
            </h3>
          </Link>
          <p className="text-xs text-[#193D32] font-semibold mt-1">By {book.author}</p>
          <p className="text-[11px] font-mono text-[#8C7A5E] mt-0.5">ISBN: {book.isbn}</p>

          <p className="text-xs text-[#595E55] mt-3 line-clamp-2 leading-relaxed">
            {book.description}
          </p>
        </div>

        {/* Location & Quick Action CTA */}
        <div className="mt-5 pt-4 border-t border-[#D9C7A2]/40">
          
          <div className="flex items-center justify-between text-xs mb-3.5">
            <span className="flex items-center gap-1.5 font-medium truncate max-w-[65%]">
              <MapPin className="w-3.5 h-3.5 text-[#8C7A5E] shrink-0" />
              <span className="truncate text-[#292C27]">{primaryShelf}</span>
            </span>

            {!isAvailable && (
              <span 
                className="flex items-center gap-1 font-semibold text-[11px] px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: '#EFECE3',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.6)'
                }}
              >
                <Users className="w-3 h-3 text-[#8C7A5E]" />
                {book.waitlist_count} queued
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to={`/books/${book.id}`}
              className="py-2.5 px-3 text-xs font-bold rounded-xl transition text-center flex items-center justify-center gap-1 hover:bg-[#EFECE3]"
              style={{
                backgroundColor: '#FAF8F5',
                color: '#292C27',
                border: '1px solid rgba(217, 199, 162, 0.6)'
              }}
            >
              Explore
              <ArrowRight className="w-3 h-3 text-[#8C7A5E]" />
            </Link>

            {isAvailable ? (
              <button
                onClick={() => onQuickReserve(book.id)}
                disabled={isReserving}
                className="py-2.5 px-3 text-xs font-bold rounded-xl transition text-center flex items-center justify-center gap-1.5 hover:opacity-95"
                style={{
                  backgroundColor: '#193D32',
                  color: '#FAF8F5',
                  boxShadow: '0 4px 12px rgba(25, 61, 50, 0.25)'
                }}
              >
                {isReserving ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5 text-[#D9C7A2]" />
                    Reserve (48h)
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() => onQuickWaitlist(book.id)}
                disabled={isReserving}
                className="py-2.5 px-3 text-xs font-bold rounded-xl transition text-center flex items-center justify-center gap-1.5 hover:bg-[#E5DFD3]"
                style={{
                  backgroundColor: '#EFECE3',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              >
                {isReserving ? (
                  <span className="w-3.5 h-3.5 border-2 border-[#292C27]/30 border-t-[#292C27] rounded-full animate-spin" />
                ) : (
                  <>
                    <Users className="w-3.5 h-3.5 text-[#8C7A5E]" />
                    Join Queue
                  </>
                )}
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
