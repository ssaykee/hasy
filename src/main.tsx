import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { FormEvent, ReactNode } from 'react';
import { editMixedWord, languageLabel, progress, putWord, rateWord, removeWord } from './data';
import { loadData, migrateStorage, saveData } from './storage';
import type { AnyWord, AppData, Word, WordSet } from './data';
import { clearSession, restoreSession, saveSession } from './auth';
import type { AuthSession } from './auth';
import '@fontsource/nunito-sans/400.css';
import '@fontsource/nunito-sans/600.css';
import '@fontsource/nunito-sans/700.css';
import '@fontsource/nunito-sans/cyrillic-400.css';
import '@fontsource/nunito-sans/cyrillic-600.css';
import '@fontsource/nunito-sans/cyrillic-700.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/600.css';
import { Button } from '@/components/ui/button';
import { NavigationButton } from '@/components/ui/navigation-button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Progress as ProgressBar } from '@/components/ui/progress';
import { Alert } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from '@/components/ui/alert-dialog';
import { BookOpen, CircleCheck, Layers3, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { observeCollectionReveal } from '@/lib/collection-reveal';
import { HomepageBackground } from '@/components/homepage-background';
import { HomepageLily } from '@/components/homepage-lily';
import { ProfileMenu } from '@/components/profile-menu';
import { ArabicInput } from '@/components/arabic-input';
import './style.css';

type Screen = 'sets' | 'set' | 'training' | 'result';
type Editor = { kind: 'set'; id?: string } | { kind: 'word'; id?: string };
function AuthGate() {
  const [initial] = useState(restoreSession);
  const [user, setUser] = useState<AuthSession | null>(initial.session);
  const [name, setName] = useState('');
  const [error, setError] = useState(initial.error);
  const [nameError, setNameError] = useState('');
  function login(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) { setNameError('Введите имя пользователя.'); return; }
    setNameError('');
    let next: AuthSession;
    try { next = saveSession(name); }
    catch { setError('Не удалось сохранить вход. Проверьте доступ к хранилищу браузера и повторите попытку.'); return; }
    setError(''); setName(''); setUser(next);
  }
  function logout() {
    try { clearSession(); }
    catch { setError('Не удалось выйти: хранилище браузера недоступно. Повторите попытку.'); return; }
    setUser(null); setName(''); setNameError(''); setError('');
  }
  if (user) return <App user={user} onLogout={logout} authError={error}/>;
  return <div className="login-screen"><HomepageBackground/><main className="login-page"><div className="login-scene">
    <img className="collection-logo login-logo" src={`${import.meta.env.BASE_URL}hasy-logo.png`} alt="Hasy" width="2172" height="724"/>
    <span className="hero-art hero-cat-frame login-cat" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}hasy-cat.png`} alt="" width="1774" height="887"/></span>
    <span className="hero-art hero-lily-frame login-lily" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}hasy-lily.png`} alt="" width="1536" height="1024"/></span>
    <Card className="panel login-card">
    <h1>Добро пожаловать!</h1>
    <p className="muted login-caption">Твои слова ждут тебя. Как тебя зовут?</p>
    {error && <Alert variant="destructive" role="alert" className="error">{error}</Alert>}
    <form noValidate onSubmit={login}>
      <Label htmlFor="username">Имя пользователя</Label>
      <Input autoFocus id="username" autoComplete="username" value={name} onChange={event => setName(event.target.value)} aria-invalid={!!nameError} aria-describedby={nameError ? 'username-error' : undefined}/>
      {nameError && <p id="username-error" className="field-error" role="alert">{nameError}</p>}
      <Button type="submit" className="login-submit">Войти</Button>
    </form>
  </Card></div></main><footer>Hasy · Учитесь в своём темпе</footer></div>;
}

function App({ user, onLogout, authError }: { user: AuthSession; onLogout: () => void; authError: string }) {
  const [initial] = useState(loadData);
  const [confirmation, setConfirmation] = useState<{ title: string; action: string; message: ReactNode; resolve: (value: boolean) => void } | null>(null);
  function confirm(title: string, action: string, message: ReactNode): Promise<boolean> {
    return new Promise(resolve => setConfirmation({ title, action, message, resolve }));
  }
  function finishConfirm(value: boolean) { confirmation?.resolve(value); setConfirmation(null); }
  const [data, setData] = useState(initial.data);
  const [problem, setProblem] = useState(initial.problem);
  const [error, setError] = useState(initial.error);
  const [screen, setScreen] = useState<Screen>('sets');
  const [selected, setSelected] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [session, setSession] = useState<AnyWord[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [scores, setScores] = useState({ known: 0, repeat: 0 });
  const rating = useRef(false);
  const set = data.sets.find(s => s.id === selected);
  const collectionRef = useRef<HTMLDivElement>(null);
  const revealedCollectionItems = useRef(new Set<string>());
  useEffect(() => {
    if (screen !== 'sets' || problem || !collectionRef.current) return;
    return observeCollectionReveal(collectionRef.current, revealedCollectionItems.current);
  }, [screen, problem, data.sets]);
  const collectionStats = data.sets.reduce((totals, item) => ({
    words: totals.words + item.words.length,
    known: totals.known + progress(item).known,
  }), { words: 0, known: 0 });

  function save(next: AppData) {
    if (problem) return false;
    try { saveData(next); }
    catch { setError('Не удалось сохранить изменения. Возможно, хранилище переполнено или недоступно. Изменения не применены; повторите действие после устранения причины.'); return false; }
    setData(next); setError(''); return true;
  }
  function updateSet(next: WordSet) { return save({ ...data, sets: data.sets.map(s => s.id === next.id ? next : s) }); }
  function start() {
    if (!set?.words.length) return;
    setSession(set.words.map(w => ({ ...w }))); setIndex(0); setScores({ known: 0, repeat: 0 }); setRevealed(false); rating.current = false; setScreen('training');
  }
  function rate(status: 'known' | 'repeat') {
    if (!set || !revealed || rating.current) return;
    rating.current = true;
    if (!updateSet(rateWord(set, session[index].id, status))) { rating.current = false; return; }
    setScores(prev => ({ ...prev, [status]: prev[status] + 1 })); setRevealed(false);
    if (index + 1 === session.length) setScreen('result'); else setIndex(index + 1);
  }
  function reloadData(migrate = false) {
    const next = migrate ? migrateStorage() : loadData();
    setData(next.data); setProblem(next.problem); setError(next.error);
  }
  return <>
    {((screen !== 'set' && screen !== 'training') || problem) && <ProfileMenu name={user.name} onLogout={onLogout}/>}
    {(screen === 'result' || problem) && <div className="header-inner"><img className="brand-logo" src={`${import.meta.env.BASE_URL}hasy-logo.png`} alt="Hasy" width="2172" height="724"/></div>}
    <HomepageBackground animated={screen === 'sets' && !problem}/>
    <main className={!problem ? screen === 'sets' ? 'collection-page' : screen === 'set' || screen === 'training' ? 'set-page' : undefined : undefined}>
      {authError && <Alert variant="destructive" role="alert" className="error">{authError}</Alert>}
      {error && <Alert variant="destructive" role="alert" className="error">{error}</Alert>}
      {problem ? <section className="panel"><h1>{problem === 'migration' ? 'Переход к новой версии данных' : 'Не удалось открыть данные'}</h1>
        {problem === 'migration' && <><p>Найдено наборов в прежней коллекции: {data.sets.length}. Для продолжения перенесите её в v2. Исходные данные останутся без изменений; до успешного переноса редактирование недоступно.</p>
        <ul>{data.sets.map(item => <li key={item.id}>{item.title} · {languageLabel[item.language]} · {wordCountLabel(item.words.length)} · {progress(item).percent}%</li>)}</ul>
        <Button onClick={() => reloadData(true)}>Перенести данные в v2</Button></>}
        <Button variant="secondary" className="mt-3" onClick={() => reloadData()}>Повторить загрузку</Button>
      </section> : <>
      {screen === 'sets' && <>
        <section className="collection-hero" aria-labelledby="collection-title">
          <span className="hero-art hero-cat-frame home-interactive-cat" aria-hidden="true"><img className="home-cat-sleeping" src={`${import.meta.env.BASE_URL}hasy-cat.png`} alt="" width="1774" height="887"/><img className="home-cat-awake" src={`${import.meta.env.BASE_URL}hasy-cat-awake.png`} alt="" width="1774" height="887"/></span>
          <HomepageLily/>
          <h1 id="collection-title"><img className="collection-logo" src={`${import.meta.env.BASE_URL}hasy-logo.png`} alt="Hasy" width="2172" height="724"/></h1>
          <p className="collection-description">Карточки для изучения иностранных слов</p>
          <Button className="min-h-12 rounded-[16px] px-6 text-base" onClick={() => setEditor({ kind: 'set' })}><Plus aria-hidden="true"/>Создать набор</Button>
        </section>
        <dl className="collection-stats" aria-label="Статистика коллекции">
          <div className="collection-stat"><dt><Layers3 aria-hidden="true"/><span>Наборы</span></dt><dd>{data.sets.length}</dd></div>
          <div className="collection-stat"><dt><BookOpen aria-hidden="true"/><span>Всего слов</span></dt><dd>{collectionStats.words}</dd></div>
          <div className="collection-stat"><dt><CircleCheck aria-hidden="true"/><span>Выучено</span></dt><dd>{collectionStats.known}</dd></div>
        </dl>
        <div className="collection-list-heading"><h2>Мои наборы</h2></div>
        {!data.sets.length ? <section className="panel empty"><h2>Здесь появятся ваши слова</h2><p>Создайте первый тематический набор.</p></section> : <div className="sets" ref={collectionRef}>{data.sets.map(s => <Card className="panel deck-card" data-reveal-key={`deck:${s.id}`} data-language={s.language} key={s.id}>
          <div className="deck-summary">
            <h2><bdi dir="auto">{s.title}</bdi></h2>
            <Badge data-language={s.language} className="deck-language language-tag rounded-full bg-language-badge px-3 text-language-badge-foreground">{languageLabel[s.language]}</Badge>
            <p className="deck-word-count">{wordCountLabel(s.words.length)}</p>
          </div>
          <div className="deck-details">
            <Progress set={s}/>
            <div className="deck-actions">
              <Button className="rounded-[16px]" onClick={() => { setSelected(s.id); setScreen('set'); }}>Открыть</Button>
              <Button variant="outline" className="deck-rename rounded-[16px]" onClick={() => setEditor({ kind: 'set', id: s.id })}><Pencil aria-hidden="true"/>Переименовать</Button>
              <Button variant="destructive" size="icon" aria-label={`Удалить набор «${s.title}»`} title="Удалить набор" onClick={async () => { if (await confirm('Удалить набор?', 'Удалить набор', <>Удалить набор «<bdi dir="auto">{s.title}</bdi>», все его слова и прогресс?</>)) save({ ...data, sets: data.sets.filter(x => x.id !== s.id) }); }}><Trash2 aria-hidden="true"/></Button>
            </div>
          </div>
        </Card>)}</div>}
      </>}
      {screen === 'set' && set && <>
        <nav className="set-nav" aria-label="Навигация набора">
          <NavigationButton className="mb-0 px-2 py-2 text-xs sm:px-4 sm:py-3 sm:text-sm" onClick={() => setScreen('sets')}>Все наборы</NavigationButton>
          <img className="set-nav-logo" src={`${import.meta.env.BASE_URL}hasy-logo.png`} alt="Hasy" width="2172" height="724"/>
          <ProfileMenu name={user.name} onLogout={onLogout}/>
        </nav>
        <section className="panel set-overview" aria-labelledby="set-title">
          <div className="set-title-line"><h1 id="set-title"><bdi dir="auto">{set.title}</bdi></h1><Badge data-language={set.language} className="language-tag rounded-full bg-language-badge px-3 text-language-badge-foreground">{languageLabel[set.language]}</Badge></div>
          <p className="muted set-word-count">{wordCountLabel(set.words.length)}</p>
          <div className="actions set-actions"><Button disabled={!set.words.length} onClick={start}>Начать тренировку</Button><Button variant="secondary" onClick={() => setEditor({ kind: 'word' })}>Добавить слово</Button></div>
          <div className="set-progress"><Progress set={set}/></div>
        </section>
        <h2 className="set-words-title">Слова</h2>
        {!set.words.length ? <section className="panel empty"><h2>Добавьте первое слово</h2><p>{set.language === 'mixed' ? 'Укажите русский, английский и арабский варианты. Затем можно начать тренировку.' : 'Укажите слово и его перевод на русский. Затем можно начать тренировку.'}</p></section> : <div className="words">{set.words.map(w => <Card key={w.id} className="panel word-row"><div className="word-body"><div className="word-content"><h2 lang={'ru' in w ? 'ru' : set.language} dir={!('ru' in w) && set.language === 'ar' ? 'rtl' : 'ltr'}>{'ru' in w ? w.ru : w.term}</h2><WordTranslations word={w}/></div><Badge variant={w.status} className="status">{({ new: 'Новое', known: 'Выучено', repeat: 'Повторить' })[w.status]}</Badge></div><div className="actions word-actions"><Button variant="secondary" className="px-4 py-2" onClick={() => setEditor({ kind: 'word', id: w.id })}>Изменить</Button><Button variant="destructive" className="px-4 py-2" onClick={async () => { if (await confirm('Удалить слово?', 'Удалить слово', <>Удалить слово «<bdi lang={'ru' in w ? 'ru' : set.language} dir={!('ru' in w) && set.language === 'ar' ? 'rtl' : 'ltr'}>{'ru' in w ? w.ru : w.term}</bdi>»?</>)) updateSet(removeWord(set, w.id)); }}>Удалить</Button></div></Card>)}</div>}
      </>}
      {screen === 'training' && set && session[index] && <>
        <nav className="set-nav" aria-label="Навигация тренировки">
          <NavigationButton className="mb-0 px-2 py-2 text-xs leading-tight sm:px-4 sm:py-3 sm:text-sm sm:leading-[1.6]" onClick={() => { setScreen('set'); setSession([]); }}>Выйти из тренировки</NavigationButton>
          <img className="set-nav-logo" src={`${import.meta.env.BASE_URL}hasy-logo.png`} alt="Hasy" width="2172" height="724"/>
          <ProfileMenu name={user.name} onLogout={onLogout}/>
        </nav>
        <div className="training"><div className="training-intro"><p className="eyebrow">{set.title}</p><h1>Карточка {index + 1} из {session.length}</h1><p className="muted">Вспомните перевод, затем проверьте себя</p></div>
          <div className="flashcard-stack"><section className="panel flashcard"><h2 lang={'ru' in session[index] ? 'ru' : set.language} dir={!('ru' in session[index]) && set.language === 'ar' ? 'rtl' : 'ltr'}>{'ru' in session[index] ? session[index].ru : session[index].term}</h2>
          {revealed ? <><WordTranslations word={session[index]} training/><div className="actions centered"><Button variant="secondary" className="bg-muted" onClick={() => rate('repeat')}>Повторить</Button><Button onClick={() => rate('known')}>Знаю</Button></div></> : <Button onClick={() => { rating.current = false; setRevealed(true); }}>Показать перевод</Button>}</section></div>
        </div>
      </>}
      {screen === 'result' && set && <section className="panel result"><div className="result-heading"><span className="result-completion-mark" aria-hidden="true"><CircleCheck className="result-completion-check"/><Sparkles className="result-completion-sparkles"/></span><div className="result-heading-text"><h1>Тренировка завершена!</h1><p className="result-set-name"><bdi dir="auto">{set.title}</bdi></p></div></div><section aria-labelledby="session-result-title"><h2 id="session-result-title">За эту тренировку</h2><div className="score-grid"><div className="score-known"><strong>{scores.known}</strong><span>Знаю</span></div><div className="score-repeat"><strong>{scores.repeat}</strong><span>Повторить</span></div></div></section><Separator/><section aria-labelledby="overall-progress-title"><h2 id="overall-progress-title">Общий прогресс набора</h2><Progress set={set}/></section><div className="actions centered"><Button onClick={start}>Повторить весь набор</Button><Button variant="secondary" onClick={() => setScreen('set')}>Вернуться к набору</Button></div></section>}
      {editor && <EditorDialog key={`${editor.kind}:${editor.id ?? 'new'}:${selected}`} editor={editor} data={data} set={set} saveError={error} onClose={() => setEditor(null)} onSave={(next, createdSetId) => {
        if (!save(next)) return;
        setEditor(null);
        if (createdSetId) { setSelected(createdSetId); setScreen('set'); }
      }}/>}
      </>}
    {confirmation && <AlertDialog open onOpenChange={open => { if (!open) finishConfirm(false); }}><AlertDialogContent><AlertDialogTitle>{confirmation.title}</AlertDialogTitle><AlertDialogDescription>{confirmation.message}</AlertDialogDescription><div className="actions"><Button variant="secondary" onClick={() => finishConfirm(false)}>Отмена</Button><Button variant="destructive" onClick={() => finishConfirm(true)}>{confirmation.action}</Button></div></AlertDialogContent></AlertDialog>}
    </main><footer>Hasy · Учитесь в своём темпе</footer>
  </>;
}

function WordTranslations({ word, training = false }: { word: AnyWord; training?: boolean }) {
  const className = training ? 'translation' : undefined;
  return 'ru' in word ? <><p className={className} lang="en" dir="ltr">{word.en}</p><p className={className} lang="ar" dir="rtl">{word.ar}</p></> : <p className={className} lang="ru" dir="ltr">{word.translation}</p>;
}

function wordCountLabel(count: number) {
  const form = new Intl.PluralRules('ru').select(count);
  return `${count} ${form === 'one' ? 'слово' : form === 'few' ? 'слова' : 'слов'}`;
}

function Progress({ set }: { set: WordSet }) {
  const p = progress(set);
  return <div className="progress"><div><span>Выучено {p.known} из {set.words.length}</span><strong>{p.percent}%</strong></div><ProgressBar value={p.percent} max={100} aria-label="Прогресс набора"/></div>;
}

function EditorDialog({ editor, data, set, saveError, onSave, onClose }: { editor: Editor; data: AppData; set?: WordSet; saveError: string; onSave: (next: AppData, createdSetId?: string) => void; onClose: () => void }) {
  const oldSet = editor.kind === 'set' ? data.sets.find(s => s.id === editor.id) : undefined;
  const oldWord = editor.kind === 'word' ? set?.words.find(w => w.id === editor.id) : undefined;
  const [title, setTitle] = useState(oldSet?.title ?? '');
  const [language, setLanguage] = useState<WordSet['language']>(oldSet?.language ?? 'en');
  const [term, setTerm] = useState(oldWord && 'term' in oldWord ? oldWord.term : '');
  const [translation, setTranslation] = useState(oldWord && 'translation' in oldWord ? oldWord.translation : '');
  const [mixedFields, setMixedFields] = useState(oldWord && 'ru' in oldWord ? { ru: oldWord.ru, en: oldWord.en, ar: oldWord.ar } : { ru: '', en: '', ar: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  function submit(e: FormEvent) {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (editor.kind === 'set' && !title.trim()) errors.title = 'Введите название набора.';
    if (editor.kind === 'word') {
      if (set?.language === 'mixed') { for (const field of ['ru', 'en', 'ar'] as const) if (!mixedFields[field].trim()) errors[field] = 'Заполните поле.'; }
      else { if (!term.trim()) errors.term = 'Введите слово.'; if (!translation.trim()) errors.translation = 'Введите перевод.'; }
    }
    setErrors(errors); if (Object.keys(errors).length) return;
    if (editor.kind === 'set') {
      const next: WordSet = oldSet ? { ...oldSet, title: title.trim() } : { id: crypto.randomUUID(), title: title.trim(), language, words: [] };
      onSave({ ...data, sets: oldSet ? data.sets.map(s => s.id === oldSet.id ? next : s) : [...data.sets, next] }, oldSet ? undefined : next.id);
    } else if (set?.language === 'mixed') {
      const word = editMixedWord(mixedFields, oldWord && 'ru' in oldWord ? oldWord : undefined);
      onSave({ ...data, sets: data.sets.map(s => s.id === set.id ? putWord(set, word) : s) });
    } else if (set) {
      const oldSingle = oldWord && 'term' in oldWord ? oldWord : undefined;
      const changed = oldSingle && (term.trim() !== oldSingle.term || translation.trim() !== oldSingle.translation);
      const word: Word = { id: oldWord?.id ?? crypto.randomUUID(), term: term.trim(), translation: translation.trim(), status: oldSingle && !changed ? oldSingle.status : 'new' };
      const next = putWord(set, word);
      onSave({ ...data, sets: data.sets.map(s => s.id === set.id ? next : s) });
    }
  }
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className={editor.kind === 'word' && (set?.language === 'ar' || set?.language === 'mixed') ? 'arabic-editor-dialog w-[min(640px,calc(100%-32px))] sm:max-w-[640px] p-4 sm:p-6' : undefined} showCloseButton={false}><form noValidate onSubmit={submit}><DialogTitle id="editor-title">{editor.kind === 'set' ? (oldSet ? 'Переименовать набор' : 'Создать набор') : (oldWord ? 'Изменить слово' : 'Добавить слово')}</DialogTitle>
    {saveError && <p className="error" role="alert">{saveError}</p>}
    {editor.kind === 'set' ? <><Label htmlFor="title">Название набора</Label><Input autoFocus id="title" value={title} onChange={e => setTitle(e.target.value)} aria-invalid={!!errors.title} aria-describedby={errors.title ? 'title-error' : undefined}/>{errors.title && <p id="title-error" className="field-error">{errors.title}</p>}
    {!oldSet && <><Label htmlFor="language">Язык слов</Label><NativeSelect id="language" aria-describedby="language-hint" value={language} onChange={e => setLanguage(e.target.value as WordSet['language'])}><option value="en">Английский</option><option value="ar">Арабский</option><option value="mixed">Английский + арабский</option></NativeSelect><p id="language-hint" className="muted form-hint">Язык набора нельзя изменить после создания.</p></>}</> : <>
      {set?.language === 'mixed' ? <>{(['ru', 'en', 'ar'] as const).map((field, i) => <React.Fragment key={field}>
        <Label htmlFor={field}>{{ ru: 'Русский', en: 'Английский', ar: 'Арабский' }[field]}</Label>
        {field === 'ar' ? <ArabicInput id={field} value={mixedFields.ar} onValueChange={value => setMixedFields({ ...mixedFields, ar: value })} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? field + '-error' : undefined}/> : <Input autoFocus={i === 0} id={field} lang={field} dir="ltr" value={mixedFields[field]} onChange={event => setMixedFields({ ...mixedFields, [field]: event.target.value })} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? field + '-error' : undefined}/>}
        {errors[field] && <p id={field + '-error'} className="field-error">{errors[field]}</p>}
      </React.Fragment>)}</> : <>
      <Label htmlFor="term">Слово ({set?.language === 'ar' ? 'арабский' : 'английский'})</Label>{set?.language === 'ar' ? <ArabicInput autoFocus id="term" value={term} onValueChange={setTerm} aria-invalid={!!errors.term} aria-describedby={errors.term ? 'term-error' : undefined}/> : <Input autoFocus id="term" value={term} lang={set?.language} dir="ltr" onChange={e => setTerm(e.target.value)} aria-invalid={!!errors.term} aria-describedby={errors.term ? 'term-error' : undefined}/ >}{errors.term && <p id="term-error" className="field-error">{errors.term}</p>}
      <Label htmlFor="translation">Перевод на русский</Label><Input id="translation" lang="ru" dir="ltr" value={translation} onChange={e => setTranslation(e.target.value)} aria-invalid={!!errors.translation} aria-describedby={errors.translation ? 'translation-error' : undefined}/>{errors.translation && <p id="translation-error" className="field-error">{errors.translation}</p>}
    </>}
    {oldWord && <p className="muted form-hint">Изменение слова или перевода сбросит его оценку. Без изменения текста оценка сохранится.</p>}
    </>}
    <div className="actions"><Button type="submit">Сохранить</Button><Button type="button" variant="secondary" onClick={onClose}>Отмена</Button></div>
  </form></DialogContent></Dialog>;
}

createRoot(document.getElementById('root')!).render(<AuthGate/>);
