import type { CSSProperties } from 'react'

/**
 * A heading line that rises in character by character, the way the intro's
 * `[data-split]` headings do (`src/site/intro.js`): words stay whole on a line
 * (`.w`), each character (`.ch`) carries its index in `--ci` and
 * `src/workstation/motion.css` staggers it. A line break in `text` starts a new
 * line. Screen readers get the plain text once; the split copy is hidden from them.
 * It replays when the text changes, so pass the heading's own text only.
 */
export function SplitText({ text }: { text: string }) {
  const lines = text.split('\n')
  let index = 0

  return (
    <>
      <span className="sr-only">{lines.join(' ')}</span>
      <span key={text} className="ws-split" aria-hidden="true">
        {lines.map((line, lineIndex) => (
          <span key={lineIndex} className="ws-split-line">
            {line.split(/(\s+)/).map((part, partIndex) => {
              if (!part) return null
              if (/^\s+$/.test(part)) return ' '
              return (
                <span key={partIndex} className="w">
                  {Array.from(part).map((char, charIndex) => (
                    <span key={charIndex} className="ch" style={{ '--ci': index++ } as CSSProperties}>
                      {char}
                    </span>
                  ))}
                </span>
              )
            })}
          </span>
        ))}
      </span>
    </>
  )
}
