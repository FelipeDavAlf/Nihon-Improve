import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Moon,
  Sun,
  Trash2,
  Upload,
  Vibrate,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { triggerLightTapHaptic } from '../utils/haptics';
import type { ReadingMode } from '../types/curriculum';

const READING_MODES: Array<{ id: ReadingMode; label: string; example: string }> = [
  { id: 'kana_only', label: 'Solo Kana', example: 'わたし' },
  { id: 'kanji_furigana', label: 'Kanji + Furigana', example: '私 (わたし)' },
  { id: 'kanji_only', label: 'Solo Kanji', example: '私' },
];

export const SettingsTab: React.FC = () => {
  const {
    progress,
    updateSettings,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useProgress();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteJsonText, setPasteJsonText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [copied, setCopied] = useState(false);

  const isDark = progress.settings.theme === 'dark';

  const handleDownloadBackup = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nihongo-improve-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'success',
      text: 'Progreso exportado como archivo JSON.',
    });
  };

  const handleCopyBackup = async () => {
    try {
      await navigator.clipboard.writeText(exportProgressJson());
      setCopied(true);
      setStatusMessage({
        type: 'success',
        text: 'JSON copiado al portapapeles.',
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'No se pudo copiar al portapapeles en este dispositivo.',
      });
    }
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importProgressJson(content);
      if (result.ok) {
        setStatusMessage({
          type: 'success',
          text: 'Progreso importado correctamente.',
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: result.error ?? 'Error al importar el archivo.',
        });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handlePasteImport = () => {
    const result = importProgressJson(pasteJsonText);
    if (result.ok) {
      setShowPasteModal(false);
      setPasteJsonText('');
      setStatusMessage({
        type: 'success',
        text: 'Progreso importado correctamente.',
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: result.error ?? 'El texto pegado no es un JSON válido.',
      });
    }
  };

  const handleResetConfirm = () => {
    resetProgress();
    setConfirmReset(false);
    setStatusMessage({
      type: 'success',
      text: 'Tu progreso fue reiniciado desde cero.',
    });
  };

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-8 pt-2">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Ajustes</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Personaliza tu experiencia de estudio 100% offline.
        </p>
      </div>

      {statusMessage ? (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {statusMessage.text}
        </div>
      ) : null}

      {/* Appearance */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Apariencia
        </h2>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-amber-400">
              {isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Modo oscuro
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isDark ? 'Activado (recomendado)' : 'Modo claro activado'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              isDark ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                isDark ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-emerald-400">
              <Vibrate className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Vibración táctil
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Feedback al acertar, fallar o seleccionar
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={progress.settings.hapticsEnabled}
            onClick={() => {
              const nextValue = !progress.settings.hapticsEnabled;
              updateSettings({ hapticsEnabled: nextValue });
              if (nextValue) {
                void triggerLightTapHaptic(true);
              }
            }}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              progress.settings.hapticsEnabled
                ? 'bg-emerald-500'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                progress.settings.hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Reading preferences */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Lectura de japonés
        </h2>

        <div className="space-y-2">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Modo de lectura</p>
          <div className="grid grid-cols-1 gap-2">
            {READING_MODES.map((mode) => {
              const active = progress.settings.readingMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => updateSettings({ readingMode: mode.id })}
                  className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300'
                  }`}
                >
                  <span className="text-sm font-bold">{mode.label}</span>
                  <span className="font-jp text-sm font-semibold opacity-80">
                    {mode.example}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="pr-3">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Mostrar romaji por defecto
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Si está desactivado, podrás revelarlo temporalmente con el botón «Pista».
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={progress.settings.showRomajiByDefault}
            onClick={() =>
              updateSettings({
                showRomajiByDefault: !progress.settings.showRomajiByDefault,
              })
            }
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              progress.settings.showRomajiByDefault ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                progress.settings.showRomajiByDefault ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Data & Backup */}
      <section className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Copia de seguridad (JSON)
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-bold text-slate-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={handleCopyBackup}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-bold text-slate-700 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copiado' : 'Copiar JSON'}
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileImport}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-500/15 px-3 py-3 text-xs font-bold text-sky-600 active:scale-95 dark:text-sky-400"
          >
            <Upload className="h-4 w-4" />
            Importar archivo
          </button>

          <button
            type="button"
            onClick={() => setShowPasteModal(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sky-500/15 px-3 py-3 text-xs font-bold text-sky-600 active:scale-95 dark:text-sky-400"
          >
            <Upload className="h-4 w-4" />
            Pegar JSON
          </button>
        </div>

        <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-xs font-bold text-rose-600 active:scale-[0.98] dark:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
            Reiniciar progreso
          </button>
        </div>
      </section>

      <p className="text-center text-[11px] text-slate-400">
        Nihongo Improve v0.1 · 100% Offline
      </p>

      {/* Paste JSON modal */}
      {showPasteModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setShowPasteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Importar progreso desde JSON
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pega aquí el contenido JSON exportado anteriormente.
            </p>
            <textarea
              value={pasteJsonText}
              onChange={(e) => setPasteJsonText(e.target.value)}
              rows={6}
              placeholder='{"totalXp": 120, ...}'
              className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="flex-1 rounded-2xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handlePasteImport}
                className="flex-1 rounded-2xl bg-emerald-500 py-2.5 text-sm font-bold text-white"
              >
                Importar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirm Reset Modal */}
      {confirmReset ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setConfirmReset(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              ¿Reiniciar todo tu progreso?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Se borrarán tu racha diaria, tus XP acumulados y tu historial de repaso. Esta acción
              no se puede deshacer.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-2xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleResetConfirm}
                className="flex-1 rounded-2xl bg-rose-500 py-2.5 text-sm font-bold text-white"
              >
                Sí, reiniciar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
