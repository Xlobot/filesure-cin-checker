import { useRef, useState } from 'react';
import { ClipboardPaste, FileUp, X } from 'lucide-react';
import { generateBulkSample, SAMPLE_PRESETS } from '../data/sampleDatasets';

interface InputPanelProps {
  value: string;
  onChange: (next: string, resetFilters?: boolean) => void;
  onCheckNow: () => void;
  lineCount: number;
  blankCount: number;
}

export function InputPanel({
  value,
  onChange,
  onCheckNow,
  lineCount,
  blankCount,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [inputNotice, setInputNotice] = useState<string | null>(null);

  const nonEmptyCount = Math.max(0, lineCount - blankCount);

  const handlePasteClipboard = async () => {
    setInputNotice(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(value.trim() ? `${value.replace(/\s+$/, '')}\n${text}` : text);
      }
    } catch {
      setInputNotice('Clipboard access blocked. Press Ctrl+V or ⌘+V directly inside the text box.');
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const isTextFile =
      file.type.startsWith('text/') ||
      /\.(txt|csv)$/i.test(file.name);
    if (!isTextFile) {
      setInputNotice('Unsupported file type. Please upload a plain-text .txt or .csv file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setInputNotice('File exceeds 5 MB. Please upload a smaller .txt or .csv list.');
      return;
    }
    setInputNotice(null);
    try {
      const text = await file.text();
      if (text.includes('\u0000')) {
        setInputNotice('This file appears to be binary, not plain text. Please upload a .txt or .csv list.');
        return;
      }
      onChange(text, true);
    } catch {
      setInputNotice('Could not read that file. Please try copying and pasting its contents directly.');
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) {
          return;
        }
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        void handleFile(e.dataTransfer.files?.[0]);
      }}
      className="space-y-3"
    >
      <div
        className={`relative border transition-colors ${
          isDragging
            ? 'border-[#0B3D91] bg-[#F5F8FF]'
            : 'border-[#C9C7BD] bg-white focus-within:border-[#0B3D91]'
        } rounded-[6px]`}
      >
        {/* Minimal top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E3DC] px-4 py-2">
          <label
            htmlFor="identifier-input"
            className="text-[12px] font-medium text-[#4A4A44]"
          >
            One CIN or LLPIN per line
          </label>

          <div className="flex items-center gap-4 text-[12px] font-medium text-[#4A4A44]">
            <button
              type="button"
              onClick={() => void handlePasteClipboard()}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#141413] cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-[#6E6D66]" />
              <span>Paste</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#141413] cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5 text-[#6E6D66]" />
              <span className="hidden sm:inline">Upload .txt / .csv</span>
              <span className="sm:hidden">Upload</span>
            </button>
            <input
              ref={fileInputRef}
              id="identifier-file-upload"
              name="identifierFile"
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              className="sr-only"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            {value.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setInputNotice(null);
                  onChange('');
                }}
                className="inline-flex items-center gap-1 text-[#6E6D66] transition-colors hover:text-[#B91C1C] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Textarea */}
        <textarea
          id="identifier-input"
          name="identifiers"
          value={value}
          onChange={(e) => {
            setInputNotice(null);
            onChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              onCheckNow();
            }
          }}
          placeholder={`L17110MH1973PLC019786\nU74999MH2020OPC123456\nAAB-1234`}
          rows={7}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="characters"
          className="thin-scrollbar block min-h-[168px] max-h-[360px] w-full resize-none bg-transparent px-4 py-3.5 font-mono-tabular text-[14.5px] leading-7 text-[#141413] placeholder:text-[#A6A49A] focus:outline-none sm:px-5 overflow-y-auto"
        />

        {isDragging && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#F5F8FF]/95 text-[14px] font-medium text-[#0B3D91]">
            Drop .txt or .csv file to check
          </div>
        )}
      </div>

      {inputNotice && (
        <p className="text-[12.5px] text-[#92400E]">{inputNotice}</p>
      )}

      {/* Action & quiet inline samples row */}
      <div className="flex flex-col gap-3 pt-0.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
          <span className="text-[#6E6D66]">Load sample:</span>
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setInputNotice(null);
                onChange(preset.lines.join('\n'), true);
              }}
              title={preset.description}
              className="font-medium text-[#141413] underline decoration-[#C9C7BD] underline-offset-4 transition-colors hover:text-[#0B3D91] hover:decoration-[#0B3D91] cursor-pointer"
            >
              {preset.id === 'mixed'
                ? 'Mixed batch'
                : preset.id === 'tricky'
                  ? 'Edge cases'
                  : 'Listed companies'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setInputNotice(null);
              onChange(generateBulkSample(500), true);
            }}
            className="font-medium text-[#141413] underline decoration-[#C9C7BD] underline-offset-4 transition-colors hover:text-[#0B3D91] hover:decoration-[#0B3D91] cursor-pointer"
          >
            500 rows
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
          {nonEmptyCount > 0 && (
            <span className="font-mono-tabular text-[12px] text-[#6E6D66]">
              {nonEmptyCount.toLocaleString()} {nonEmptyCount === 1 ? 'line' : 'lines'}
              {blankCount > 0 ? ` (${blankCount} blank skipped)` : ''}
            </span>
          )}
          <button
            type="button"
            onClick={onCheckNow}
            disabled={nonEmptyCount === 0}
            className="w-full rounded-[5px] bg-[#0B3D91] px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-[#082E6E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3D91] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#E8E7E1] disabled:text-[#6E6D66] sm:w-auto cursor-pointer"
          >
            Check identifiers
          </button>
        </div>
      </div>
    </div>
  );
}
