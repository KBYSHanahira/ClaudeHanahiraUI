// The controls the band and the settings page share.
import type { EngineInterface } from 'claude-code'

import { HUE, INK } from './chat'
import { switchSvgs } from './hud'

// Every control on the band is a real Button, so the pointer, the focus and the press need no
// picture laid over them. On a surface that draws pictures a control is a picture (the level
// switch's segments, Save) with a chromeless Button of blanks laid over it (a Button holds text
// alone); elsewhere it is plain text: quiet at rest, clay under the pointer, the one in use a lit
// plate.
export type Kit = Pick<ReturnType<EngineInterface['ui']['resolve']>, 'Box' | 'Button' | 'Text'> & {
  Svg: ReturnType<EngineInterface['ui']['resolve']> extends infer T ? (T extends { Svg: infer S } ? S : never) | null : never
}
const PLATE = { lit: HUE.clay, litHover: HUE.sand, text: '#d9d7cf' } as const
export type PressArg = Parameters<Parameters<Kit['Button']>[0]['onPress']>[0]
// The app sizes its hover box by the Button's text, not by the picture under it: 35 px for four
// blanks, measured on Desktop on 2026-12-22, a blank about 3.6 px. So as many blanks as fill the
// picture but for 2 px a side; the Button is centred, so what the estimate misses is even.
const blanksFor = (width: number) => '\u00a0'.repeat(Math.max(1, Math.floor((width - 4 - 20.6) / 3.6)))
export const pictureButton = (
  { Box, Button, Text, Svg }: Kit,
  o: { key: string; title: string; alt: string; art: { svg: string; width: number; height: number }; onPress: (press: PressArg) => void },
) =>
  Svg ? (
    <Box key={`${o.key}-plate`} position="relative" flexShrink={0}>
      <Svg source={o.art.svg} alt={o.alt} width={o.art.width} height={o.art.height} />
      <Box position="absolute" top={0} left={0} right={0} bottom={0} justifyContent="center" overflow="hidden">
        <Button key={o.key} label={o.title} plain onPress={o.onPress}>
          <Text color="#00000000">{blanksFor(o.art.width)}</Text>
        </Button>
      </Box>
    </Box>
  ) : null
export const plateButton = (
  { Box, Button, Text }: Kit,
  o: { key: string; label: string; title: string; lit?: boolean; litColor?: string; tone?: string; onPress: (press: PressArg) => void },
) => {
  const plate = o.lit ? (o.litColor ?? PLATE.lit) : null
  return (
    <Box key={`${o.key}-plate`} flexShrink={0}>
      <Button key={o.key} label={o.title} plain onPress={o.onPress}>
        <Text
          color={plate ? HUE.night : (o.tone ?? PLATE.text)}
          bold={Boolean(plate)}
          {...(plate ? { backgroundColor: plate } : {})}
          hover={plate ? { backgroundColor: PLATE.litHover } : { color: HUE.clay }}
        >
          {` ${o.label} `}
        </Text>
      </Button>
    </Box>
  )
}

/** One switch of a few words, the one in use lit. `alt` and `title` name each seat to the reader and the pointer. */
export const switchRow = (
  kit: Kit,
  o: { seats: { key: string; word: string; title: string }[]; lit: number; quiet?: boolean; picked?: number | null; seat?: number; onPress: (i: number) => void },
) => {
  const { Box, Svg } = kit
  const litColor = o.quiet ? INK.detail : undefined
  if (!Svg)
    return (
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" columnGap={1} flexShrink={0}>
        {o.seats.map((s, i) => plateButton(kit, { key: s.key, label: s.word, title: s.title, tone: INK.detail, lit: i === o.lit, litColor, onPress: () => o.onPress(i) }))}
      </Box>
    )
  const art = switchSvgs(o.seats.map(s => s.word), o.lit, { litColor, picked: o.picked, seat: o.seat })
  return (
    <Box flexDirection="column" flexShrink={0}>
      <Svg source={art.top.svg} alt="switch" width={art.top.width} height={art.top.height} />
      <Box flexDirection="row" flexWrap="nowrap" flexShrink={0}>
        {o.seats.map((s, i) => pictureButton(kit, { key: s.key, title: s.title, alt: i === o.lit ? `${s.word}, in use` : s.word, art: art.seats[i]!, onPress: () => o.onPress(i) }))}
      </Box>
      <Svg source={art.bottom.svg} alt="switch edge" width={art.bottom.width} height={art.bottom.height} />
    </Box>
  )
}
