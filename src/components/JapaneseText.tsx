import React from 'react';
import type { ReadingMode } from '../types/curriculum';

interface JapaneseTextProps {
  kana: string;
  kanji?: string;
  romaji?: string;
  readingMode: ReadingMode;
  showRomaji?: boolean;
  className?: string;
  romajiClassName?: string;
}

export const JapaneseText: React.FC<JapaneseTextProps> = ({
  kana,
  kanji,
  romaji,
  readingMode,
  showRomaji = false,
  className = '',
  romajiClassName = 'text-xs text-slate-400 dark:text-slate-400 mt-0.5 block',
}) => {
  const renderPrimary = () => {
    if (!kanji || readingMode === 'kana_only') {
      return <span className={`font-jp ${className}`}>{kana}</span>;
    }

    if (readingMode === 'kanji_only') {
      return <span className={`font-jp ${className}`}>{kanji}</span>;
    }

    // kanji_furigana
    return (
      <ruby className={`font-jp ${className}`}>
        {kanji}
        <rp>(</rp>
        <rt className="text-[0.55em] font-normal text-emerald-600 dark:text-emerald-400">
          {kana}
        </rt>
        <rp>)</rp>
      </ruby>
    );
  };

  return (
    <span className="inline-flex flex-col items-center">
      {renderPrimary()}
      {showRomaji && romaji ? (
        <span className={romajiClassName}>{romaji}</span>
      ) : null}
    </span>
  );
};
