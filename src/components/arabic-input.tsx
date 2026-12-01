import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Delete, Keyboard } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { arabicDesktopRows, arabicMobileRows, arabicMarks, editArabicText } from '@/lib/arabic-input';

type Props = Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'lang' | 'dir'> & {
  value: string;
  onValueChange: (value: string) => void;
};

export function ArabicInput({ value, onValueChange, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const keyboardId = useId();
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef({ start: value.length, end: value.length });
  const pendingCursor = useRef<number | null>(null);
  function rememberSelection() {
    if (input.current) selection.current = { start: input.current.selectionStart ?? value.length, end: input.current.selectionEnd ?? value.length };
  }
  useLayoutEffect(() => {
    if (pendingCursor.current === null || !input.current) return;
    input.current.focus({ preventScroll: true });
    input.current.setSelectionRange(pendingCursor.current, pendingCursor.current);
    pendingCursor.current = null;
  }, [value]);
  function edit(text: string | null) {
    const next = editArabicText(value, selection.current.start, selection.current.end, text);
    pendingCursor.current = next.cursor;
    onValueChange(next.value);
    input.current?.focus({ preventScroll: true });
    input.current?.setSelectionRange(next.cursor, next.cursor);
    selection.current = { start: next.cursor, end: next.cursor };
    if (next.value === value) pendingCursor.current = null;
  }
  const rows = (layout: string[][]) => layout.map((row, index) => <div className="arabic-key-row" key={index}>
    {row.map(letter => <button type="button" className="arabic-key" key={letter} onPointerDown={event => event.preventDefault()} onClick={() => edit(letter)} lang="ar" dir="rtl" aria-label={letter}>{letter}</button>)}
  </div>);
  return <div className="arabic-input" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault(); event.stopPropagation(); setOpen(false); input.current?.focus();
    }
  }}>
    <div className="arabic-input-line">
      <Input {...props} ref={input} value={value} lang="ar" dir="rtl" onChange={event => { rememberSelection(); onValueChange(event.target.value); }} onSelect={rememberSelection} onBlur={rememberSelection}/>
      <Button type="button" variant="outline" size="icon" className="arabic-keyboard-toggle" aria-label={open ? 'Скрыть арабскую клавиатуру' : 'Открыть арабскую клавиатуру'} aria-expanded={open} aria-controls={open ? keyboardId : undefined} onPointerDown={event => event.preventDefault()} onClick={() => setOpen(current => !current)}><Keyboard aria-hidden="true"/></Button>
    </div>
    {open && <div id={keyboardId} className="arabic-keyboard" role="group" aria-label="Арабская клавиатура" dir="ltr">
      <div className="arabic-key-row arabic-marks">{arabicMarks.map(mark => <button type="button" className="arabic-key" key={mark.text} aria-label={mark.label} title={mark.label} onPointerDown={event => event.preventDefault()} onClick={() => edit(mark.text)} lang="ar"><span aria-hidden="true">◌{mark.text}</span></button>)}</div>
      <div className="arabic-desktop-keys">{rows(arabicDesktopRows)}</div>
      <div className="arabic-mobile-keys">{rows(arabicMobileRows)}</div>
      <div className="arabic-key-row arabic-specials">
        <button type="button" className="arabic-key arabic-space" aria-label="Пробел" onPointerDown={event => event.preventDefault()} onClick={() => edit(' ')}>Пробел</button>
        <button type="button" className="arabic-key arabic-delete" aria-label="Удалить символ перед курсором" onPointerDown={event => event.preventDefault()} onClick={() => edit(null)}><Delete aria-hidden="true"/><span>Удалить</span></button>
      </div>
    </div>}
  </div>;
}
