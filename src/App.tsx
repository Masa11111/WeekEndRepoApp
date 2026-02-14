import { useState, useEffect } from 'react'

const STORAGE_KEY = 'weekly-note-draft'

const HOUR_OPTIONS = Array.from({ length: 49 }, (_, i) => i * 0.25) // 0 ~ 12

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'] as const
const DAY_LABELS: Record<string, string> = { mon: '月', tue: '火', wed: '水', thu: '木', fri: '金' }

const CONDITION_OPTIONS = [
  { value: 'great', label: '😊 最高！' },
  { value: 'good', label: '🙂 まあまあ良い' },
  { value: 'normal', label: '😐 普通' },
  { value: 'tired', label: '😓 ちょっと疲れた' },
  { value: 'hard', label: '😵 かなりハードだった' },
]

const DONE_OPTION_GROUPS = [
  { label: '設計作業', items: ['UI設計作業', 'SS設計作業', 'PS設計作業'] },
  { label: '作業', items: ['PG作業', 'PT作業', 'IT作業', 'ST作業'] },
  { label: '', items: ['コードレビュー作業', 'リリース作業'] },
]

const LAST_WEEK_OPTIONS = [
  { value: 'clear', label: '✅ クリア！' },
  { value: 'half', label: '🔄 途中まで' },
  { value: 'fail', label: '❌ できなかった' },
  { value: 'pivot', label: '🤔 方向転換した' },
]

const PROBLEM_OPTIONS = [
  { value: 'none', label: '特になし' },
  { value: 'test', label: 'テスト設計で悩んだ' },
  { value: 'tech', label: '技術理解不足を感じた' },
  { value: 'schedule', label: 'スケジュール調整' },
  { value: 'comm', label: 'コミュニケーション' },
  { value: 'other', label: 'その他' },
]

const HOW_TO_FACE_OPTIONS = [
  { value: 'research', label: '調べる' },
  { value: 'ask', label: '人に聞く' },
  { value: 'book', label: '本を読む' },
  { value: 'practice', label: '実践する' },
  { value: 'wait', label: '一旦様子見' },
]

const SKILL_OPTION_GROUPS = [
  { label: '言語・インフラ', items: ['Java', 'AWS'] },
  { label: 'テスト・品質', items: ['テスト設計', '自動化'] },
  { label: '設計・ソフトスキル', items: ['設計力', 'コミュニケーション'] },
  { label: '学習', items: ['資格勉強'] },
]

const SELF_INVEST_OPTIONS = [
  { value: 'license', label: '資格勉強' },
  { value: 'article', label: '技術記事' },
  { value: 'book', label: '本を読んだ' },
  { value: 'none', label: '特になし' },
  { value: 'other', label: 'その他' },
]

type WorkHours = Record<string, number>

interface FormState {
  workHours: WorkHours
  condition: string
  feelingComment: string
  doneItems: string[]
  doneOtherItems: string[]
  selectedOtherItems: string[]
  lastWeekStatus: string
  lastWeekReason: string
  problem: string
  problemOther: string
  problemReason: string
  howToFace: string
  nextFocus: string
  skillItems: string[]
  skillOtherItems: string[]
  selectedSkillOtherItems: string[]
  selfInvest: string
  personalNews: string
}

const initialWorkHours: WorkHours = { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0 }

const initialState: FormState = {
  workHours: { ...initialWorkHours },
  condition: '',
  feelingComment: '',
  doneItems: [],
  doneOtherItems: [],
  selectedOtherItems: [],
  lastWeekStatus: '',
  lastWeekReason: '',
  problem: '',
  problemOther: '',
  problemReason: '',
  howToFace: '',
  nextFocus: '',
  skillItems: [],
  skillOtherItems: [],
  selectedSkillOtherItems: [],
  selfInvest: '',
  personalNews: '',
}

function loadState(): FormState {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    if (s) {
      const parsed = JSON.parse(s) as FormState & { doneOther?: string }
      const doneOtherItems = Array.isArray(parsed.doneOtherItems)
        ? parsed.doneOtherItems
        : typeof parsed.doneOther === 'string' && parsed.doneOther.trim()
          ? [parsed.doneOther.trim()]
          : []
      const selectedOtherItems = Array.isArray((parsed as FormState & { selectedOtherItems?: string[] }).selectedOtherItems)
        ? (parsed as FormState & { selectedOtherItems?: string[] }).selectedOtherItems
        : doneOtherItems
      const parsedAny = parsed as FormState & { skill?: string; skillItems?: string[]; skillOtherItems?: string[]; selectedSkillOtherItems?: string[] }
      const skillItems = Array.isArray(parsedAny.skillItems)
        ? parsedAny.skillItems
        : typeof parsedAny.skill === 'string' && parsedAny.skill.trim()
          ? [parsedAny.skill.trim()]
          : []
      const skillOtherItems = Array.isArray(parsedAny.skillOtherItems) ? parsedAny.skillOtherItems : []
      const selectedSkillOtherItems = Array.isArray(parsedAny.selectedSkillOtherItems) ? parsedAny.selectedSkillOtherItems : skillOtherItems
      return {
        ...initialState,
        ...parsed,
        workHours: { ...initialWorkHours, ...parsed.workHours },
        doneOtherItems,
        selectedOtherItems,
        skillItems,
        skillOtherItems,
        selectedSkillOtherItems,
      }
    }
  } catch (_) {}
  return initialState
}

function saveState(state: FormState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (_) {}
}

function sumHours(h: WorkHours): number {
  return DAYS.reduce((acc, d) => acc + (h[d] ?? 0), 0)
}

function formatHours(n: number): string {
  return n % 1 === 0 ? String(n) : n.toFixed(2)
}

function buildReport(state: FormState): string {
  const lines: string[] = []
  const h = state.workHours
  lines.push('勤務時間')
  DAYS.forEach((d) => lines.push(`  ${DAY_LABELS[d]}：${formatHours(h[d] ?? 0)}時間`))
  lines.push(`  合計：${formatHours(sumHours(h))}時間`)
  lines.push('')
  lines.push('作業実績')
  const doneParts: string[] = [
    ...state.doneItems,
    ...state.selectedOtherItems.filter((t) => t.trim()),
  ]
  if (doneParts.length) lines.push('  主な作業：' + doneParts.join('、'))
  lines.push('')
  lines.push('来週の作業予定')
  if (state.nextFocus.trim()) lines.push('  ' + state.nextFocus.trim())
  const skillParts = [...state.skillItems, ...state.selectedSkillOtherItems.filter((t) => t.trim())]
  if (skillParts.length) lines.push('  伸ばしたいスキル：' + skillParts.join('、'))
  lines.push('')
  lines.push('振り返り')
  lines.push('  先週取り上げた課題について')
  const lastOpt = LAST_WEEK_OPTIONS.find((o) => o.value === state.lastWeekStatus)
  if (lastOpt) lines.push('    ' + lastOpt.label)
  if (state.lastWeekReason.trim()) lines.push('    理由：' + state.lastWeekReason.trim())
  lines.push('  今週の感想')
  const condOpt = CONDITION_OPTIONS.find((o) => o.value === state.condition)
  if (condOpt) lines.push('    ' + condOpt.label)
  if (state.feelingComment.trim()) lines.push('    ' + state.feelingComment.trim())
  lines.push('  今週の課題')
  const probOpt = PROBLEM_OPTIONS.find((o) => o.value === state.problem)
  const probText = state.problem === 'other' ? state.problemOther.trim() : (probOpt?.label ?? (state.problem || '特になし'))
  lines.push('    ' + probText)
  if (state.problem && state.problem !== 'none') {
    if (state.problemReason.trim()) lines.push('    課題の原因：' + state.problemReason.trim())
    const faceOpt = HOW_TO_FACE_OPTIONS.find((o) => o.value === state.howToFace)
    if (faceOpt) lines.push('    課題についてはどうする：' + faceOpt.label)
  }
  lines.push('')
  lines.push('自己学習')
  const investOpt = SELF_INVEST_OPTIONS.find((o) => o.value === state.selfInvest)
  lines.push('  ' + (investOpt?.label ?? (state.selfInvest || '特になし')))
  lines.push('')
  lines.push('個人的なニュース')
  if (state.personalNews.trim()) lines.push('  ' + state.personalNews.trim())
  return lines.join('\n')
}

export default function App() {
  const [screenIndex, setScreenIndex] = useState(0)
  const [state, setState] = useState<FormState>(loadState)
  const [doneOtherInput, setDoneOtherInput] = useState('')
  const [doneOtherError, setDoneOtherError] = useState('')
  const [skillOtherInput, setSkillOtherInput] = useState('')
  const [skillOtherError, setSkillOtherError] = useState('')

  useEffect(() => {
    saveState(state)
  }, [state])

  const totalScreens = 15
  const progress = screenIndex >= 13 ? 100 : Math.round((screenIndex / 12) * 100)

  const getNextScreenIndex = (i: number): number => {
    if (i === 8 && state.problem === 'none') return 11
    if (i === 9) return 10
    if (i === 10) return 11
    return Math.min(i + 1, totalScreens - 1)
  }

  const update = (part: Partial<FormState>) => setState((s) => ({ ...s, ...part }))
  const next = () => setScreenIndex((i) => getNextScreenIndex(i))
  const goReport = () => setScreenIndex(13)
  const goEnding = () => setScreenIndex(14)
  const copyReport = () => {
    const text = buildReport(state)
    navigator.clipboard.writeText(text).then(() => alert('クリップボードにコピーしました！'))
  }

  // ----- オープニング
  if (screenIndex === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg animate-fade-in">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <p className="text-lg text-slate-700 leading-relaxed whitespace-pre-line">
              今週もお疲れさまでした！{'\n'}5分で終わる振り返り、サクッといきましょう ☕
            </p>
            <button
              type="button"
              onClick={next}
              className="mt-8 w-full py-3 px-6 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl transition"
            >
              スタート
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ステップ内容を返す
  function renderStep() {
    if (screenIndex === 1) {
      const total = sumHours(state.workHours)
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今週はどれくらい働きましたか？</p>
          <div className="space-y-3">
            {DAYS.map((d) => (
              <div key={d} className="flex items-center justify-between gap-2">
                <span className="text-slate-600 w-8">{DAY_LABELS[d]}</span>
                <select
                  value={state.workHours[d] ?? 0}
                  onChange={(e) => update({ workHours: { ...state.workHours, [d]: Number(e.target.value) } })}
                  className="flex-1 py-2 px-3 border border-slate-300 rounded-lg bg-white"
                >
                  {HOUR_OPTIONS.map((h) => (
                    <option key={h} value={h}>
                      {h}時間
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <p className="mt-4 text-slate-600 text-sm">合計：{total}時間</p>
          <button type="button" onClick={next} className="mt-6 w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 2) {
      const toggle = (label: string) => {
        const nextItems = state.doneItems.includes(label)
          ? state.doneItems.filter((x) => x !== label)
          : [...state.doneItems, label]
        update({ doneItems: nextItems })
      }
      const toggleOther = (item: string) => {
        const selected = state.selectedOtherItems.includes(item)
          ? state.selectedOtherItems.filter((x) => x !== item)
          : [...state.selectedOtherItems, item]
        update({ selectedOtherItems: selected })
      }
      const allDoneLabels = [...state.doneItems, ...state.doneOtherItems]
      const addOther = () => {
        const text = doneOtherInput.trim()
        setDoneOtherError('')
        if (!text) return
        if (allDoneLabels.some((l) => l.trim() === text)) {
          setDoneOtherError('同じ内容は既に追加されています')
          return
        }
        update({
          doneOtherItems: [...state.doneOtherItems, text],
          selectedOtherItems: [...state.selectedOtherItems, text],
        })
        setDoneOtherInput('')
      }
      const removeOther = (index: number) => {
        const removed = state.doneOtherItems[index]
        update({
          doneOtherItems: state.doneOtherItems.filter((_, i) => i !== index),
          selectedOtherItems: state.selectedOtherItems.filter((x) => x !== removed),
        })
        setDoneOtherError('')
      }
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今週&quot;対応中&quot;もしくは&quot;終わらせたこと&quot;はどれですか？（複数選択可）</p>
          {DONE_OPTION_GROUPS.map((group, gi) => (
            <div key={gi} className={gi > 0 ? 'pt-3 mt-3 border-t border-slate-100' : ''}>
              {group.label && (
                <p className="text-slate-600 text-sm mb-2">{group.label}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.items.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => toggle(o)}
                    className={`py-3 px-4 text-left border rounded-xl transition ${
                      state.doneItems.includes(o) ? 'border-amber-500 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {state.doneOtherItems.length > 0 && (
            <>
              <div className="pt-4 mt-4 border-t border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {state.doneOtherItems.map((item, i) => {
                    const selected = state.selectedOtherItems.includes(item)
                    return (
                      <div
                        key={i}
                        className={`flex items-center gap-2 py-3 px-4 border rounded-xl transition ${
                          selected ? 'border-amber-500 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleOther(item)}
                          className="flex-1 min-w-0 text-left truncate"
                        >
                          {item}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeOther(i) }}
                          className="text-slate-500 hover:text-red-600 text-sm shrink-0 py-1 px-2"
                          aria-label={`${item}を削除`}
                        >
                          削除
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}
          <div className="pt-4 mt-4 border-t border-slate-200">
            <label className="block text-slate-600 text-sm mb-1">その他（複数追加可）</label>
            <div className="flex gap-2 flex-wrap">
              <input
                type="text"
                value={doneOtherInput}
                onChange={(e) => { setDoneOtherInput(e.target.value); setDoneOtherError('') }}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addOther())}
                placeholder="自由に入力して追加"
                className="flex-1 min-w-[140px] py-2 px-3 border border-slate-300 rounded-lg"
                aria-label="その他の作業を入力"
              />
              <button
                type="button"
                onClick={addOther}
                className="py-2 px-4 border border-amber-500 text-amber-600 rounded-lg hover:bg-amber-50 transition"
              >
                追加
              </button>
            </div>
            {doneOtherError && <p className="text-red-500 text-sm mt-1">{doneOtherError}</p>}
          </div>
          <button type="button" onClick={next} className="mt-6 w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 3) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">来週いちばん集中することは？</p>
          <input
            type="text"
            value={state.nextFocus}
            onChange={(e) => update({ nextFocus: e.target.value })}
            placeholder="1行で"
            className="w-full py-3 px-4 border border-slate-300 rounded-xl mb-6"
          />
          <button type="button" onClick={next} className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 4) {
      const toggleSkill = (label: string) => {
        const nextItems = state.skillItems.includes(label)
          ? state.skillItems.filter((x) => x !== label)
          : [...state.skillItems, label]
        update({ skillItems: nextItems })
      }
      const toggleSkillOther = (item: string) => {
        const selected = state.selectedSkillOtherItems.includes(item)
          ? state.selectedSkillOtherItems.filter((x) => x !== item)
          : [...state.selectedSkillOtherItems, item]
        update({ selectedSkillOtherItems: selected })
      }
      const allSkillLabels = [
        ...SKILL_OPTION_GROUPS.flatMap((g) => g.items),
        ...state.skillOtherItems,
      ]
      const addSkillOther = () => {
        const text = skillOtherInput.trim()
        setSkillOtherError('')
        if (!text) return
        if (allSkillLabels.some((l) => l.trim() === text)) {
          setSkillOtherError('同じ内容は既に追加されています')
          return
        }
        update({
          skillOtherItems: [...state.skillOtherItems, text],
          selectedSkillOtherItems: [...state.selectedSkillOtherItems, text],
        })
        setSkillOtherInput('')
      }
      const removeSkillOther = (index: number) => {
        const removed = state.skillOtherItems[index]
        update({
          skillOtherItems: state.skillOtherItems.filter((_, i) => i !== index),
          selectedSkillOtherItems: state.selectedSkillOtherItems.filter((x) => x !== removed),
        })
        setSkillOtherError('')
      }
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今、伸ばしたいスキルはどれ？（複数選択可）</p>
          {SKILL_OPTION_GROUPS.map((group, gi) => (
            <div key={gi} className={gi > 0 ? 'pt-3 mt-3 border-t border-slate-100' : ''}>
              {group.label && (
                <p className="text-slate-600 text-sm mb-2">{group.label}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.items.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => toggleSkill(o)}
                    className={`py-3 px-4 text-left border rounded-xl transition ${
                      state.skillItems.includes(o) ? 'border-amber-500 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {state.skillOtherItems.length > 0 && (
            <div className="pt-4 mt-4 border-t border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {state.skillOtherItems.map((item, i) => {
                  const selected = state.selectedSkillOtherItems.includes(item)
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-2 py-3 px-4 border rounded-xl transition ${
                        selected ? 'border-amber-500 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSkillOther(item)}
                        className="flex-1 min-w-0 text-left truncate"
                      >
                        {item}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); removeSkillOther(i) }}
                        className="text-slate-500 hover:text-red-600 text-sm shrink-0 py-1 px-2"
                        aria-label={`${item}を削除`}
                      >
                        削除
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          <div className="pt-4 mt-4 border-t border-slate-200">
            <label className="block text-slate-600 text-sm mb-1">その他（複数追加可）</label>
            <div className="flex gap-2 flex-wrap">
              <input
                type="text"
                value={skillOtherInput}
                onChange={(e) => { setSkillOtherInput(e.target.value); setSkillOtherError('') }}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkillOther())}
                placeholder="自由に入力して追加"
                className="flex-1 min-w-[140px] py-2 px-3 border border-slate-300 rounded-lg"
                aria-label="その他のスキルを入力"
              />
              <button
                type="button"
                onClick={addSkillOther}
                className="py-2 px-4 border border-amber-500 text-amber-600 rounded-lg hover:bg-amber-50 transition"
              >
                追加
              </button>
            </div>
            {skillOtherError && <p className="text-red-500 text-sm mt-1">{skillOtherError}</p>}
          </div>
          <button type="button" onClick={next} className="mt-6 w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 5) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">先週取り上げた課題、どうなりましたか？</p>
          <div className="space-y-2">
            {LAST_WEEK_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => { update({ lastWeekStatus: o.value }); next() }}
                className="w-full py-3 px-4 text-left border border-slate-200 rounded-xl hover:border-amber-400 hover:bg-amber-50 transition"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )
    }
    if (screenIndex === 6) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">その理由をひとことで</p>
          <input
            type="text"
            value={state.lastWeekReason}
            onChange={(e) => update({ lastWeekReason: e.target.value })}
            placeholder="1行で"
            className="w-full py-3 px-4 border border-slate-300 rounded-xl mb-6"
          />
          <button type="button" onClick={next} className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 7) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今週の感想、なんでも！</p>
          <p className="text-slate-600 text-sm mb-2">コンディションはどうでしたか？</p>
          <div className="space-y-2 mb-4">
            {CONDITION_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => update({ condition: o.value })}
                className={`w-full py-3 px-4 text-left border rounded-xl transition ${
                  state.condition === o.value ? 'border-amber-500 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <label className="block text-slate-600 text-sm mb-1">一言あれば</label>
          <input
            type="text"
            value={state.feelingComment}
            onChange={(e) => update({ feelingComment: e.target.value })}
            placeholder="自由に（任意）"
            className="w-full py-2 px-3 border border-slate-300 rounded-lg"
          />
          <button type="button" onClick={next} className="mt-6 w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 8) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今週の課題はあったか？</p>
          <div className="space-y-2">
            {PROBLEM_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => update({ problem: o.value })}
                className={`w-full py-3 px-4 text-left border rounded-xl transition ${
                  state.problem === o.value ? 'border-amber-500 bg-amber-50' : 'border-slate-200 hover:border-amber-300'
                }`}
              >
                {o.label}
              </button>
            ))}
            {state.problem === 'other' && (
              <input
                type="text"
                value={state.problemOther}
                onChange={(e) => update({ problemOther: e.target.value })}
                placeholder="その他を入力"
                className="w-full py-2 px-3 border border-slate-300 rounded-lg mt-2"
              />
            )}
          </div>
          <button type="button" onClick={next} className="mt-6 w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 9) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">課題の原因は？（特になければ空欄で次へ）</p>
          <input
            type="text"
            value={state.problemReason}
            onChange={(e) => update({ problemReason: e.target.value })}
            placeholder="1行で"
            className="w-full py-3 px-4 border border-slate-300 rounded-xl mb-6"
          />
          <button type="button" onClick={next} className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            次へ
          </button>
        </div>
      )
    }
    if (screenIndex === 10) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">課題についてはどうする？</p>
          <div className="space-y-2">
            {HOW_TO_FACE_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => { update({ howToFace: o.value }); next() }}
                className="w-full py-3 px-4 text-left border border-slate-200 rounded-xl hover:border-amber-400 hover:bg-amber-50 transition"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )
    }
    if (screenIndex === 11) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今週なにか自己学習しましたか？</p>
          <div className="space-y-2">
            {SELF_INVEST_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => { update({ selfInvest: o.value }); next() }}
                className="w-full py-3 px-4 text-left border border-slate-200 rounded-xl hover:border-amber-400 hover:bg-amber-50 transition"
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )
    }
    if (screenIndex === 12) {
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-700 mb-4">今週の個人的なニュースなどあれば</p>
          <input
            type="text"
            value={state.personalNews}
            onChange={(e) => update({ personalNews: e.target.value })}
            placeholder="1行で（任意）"
            className="w-full py-3 px-4 border border-slate-300 rounded-xl mb-6"
          />
          <button type="button" onClick={goReport} className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
            週報を見る
          </button>
        </div>
      )
    }
    if (screenIndex === 13) {
      const report = buildReport(state)
      return (
        <div className="w-full bg-white rounded-2xl shadow-lg p-6 animate-fade-in">
          <p className="text-slate-600 text-sm mb-4">生成された週報です。コピーしてご利用ください 👍</p>
          <pre className="w-full p-4 bg-slate-50 rounded-xl text-sm text-slate-700 whitespace-pre-wrap font-sans overflow-auto max-h-80">
            {report}
          </pre>
          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={copyReport}
              className="flex-1 py-3 bg-slate-700 hover:bg-slate-800 text-white rounded-xl"
            >
              コピー
            </button>
            <button type="button" onClick={goEnding} className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl">
              完了
            </button>
          </div>
        </div>
      )
    }
    if (screenIndex === 14) {
      return (
        <div className="w-full max-w-lg animate-fade-in">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <p className="text-lg text-slate-700 leading-relaxed whitespace-pre-line">
              今週も本当にお疲れさまでした！{'\n'}ちゃんと積み上がっています 👍{'\n'}週末ゆっくり休んで、また来週いきましょう ☕✨
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-4 pb-10">
      {screenIndex < 13 && (
        <div className="w-full max-w-lg mb-4">
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div className="w-full max-w-lg flex-1 flex flex-col items-center justify-center">
        {renderStep()}
      </div>
    </div>
  )
}
