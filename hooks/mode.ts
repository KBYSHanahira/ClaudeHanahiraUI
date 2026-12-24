// Hanahira Claude UI mode as the band reads it: whose words a prompt or a transcript row holds, the
// switches in them, and the notes that tell Claude how the mode stands. Pure, so tests run it as is.

import type { Level, Skill } from '../types'

export const asSkill = (v: unknown): Skill => {
  const s = v as Partial<Skill> | null | undefined
  const loaded = Array.isArray(s?.loaded) ? s.loaded.filter((x): x is string => typeof x === 'string') : []
  const level = asLevel(s?.level)
  return level ? { on: s?.on === true, loaded, level } : { on: s?.on === true, loaded }
}
/** A level as stored, or undefined for anything else. */
export const asLevel = (v: unknown): Level | undefined => (v === 'lite' || v === 'full' || v === 'ultra' ? v : undefined)

/** Which part of Hanahira Claude UI a skill is ('core', 'design', ...), or null for any other skill. */
export const hanahiraPart = (name: string): string | null => {
  if (typeof name !== 'string') return null
  const m = /^hanahira-claude-ui(?:-([a-z][a-z-]*))?$/i.exec(name.slice(name.lastIndexOf(':') + 1))
  return m ? (m[1]?.toLowerCase() ?? 'core') : null
}

// A transcript row as `$.session.messages()` gives it, as far as the mode needs it.
export type ModeRow = { role: string; text?: string; toolUses?: readonly { tool: string; input: Record<string, unknown> }[]; toolResults?: readonly unknown[] }
// What the engine and the skills write into a user message: none of it is the person's switch.
const NOT_TYPED = /<(system-reminder|task-notification|local-command-stdout|local-command-caveat|agent-message)\b([^<>]*)>/g
const PASTED = /<(pasted_content)\b([^<>]*)>/g
/**
 * `text` with each block `opening` starts taken out, and what stood in those blocks. A tag may
 * carry an id on both of its ends (`<system-reminder id="4a">…</system-reminder id="4a">`): the
 * closing one that matches is looked for first, so the same tag quoted inside ends no block early.
 * One pass: a closing tag once found missing is not looked for again, however long the text.
 */
const withoutBlocks = (text: string, opening: RegExp): { rest: string; inside: string[] } => {
  const inside: string[] = []
  const missing = new Set<string>()
  let rest = ''
  let at = 0
  for (const m of text.matchAll(opening)) {
    if (m.index < at) continue
    const from = m.index + m[0].length
    for (const close of new Set([`</${m[1]}${m[2]}>`, `</${m[1]}>`])) {
      const to = missing.has(close) ? -1 : text.indexOf(close, from)
      if (to < 0) {
        missing.add(close)
        continue
      }
      inside.push(text.slice(from, to))
      rest += `${text.slice(at, m.index)} `
      at = to + close.length
      break
    }
  }
  return { rest: rest + text.slice(at), inside }
}
// A row that is no message of the person's at all: an event of the engine's, another session's words.
const NOT_PERSON = /^\s*(?:\[SYSTEM NOTIFICATION - NOT USER INPUT\]|Another Claude session sent a message\b|<agent-message\b)/
/**
 * The person's own words in a user message: without what the engine wrote into it, and without what
 * they pasted, unless one pasted line is the whole message (a command copied from the README).
 */
export const ownWords = (text: string): string => {
  const said = withoutBlocks(text, NOT_TYPED).rest
  if (NOT_PERSON.test(said)) return ''
  const { rest, inside } = withoutBlocks(said, PASTED)
  const paste = inside[0]?.trim() ?? ''
  return !rest.trim() && inside.length === 1 && !paste.includes('\n') ? paste : rest
}
// Where a prompt says it comes from (`e.origin.kind`, newer engines) when it is the person's own:
// typed here, on a phone or through the SDK, or a follow-up to a press of theirs.
const PERSON = new Set(['composer', 'bridge', 'sdk', 'auto-continuation', 'slack-ping', 'unclassified'])
/** Whether a prompt is the person's: theirs by its origin, or a press on this very band, sent in their name. */
export const fromPerson = (origin: unknown, plugin: string): boolean => {
  const o = origin as { kind?: unknown; name?: unknown } | null | undefined
  return typeof o?.kind !== 'string' || PERSON.has(o.kind) || (o.kind === 'plugin' && o.name === plugin)
}

// A switch is read word by word around each mention of the mode's name, the way the core skill reads
// it: an order, not a question about the mode, a report of what it did, nor one that says not to.
// In doubt it is none: a switch missed here is made up for (the skill loading turns the mode on, and
// the notes defer to the person's own words), a false one changes how every later prompt is answered.
const NAME = /hanahira[ \u00a0-]+claude[ \u00a0-]+ui(?![\w-]|[/\\.]\w)/gi
/** How much text on each side of the name is looked at. */
const REACH = 80
const ENDS = /[.!?;,:()\n—。？！、；]/
const ON_VERB = /\b(turn\s+on|switch\s+on|enable|activate|start(?:\s+using)?|enter|use)\s+(?:the\s+)?$/i
const OFF_VERB = /\b(turn\s+off|switch\s+off|disable|deactivate|stop(?:\s+using)?|exit|quit)\s+(?:the\s+)?$/i
// `turn … off`, `switch … to ultra`, `I want … on`.
const SPLIT_VERB = /\b(?:turn|switch|set|put|change|keep|leave|take|run|(?:i|we)(?:['’]d|\s+would)?\s+(?:want|need|like))\s+(?:the\s+)?$/i
// `switch to … ultra`, `back to … full`.
const GO_VERB = /\b(?:(?:switch|change|move|go|get)\s+(?:back\s+)?(?:to|with)|back\s+to)\s+(?:the\s+)?$/i
// `I don't want … anymore`: no order not to, but the end of it.
const NO_MORE = /\b(?:(?:do\s+not|don['’]?t)\s+(?:want|need|use)|no\s+longer\s+(?:want|need)|no\s+more)\s+(?:the\s+)?$/i
const ANY_MORE = /^\s*(?:mode\s*)?any\s?(?:more|longer)\b/i
// An English order opens its clause, or follows a word that leads to one: `I use …` and `a button to
// disable …` tell of it. After another script the words of that language decide.
const LEAD = /(?:^|[-*•→]|[^\x00-\x7f]|\b(?:please|pls|kindly|now|then|and|but|so|also|just|first|again|instead|today|ok|okay|hey|hi|hello|yes|yep|yeah|sure|actually|thanks|thank\s+you|next|great|alright|right|finally|claude|let['’]?s|if\s+possible|(?:from|this)\s+(?:now\s+on|time)|(?:for|in)\s+this\s+(?:chat|session|conversation|task|project)|(?:can|could|would|will)\s+(?:you|u|we)|you\s+(?:should|must|can|may)|(?:want|need|(?:['’]d|would)\s+like|forget|remember|sure)(?:\s+(?:you|u))?\s+to))\s*$/i
// `after I turn off …`: what happens around the switch.
const AROUND = /\b(?:when(?:ever)?|after|before|once|while|until|unless|since|because)\b/i
// `use the Hanahira Claude UI plugin` is about the plugin, not the mode.
const OF_THE_PLUGIN = /^\s+(?:repo|repository|plugin|skills?|code|band|mod|extension|logos?|icons?|name|title|themes?|colou?rs?|banner|images?|screenshots?|styles?|fonts?|palette|pages?|site|readme|docs?|in\s+(?:the|our|my|a)\s+(?!chat|session|conversation|project|repo)|as\s+(?:a|an|the|our|my)\b|yourself)\b/i
// `turn off … theme`, `… band`: one part of the plugin is switched, whatever the verb, and the mode stays.
const OF_A_PART = /^\s+(?:(?:band|themes?(?:\s+motion)?|(?:mode\s+)?notifications?|sounds?|animations?|effects?|scenes?|background|logo)\b|dark\s+mode\b)/i
// `turn off … fails`, `the turn off … button`.
const OF_THE_SWITCH = /^\s+(?:mode\s+)?(?:buttons?|settings?|options?|flags?|labels?|commands?|docs?|readme|tests?|fail(?:s|ed)?|do(?:es)?|did|is|was|has|had|won|still|never|crash\w*|breaks?|broke|throws?|threw|shows?|costs?|takes|makes|gives|needs|requires|means|causes?|slows|saves|works?|sometimes|often|usually|by\s+\w+ing|from\s+(?:the|a|its|your)\b)\b/i
// `you can turn on …` gives leave when nothing comes after it, else it tells how the thing works.
const TOLD = /\byou\s+(?:can|may)\s*$/i
const NO_MORE_SAID = /^\s*(?:mode\s*)?(?:(?:now|again|back|please|today|too|on|off|lite|full|ultra)\b\s*)*(?:$|[.!?,;:)\n])/i
// `Translate: turn off …`, `add a button: …`: what follows the colon is a text, not an order.
const QUOTED = /(?:\b(?:translate|add|write|say|says|said|label\w*|text|title|button|message|name|called?|rename|print|shows?|type|reads?|example|means?|commit|docs|readme|phrase|string|word(?:s|ing)?)\b|แปล|ปุ่ม|ข้อความ|เขียน|คำว่า)[^.!?\n]*:\s*$/i
const NEVER = /\b(?:not|never|without|no\s+need\s+to|\w+n['’]t|dont|cannot)\s+(?:\w+\s+)?$/i
const QUESTION = /^\s*(?:(?:so|and|but|then|ok|okay|hey|well|also|btw)\s+)*(?:why|how|what|when|where|who|which|whether|if(?!\s+(?:possible|you\s+can))|did|does|is|are|was|were|am|(?:do|has|have|had|should|shall)\s+(?:i|we|you|they|it|he|she)|(?:can|could|may)\s+i)\b/i
const POLITE = /\b(?:(?:can|could|would|will)\s+(?:you|u|we)|please|pls)\b/i
const ASKED = /^[^.!\n,;:()—。！、-]*[?？]/
// The word after the name.
const WORD = /^(?:\s*(?:mode|level|โหมด))?[\s:]*(?:v\d+\s+)?(?:back\s+)?((?:(?:to|at|with|in)\s+)?)(?:(?:เป็น|ที่|ระดับ|แบบ)\s*)*["“']?(on|off|lite|full|ultra)(?![\w-])/i
// What may follow it, or a verb's name: `… on the band`, `… full test suite` and `stop … crashing` are
// no switch. Kana, kanji and hangul go on the sentence, so they are read apart (JA_WORD).
const TAIL = /^["”'’]?(?:\s+(?:mode|level))?\s*(?:$|[.!?;,:()\n…—&]|-+\s|[^\x00-\x7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|(?:and|then|but|please|pls|now|again|today|too|first|instead|completely|right|here|in\s+(?:this|here|my|our)|with|from\s+(?:now|here|this)|for|until|because|thanks|thx|ok|okay|(?:can|could|would|will)\s+(?:you|u|we|i))\b)/i
// After a plain on or off the task may follow at once: `… on fix the login bug`.
// After a level only what cannot be a thing's name (`… full review of …`, `… ultra look`).
const LEVEL_TASK = /^\s+(?:fix|review|check|make|add|write|explain|find|create|read|refactor|continue|remove|clean|translate|summari[sz]e|debug)\s+(?!of\b|is\b|was\b|are\b|has\b|and\b|for\b|in\b|mode\b|does)\S/i
const TASK = /^\s+(?:i|we|fix|review|check|make|add|write|help|explain|show|tell|find|build|create|update|look|read|refactor|continue|go|do|clean|remove|change|translate|summari[sz]e|plan|debug|work)\b/i
const COMMAND = /^[\s:]*["“']?(?:v\d+\s+)?(on|off|lite|full|ultra|review|audit|debt|เปิด|ปิด)(?![\w-])/i
// Thai has no spaces to go by, so what may stand on each side is named: `เปิด` holds no `ปิด`.
const TH_ON = /(?:เปิด(?:การ)?(?:ใช้(?:งาน)?)?|เริ่มใช้(?:งาน)?|(?<!เลิก|หยุด|งด|ปิด|เปิด|การ|เคย)ใช้(?:งาน)?)\s*(?:โหมด\s*)?$/
const TH_OFF = /(?:(?<!เ)ปิด(?:การ)?(?:ใช้(?:งาน)?)?|(?:ยกเลิก|เลิก|หยุด)(?:การ)?(?:ใช้(?:งาน)?)?)\s*(?:โหมด\s*)?$/
// `ไม่ใช้ … แล้ว`: no more of it.
const TH_NO_MORE = /ไม่(?:ต้อง|ขอ|อยาก)?\s*(?:ใช้(?:งาน)?|เอา)\s*(?:โหมด\s*)?$/
const TH_ANY_MORE = /^\s*(?:อีก)?แล้ว\s*(?:นะ|ครับ|คับ|ค่ะ|คะ|จ้า|ล่ะ|ละ|\s)*(?:$|[.!,;\n])/
const TH_WORD = /^\s*(?:โหมด\s*)?(?:v\d+\s*)?(เปิด|ปิด)(?:\s*(?:ใช้งาน|ใช้|ให้|หน่อย|ที|ด้วย|เลย|นะ|ครับ|คับ|ค่ะ|คะ|จ้า|จ้ะ|สิ|ซิ|ก่อน|ได้ไหม|ได้มั้ย|ได้เลย))*(?![฀-๿])/
const TH_NEVER = /(?:ไม่|อย่า|ห้าม)\s*(?:(?:ต้องการ(?:ให้)?|จำเป็นต้อง|ต้อง|เพิ่ง|พึ่ง|ได้|ควร|อยาก(?:ให้)?|ให้|ไป|มา|เผลอ|รีบ|ทัน|เคย|กล้า|คิดจะ|สามารถ)\s*)*$/
// Why, who, how to, if, ever, just did, when, the button that, the act of …: said about the switch,
// not an order; nor is making something else able to (`แก้ให้…`).
const TH_ABOUT = /(?:(?:ว่า|แนะนำให้|(?:เพื่อน|เขา|เธอ|หัวหน้า|ลูกค้า|ทีม|คนอื่น)\s*(?:บอก|สั่ง|ชวน|ขอ)ให้|(?:ผม|ฉัน|เรา|เขา|เธอ|เพื่อน|ลูกค้า|ผู้ใช้|คนอื่น)\s*(?:(?:ก็|จะ|ได้|ไป|มา|เลย)\s*)*|เมื่อ(?:วาน|กี้|เช้า|คืน)(?:นี้)?|วันก่อน|ก่อนหน้านี้|คู่มือ|เอกสาร|บทความ|ขั้นตอน|ข้อความ|ทดสอบ|เทสต์?|ฟังก์ชัน|เมนู|คำสั่ง|อธิบาย|ความหมาย|แปล|เกี่ยวกับ|เรื่อง|เปรียบเทียบ|เทียบ)\s*|(?:ทำไม|ใคร|วิธี|ถ้า|หาก|เมื่อไหร่|เมื่อไร|เคย|เพิ่ง|ปุ่ม|พอ|ตอน|เวลา|กด|หลัง(?:จาก)?|ระหว่าง|ขณะ|โดน|ถูก|สามารถ|ที่|(?<!ต้อง)การ)\s*(?:(?:การ|เป็นคน|ผม|เรา|ฉัน|คุณ|มัน|ต้อง|จะ|ไป|ถึง|หาก)\s*)*|ก่อน(?:ที่)?(?:จะ)?|(?:แก้(?:ไข)?|ทำ|ปรับ|เขียน|ตั้ง|เพิ่ม)ให้(?:มัน)?\s*)$/
const TH_ASKED = /^\s*(?:โหมด\s*)?(?:อยู่|(?:แล้ว\s*)?(?:หรือ|รึ|ไหม|มั้ย|มัย|ยังไง|อย่างไร|ทำไม|ทำอะไร|เมื่อไ|ตอนไหน|ดีไหม|ดีมั้ย|คืออะไร|ได้ยังไง|ได้อย่างไร|จะเกิด|จะเป็น)|(?:แล้ว\s*)?(?:(?:มัน|band|แบนด์|แถบ)\s*)?(?:ก็\s*)?(?:ยัง|ไม่(?!ต้อง)|หาย|ค้าง|พัง|ช้า|เด้ง|error|เปลือง|ประหยัด|กิน|หน่วง|เร็ว|แย่|งง|ดี(?:ขึ้น|กว่า|มาก)|เสีย|หมด)|ไปแล้ว|(?:ใช้(?:งาน)?|ทำ(?:งาน)?|กด|เปิด|ปิด|สั่ง)\s*ไม่|ต่าง|ขึ้น|เอง|ตลอด|ทุกครั้ง|คือ|หมายถึง|แปลว่า|(?:กับ|หรือ|และ)\s*(?:on|off|lite|full|ultra)\b)/i
// `เปิด … README`: a file or a page of that name is opened or closed, not the mode.
const TH_THING = /^\s*(?:ธีม|แถบ|แบนด์|แจ้งเตือน|เสียง|พื้นหลัง|โลโก้|เอฟเฟกต์|band|theme|readme|repo|pr|pull|issue|branch|file|folder|docs?|page|link|tab|ไฟล์|โฟลเดอร์|หน้า(?!ต่อ|จอ)|ลิงก์|เว็บ|รีโป|แท็บ|เอกสาร|คู่มือ|ที่ติดตั้ง|(?:ใน|จาก|บน)\s*(?:github|เว็บ|vs\s*code|editor|browser|เบราว์เซอร์))/i
// `ใช้` alone (to use) mostly tells of using it: an order only at the start or after a word that asks
// or leads on, and with nothing after the name about how it went or what it can do.
const TH_USE = /^ใช้/
const TH_USE_LEAD = /(?:^|(?:ช่วย|ขอ(?:ให้)?|กรุณา|โปรด|รบกวน|อยาก(?:ให้)?|ต้องการ(?:ให้)?|ให้|แล้ว|และ|ก็|งั้น|นี้|ต่อไป|มา|ครับ|ค่ะ|คะ|นะ|หน่อย|เลย|ลอง|เอา|จะ))\s*$/
const TH_USED = /^\s*(?:แล้ว(?!\s*(?:ช่วย|ขอ|ให้))|บน|มา|เป็น(?!\s*(?:lite|full|ultra)))|ได้(?:\s|$|แล้ว|บ้าง|ไม่|ยัง)/i
// Japanese, after the name: `をオンにして`, `onでお願いします`, `を止めて`; not `オフにしないで`.
const JA_WORD = /^\s*(?:モード)?\s*[をは]?\s*[、,]?\s*(?:(on|off|オン|オフ|有効化?|無効化?|lite|full|ultra|ライト|フル|ウルトラ)\s*(?:モード|レベル)?\s*(?:に?\s*(?:して|しといて)|に\s*(?:変えて|変更して|切り替えて|設定して)|[にで]?\s*お願い|で\s*(?=$|[、。\n])|\s*(?=$|[、。！!\n]))|(止めて|やめて|停止して|終了して|切って|解除して)|(つけて|起動して|使って))/i
// What makes the rest of the sentence an order still: nothing, a courtesy, or another order (`…して、
// バグを直して`). `…してしまった`, `…して困った`, `…しておくと遅い` tell of it, and end in none of these.
const JA_COURTESY = /^(?:\s*(?:ください(?:ませ)?|下さい|くれ(?:る|ますか|ませんか|ない(?:か|ですか)?)?|ちょうだい|頂戴|(?:ほ|欲)しい(?:です|んですが|のですが)?|おいて|もら(?:える|えますか|えませんか|いたい(?:です)?)|いただけ(?:ますか|ませんか|ますでしょうか|ると(?:助かります|幸いです))|頂け(?:ますか|ませんか)|します|いたします|しますね|できますか|ね|よ))*\s*$/
const JA_ORDER = /(?:て|ください|下さい|くれ|お願い(?:します|いたします)?|ほしい|欲しい|よろしく)\s*$/
const JA_TOLD = /^(?:\s*(?:ください|下さい))?\s*[、,]?\s*と(?:いう|書|言|出|表)/
const JA_ABOUT = /(?:なぜ|どうして|誰が|いつ|昨日|さっき|以前|前に|先日)[^。！？!?\n]*$/
const JA_SAYS: Record<string, string> = { オン: 'on', 有効: 'on', 有効化: 'on', オフ: 'off', 無効: 'off', 無効化: 'off', ライト: 'lite', フル: 'full', ウルトラ: 'ultra' }

type Switch = { on: boolean; level?: Level }
const toSwitch = (word: string): Switch => {
  const w = word.toLowerCase()
  if (w === 'off' || w === 'ปิด') return { on: false }
  const level = w === 'on' ? 'full' : asLevel(w)
  return level ? { on: true, level } : { on: true }
}
/** The switch one mention of the name makes, from the text on its two sides; null for none. */
const switchAt = (before: string, after: string): Switch | null => {
  const clause = before.split(ENDS).pop()!
  const word = WORD.exec(after)
  const verb = (re: RegExp) => re.exec(clause)
  const lead = (m: RegExpExecArray | null) => (m ? clause.slice(0, m.index) : clause)
  const isOrder = (said: string) => !NEVER.test(said) && !QUESTION.test(said) && !TH_NEVER.test(said) && !TH_ABOUT.test(said)
  const isLed = (said: string) => LEAD.test(said) && !AROUND.test(said)
  if (QUOTED.test(before.slice(0, before.length - clause.length))) return null
  const noMore = verb(NO_MORE)
  if (noMore) return (/^no\b/i.test(noMore[0]) ? NO_MORE_SAID : ANY_MORE).test(after) && LEAD.test(`${lead(noMore).replace(/\b(?:i|we)\s*$/i, '')} `.trimStart()) && !QUESTION.test(lead(noMore)) ? { on: false } : null
  const thNoMore = verb(TH_NO_MORE)
  if (thNoMore) return TH_ANY_MORE.test(after) && isOrder(lead(thNoMore).replace(/(?:ผม|ฉัน|เรา)\s*$/, '')) ? { on: false } : null
  const off = verb(OFF_VERB) ?? verb(TH_OFF)
  const on = off ? null : (verb(ON_VERB) ?? verb(TH_ON))
  const m = off ?? on
  if (m) {
    const said = lead(m)
    const english = m[1]?.toLowerCase()
    if (!isOrder(said) || TH_ASKED.test(after) || OF_A_PART.test(after)) return null
    if (english) {
      if (!isLed(said) || OF_THE_SWITCH.test(after) || (TOLD.test(said) && !NO_MORE_SAID.test(after))) return null
      const isPlain = /^(?:turn|switch)/.test(english)
      if (!isPlain && OF_THE_PLUGIN.test(after)) return null
      // `stop … crashing`, `start … dev server`: something else is stopped or started.
      if (!isPlain && !/use|using/.test(english) && !TAIL.test(word ? after.slice(word[0].length) : after)) return null
      // `turn on …?` is still a request; `use …?` asks.
      if (english === 'use' && ASKED.test(after) && !POLITE.test(said)) return null
    } else if (TH_THING.test(after)) return null
    else if (TH_USE.test(m[0]) && (!TH_USE_LEAD.test(said) || TH_USED.test(after.split(ENDS)[0]!))) return null
    if (off) return { on: false }
    const level = asLevel(word?.[2]?.toLowerCase())
    return level ? { on: true, level } : { on: true }
  }
  const go = verb(GO_VERB)
  const split = go ?? verb(SPLIT_VERB)
  const said = lead(split)
  if (!isOrder(said) || !isLed(said)) return null
  const japanese = JA_WORD.exec(after)
  if (japanese) {
    const rest = after.slice(japanese[0].length)
    const sentence = rest.split(/[。！？!?\n]/)[0]!
    if (JA_ABOUT.test(before) || JA_TOLD.test(rest) || !(JA_COURTESY.test(sentence) || JA_ORDER.test(sentence))) return null
    return toSwitch(japanese[2] ? 'off' : japanese[3] ? 'on' : (JA_SAYS[japanese[1]!] ?? japanese[1]!))
  }
  if (word && (split || !word[1])) {
    const rest = after.slice(word[0].length)
    if (!TAIL.test(rest) && !(/^o/i.test(word[2]!) && !split ? TASK : LEVEL_TASK).test(rest)) return null
    if (TH_ASKED.test(rest) || (ASKED.test(rest) && !split && !POLITE.test(said))) return null
    return toSwitch(word[2]!)
  }
  // `switch to …`, with no level named.
  if (go) return NO_MORE_SAID.test(after) ? { on: true } : null
  const thai = TH_WORD.exec(after)
  if (!thai) return null
  const rest = after.slice(thai[0].length)
  if (TH_ASKED.test(rest) || (ASKED.test(rest) && !/ได้(?:ไหม|มั้ย)/.test(thai[0]))) return null
  return toSwitch(thai[1]!)
}
/** The person's text without code, quoted lines, or a mention of the mode in quotation marks: none of it is a switch. */
const unquoted = (text: string): string => {
  const own = ownWords(text)
    .replace(/(```|~~~)[\s\S]*?(?:\1|$)/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/^[ \t]*>.*$/gm, ' ')
  // The whole message in quotation marks is still the message.
  const whole = /^\s*["“]([^"“”]*)["”]\s*$/.exec(own)
  return whole ? whole[1]! : own.replace(/"[^"\n]*"|“[^“”\n]*”|「[^「」\n]*」|«[^«»\n]*»/g, q => (q.search(NAME) < 0 ? q : ' '))
}
/** The last switch in a prompt and the level it names, or null. */
const switchIn = (text: string): Switch | null => {
  // Another command's arguments (`/review Hanahira Claude UI off path`) are not a switch.
  if (/^\s*\/(?!hanahira)[\w:-]+(?:\s|$)/i.test(text)) return null
  const wrapped = /<command-name>\/?([^<\s]+)<\/command-name>/.exec(text)
  if (wrapped && hanahiraPart(wrapped[1]!) === null) return null
  const own = unquoted(text)
  let last: Switch | null = null
  let level: Level | undefined
  // The message is the mode's own command: the words after its first one are the task, where only
  // another command switches.
  let isCommand = false
  for (const m of own.matchAll(NAME)) {
    const end = m.index + m[0].length
    const before = own.slice(Math.max(0, m.index - REACH), m.index)
    const after = own.slice(end, end + REACH)
    const slash = /(?:^|\s)\/(?:[\w-]+:)?$/.exec(before)
    let now: Switch | null = null
    if (slash && m.index <= REACH && !before.slice(0, slash.index).trim()) {
      const word = COMMAND.exec(after)?.[1]
      now = word ? toSwitch(word) : own.slice(end).trim() ? null : { on: true, level: 'full' }
      isCommand = now !== null
    } else if (slash) {
      const word = COMMAND.exec(after)?.[1]
      const said = before.slice(0, slash.index).split(ENDS).pop()!
      if (word && asLevelWord(word) && !QUESTION.test(said) && !NEVER.test(said) && (isCommand || !ASKED.test(after))) now = toSwitch(word)
    } else if (!isCommand) now = switchAt(before, after)
    if (!now) continue
    last = now
    if (now.level) level = now.level
  }
  return last && last.on && level ? { on: true, level } : last
}
const asLevelWord = (w: string) => !/^(?:review|audit|debt)$/i.test(w)
/** The last switch in a prompt, or null. */
export const modeSwitch = (text: string): 'on' | 'off' | null => {
  const s = switchIn(text)
  return s ? (s.on ? 'on' : 'off') : null
}
/** The level the person's own words name for the mode ("Hanahira Claude UI lite"); null for none. */
export const levelIn = (text: string): Level | null => switchIn(text)?.level ?? null

/**
 * A prompt that is a Hanahira skill's own command (`/hanahira-claude-ui:…`): its part, and on
 * unless its argument is `off`. The engine names the command (`{ name, args }`, newer engines);
 * else the text does, typed (`/name args`) or as the engine wraps it (`<command-name>`).
 */
export const skillCommand = (text: string, command?: unknown): { part: string; on: boolean; status?: boolean; level?: Level } | null => {
  const c = command as { name?: unknown; args?: unknown } | null | undefined
  const typed = /^\s*\/(\S+)(?:\s+(.*))?$/s.exec(text) ?? wrappedCommand(text)
  const name = typeof c?.name === 'string' ? c.name : typed?.[1]
  const args = typeof c?.args === 'string' ? c.args : (typed?.[2] ?? '')
  const part = name ? hanahiraPart(name) : null
  if (part === null) return null
  // `status` asks and switches nothing; `off` (or ปิด) switches off; a bare command is `on`. The
  // whole word: `off-by-one` and `status-page` are the task.
  const word = /^["'`“]*(status|on|off|lite|full|ultra|ปิด)(?![\w-])/i.exec(args.trim())?.[1]?.toLowerCase()
  if (word === 'status') return { part, on: true, status: true }
  if (word === 'off' || word === 'ปิด') return { part, on: false }
  // Only the core's own command picks the level; a companion's names its part alone.
  const level = part !== 'core' ? null : word === 'on' || !args.trim() ? 'full' : asLevel(word)
  return level ? { part, on: true, level } : { part, on: true }
}
/** `[, name, args]` of a command as the engine wraps it in the text. */
const wrappedCommand = (text: string): [unknown, string, string] | null => {
  const name = /<command-name>\/?([^<\s]+)<\/command-name>/.exec(text)
  if (!name) return null
  const [open, close] = ['<command-args>', '</command-args>']
  const from = text.indexOf(open, name.index)
  const to = from < 0 ? -1 : text.indexOf(close, from)
  return [null, name[1]!, to < 0 ? '' : text.slice(from + open.length, to)]
}

/**
 * The mode as the transcript tells it, by the core skill's own rule: the person's last switch
 * decides, and a skill of it loading turns it on. An `off` holds until the person writes again,
 * so the skill loaded to say "off" switches nothing back on. A skill's text, sent as a user
 * message, is the skill speaking, not the person.
 */
export const modeFrom = (rows: readonly ModeRow[], seed: Skill = { on: false, loaded: [] }, held = false): Skill => {
  let mode: Skill = seed
  // `held`: an `off` from before these rows still holds (the switch has left a full window).
  let off = held
  const load = (part: string) => {
    if (!off) mode = { ...mode, on: true, loaded: mode.loaded.includes(part) ? mode.loaded : [...mode.loaded, part] }
  }
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue
    if (r.role !== 'user') {
      for (const u of r.toolUses ?? []) {
        const part = u.tool === 'Skill' && typeof u.input?.skill === 'string' ? hanahiraPart(u.input.skill) : null
        if (part !== null) load(part)
      }
      continue
    }
    // The compaction summary quotes the person's old messages: none of it is a switch now.
    if (isSummary(r)) continue
    // The note a compaction left: the mode as it stood when the history was summarized.
    const kept = typeof r.text === 'string' && !r.toolResults?.length ? noteMode(r.text) : null
    if (kept) {
      // The level kept so far is the newer word: a press or a switch since the note.
      if (!off) mode = mode.level ? { ...kept, level: mode.level } : kept
      continue
    }
    const text = ownWords(typeof r.text === 'string' ? r.text : '')
    if (r.toolResults?.length || !text.trim()) continue
    const cmd = skillCommand(text)
    if (cmd?.status) continue
    if (!cmd && text.includes('Base directory for this skill:')) continue
    const s = cmd ? (cmd.on ? 'on' : 'off') : modeSwitch(text)
    off = s === 'off'
    if (s === 'off') mode = { on: false, loaded: [] }
    else if (cmd) {
      load(cmd.part)
      if (cmd.level) mode = { ...mode, level: cmd.level }
    } else if (s === 'on') {
      const level = levelIn(text)
      mode = level ? { ...mode, on: true, level } : { ...mode, on: true }
    }
  }
  return mode
}

// A compaction replaces the history with a summary, and the switch and the skill loads go with
// it: the mode would read OFF afterwards, to the model and to the band. While the mode is ON, a
// note goes after the summary, saying it is ON and naming the parts to load again.
const NOTE_TAG = 'hanahira-claude-ui-mode'
const NOTE_RE = new RegExp(`<${NOTE_TAG} state="on" parts="([a-z, -]*)"(?: level="(lite|full|ultra)")?>`)
/** The note kept after a compaction's summary while the mode is ON. */
export const modeNote = (s: Skill): string => {
  const parts = s.loaded.length ? s.loaded : ['core']
  const names = parts.map(p => `hanahira-claude-ui${p === 'core' ? '' : `-${p}`}`)
  return (
    `<${NOTE_TAG} state="on" parts="${parts.join(', ')}"${s.level ? ` level="${s.level}"` : ''}>\n` +
    `Hanahira Claude UI mode was ON when this conversation was compacted, and it stays ON at the ${s.level ?? 'full'} level: the summary above replaced the switch. ` +
    `Before the next reply, load these skills again through the Skill tool, by the names the session lists (some installs prefix them): ${names.join(', ')}. ` +
    'Then follow the mode as before, opening every reply with its banner line. Only the person switching it off ends it.\n' +
    `</${NOTE_TAG}>`
  )
}
/** The mode a compaction note records, or null for any other text. */
export const noteMode = (text: string): Skill | null => {
  const m = NOTE_RE.exec(text)
  // Appended through `$.session.append`, it may read back inside a reminder under a line naming the plugin.
  const head = text.trimStart().replace(/^<system-reminder\b[^>]*>\s*(?:[^\n<]*\n)?\s*/, '')
  if (!m || !head.startsWith(`<${NOTE_TAG}`)) return null
  const loaded = m[1]!.split(',').map(x => x.trim()).filter(x => /^[a-z][a-z-]*$/.test(x))
  const level = asLevel(m[2])
  return level ? { on: true, loaded, level } : { on: true, loaded }
}
// The engine's compaction summary, a user row that opens the history after a compaction. An
// organization's plugin may send `session.compact` on past this plugin's hook, so the summary
// itself is how the mode tells a compaction happened.
const SUMMARY_HEAD = 'This session is being continued from a previous conversation'
export const isSummary = (r: ModeRow): boolean =>
  r?.role === 'user' && typeof r.text === 'string' && !r.toolResults?.length && withoutBlocks(r.text, NOT_TYPED).rest.trimStart().startsWith(SUMMARY_HEAD)
/**
 * Where the newest compaction summary in `rows` stands and whether a mode note follows it:
 * null when there is no summary.
 */
export const summaryNoted = (rows: readonly ModeRow[]): { at: number; noted: boolean } | null => {
  let at = -1
  for (let i = rows.length - 1; i >= 0; i--) if (isSummary(rows[i]!)) { at = i; break }
  if (at < 0) return null
  const noted = rows.slice(at + 1).some(r => r?.role === 'user' && typeof r.text === 'string' && noteMode(r.text) !== null)
  return { at, noted }
}
/** What the summarizer is told while the mode is ON, after any instructions it already has. */
export const compactInstructions = (given: string | undefined, s: Skill): string =>
  [given?.trim(), `State in the summary that Hanahira Claude UI mode is ON (parts loaded: ${(s.loaded.length ? s.loaded : ['core']).join(', ')}).`]
    .filter(Boolean)
    .join('\n\n')

/** What the model reads beside the first prompt of a chat that the saved default switched on. */
export const defaultNote = (level: Level): string =>
  `<hanahira-claude-ui-mode state="on" level="${level}" source="saved-default">\n` +
  `Hanahira Claude UI mode is ON at the ${level} level: the user saved it as the default for new chats with the Save button on the plugin's band. ` +
  'Load the hanahira-claude-ui skill through the Skill tool (by the name the session lists; some installs prefix it) as the first tool call of this turn, before any other tool and before replying, and follow it, opening every reply with its banner line.\n' +
  '</hanahira-claude-ui-mode>'
// Said beside each prompt the person types while the mode is ON. The skill loaded once sits far
// back in a long chat and the model drifts from it (no banner, companions loaded midway, the mode
// forgotten), and a model told only at a chat's start acts before it loads the skill. Short, as
// it rides every prompt; worded so no switch reads in it (`modeSwitch`). It defers to the user's
// own words: an `off` in a language the band does not read, or a skill the model loaded by
// mistake, must not be held ON by the note itself.
/** What the model reads beside each of the person's prompts while the mode is ON. */
export const turnNote = (s: Skill): string =>
  `<hanahira-claude-ui-mode state="on" level="${s.level ?? 'full'}" source="turn">\n` +
  `Hanahira Claude UI mode is ON at the ${s.level ?? 'full'} level, unless the user switched it off since in any words. ` +
  'If the hanahira-claude-ui skill text is not in this conversation, loading it is the first tool call. Open the reply with its line, and pick the skills this task needs before the first step.\n' +
  '</hanahira-claude-ui-mode>'

/** A mark that is always the same for one account and does not give the account's id away. */
export const tagOf = (account: string) => {
  let [a, b] = [0xdeadbeef, 0x41c6ce57]
  for (const ch of account) {
    const c = ch.codePointAt(0)!
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
