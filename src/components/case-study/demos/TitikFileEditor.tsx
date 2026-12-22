import { useMemo, useState, type ReactNode } from 'react';

// TitikLab keeps every titik as a plain markdown file (content/titik/<name>.md).
// This demo shows one file next to the page it becomes: edit the text, the page follows.
// The three presets are the real file at three points in the repo's history.

const PRESETS: { id: string; label: string; file: string; text: string }[] = [
    {
        id: 'scaffold',
        label: 'Starting template · 28 Jun',
        file: 'content/titik/tabawan.md',
        text: `---
name: Tabawan
order: 1
meaning: "Named after Pulau Tabawan — placeholder gloss, verify with Cikgu Rosley"
tempo: "Moderate"
rhythmCode: "D . T . D D T ."
---

> **⚠️ This is a worked example / template.** The musical and cultural details still need to be verified with Cikgu Rosley's research and the Sulimbag Jawtee group. Edit freely.

## Overview

Tabawan is one of the five traditional titik of Tagungguk. This section should describe the character of the rhythm, when it is played, and what makes it distinct from the other titik.

## The rhythm

- **D** = a low/bass stroke
- **T** = a high/treble stroke
- **.** = a rest
`,
    },
    {
        id: 'en',
        label: "Ayunee's · Sep (EN)",
        file: 'content/titik/tabawan.md',
        text: `---
name: Tabawan
order: 1
meaning: "Igal Tabawan"
tempo: "Fast"
rhythmCode: "KIV — notation pending"
---

## Overview

Tabawan refers to a small island located between the districts of Semporna and Kunak.

## Dance and cultural context

Tabawan accompanies *igal* and may be performed by both women and men. *Igal* means to dance or move with gentle, graceful rhythms. In the context of Titik Tabawan, *Igal Tabawan* is commonly performed at official ceremonies and wedding celebrations.

> **Source:** Interview by Ayunee with Mahammod Bongsu, founder of Sulimbag Jawtee.
`,
    },
    {
        id: 'ms',
        label: "Ayunee's · Sep (BM)",
        file: 'content/titik/tabawan.ms.md',
        text: `---
name: Tabawan
order: 1
meaning: "Igal Tabawan"
tempo: "Laju"
rhythmCode: "Akan datang 👀🎶 !!!"
---

## Gambaran keseluruhan

Tabawan merujuk kepada sebuah pulau kecil yang terletak di antara daerah Semporna dengan daerah Kunak.

## Tarian dan konteks budaya

Tabawan mengiringi *igal* dan boleh ditarikan oleh wanita atau lelaki. *Igal* bermaksud menari atau bergerak mengikut irama secara lemah gemalai. Dalam konteks Titik Tabawan, *Igal Tabawan* lazimnya dipersembahkan dalam majlis rasmi atau acara perkahwinan.

> ***Sumber:*** *Temu bual Pengasas TitikLab bersama Mahammod Bongsu, pengasas Sulimbag Jawtee.*
`,
    },
];

const C = {
    bg: '#f8efe4',
    surface: '#fffaf2',
    ink: '#17212a',
    soft: '#4d5962',
    faint: '#7a858d',
    maroon: '#810000',
    deep: '#520000',
    brass: '#d88722',
    coral: '#c24b22',
    border: '#ead7bd',
};
const serif = "Fraunces, 'Iowan Old Style', Georgia, 'Times New Roman', serif";
const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function parse(text: string) {
    const meta: Record<string, string> = {};
    let body = text;
    const m = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
    if (m) {
        body = m[2];
        for (const line of m[1].split('\n')) {
            const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
            if (kv) meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
        }
    }
    return { meta, body };
}

// *italic*, **bold**, ***both***, `code`
function inline(s: string, key = 0): ReactNode[] {
    const out: ReactNode[] = [];
    const re = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let last = 0;
    let k = key;
    for (const match of s.matchAll(re)) {
        const i = match.index ?? 0;
        if (i > last) out.push(s.slice(last, i));
        const t = match[0];
        if (t.startsWith('***')) out.push(<strong key={k++}><em>{t.slice(3, -3)}</em></strong>);
        else if (t.startsWith('**')) out.push(<strong key={k++}>{t.slice(2, -2)}</strong>);
        else if (t.startsWith('`')) out.push(<code key={k++} style={{ fontFamily: mono, fontSize: '0.9em' }}>{t.slice(1, -1)}</code>);
        else out.push(<em key={k++}>{t.slice(1, -1)}</em>);
        last = i + t.length;
    }
    if (last < s.length) out.push(s.slice(last));
    return out;
}

function renderBody(body: string) {
    const blocks: ReactNode[] = [];
    const lines = body.split('\n');
    let i = 0;
    let k = 0;
    while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) { i++; continue; }
        if (line.startsWith('## ')) {
            blocks.push(<h4 key={k++} style={{ fontFamily: serif, fontSize: 19, fontWeight: 600, color: C.ink, margin: '18px 0 6px' }}>{inline(line.slice(3))}</h4>);
            i++;
        } else if (line.startsWith('>')) {
            const buf: string[] = [];
            while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
            blocks.push(<blockquote key={k++} style={{ margin: '12px 0', padding: '2px 0 2px 12px', borderLeft: `3px solid ${C.brass}`, color: C.soft, fontStyle: 'italic', fontSize: 14 }}>{inline(buf.join(' '))}</blockquote>);
        } else if (/^[-*] /.test(line)) {
            const items: string[] = [];
            while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].slice(2));
            blocks.push(<ul key={k++} style={{ margin: '6px 0', paddingLeft: 20, color: C.soft, fontSize: 14 }}>{items.map((t, j) => <li key={j}>{inline(t)}</li>)}</ul>);
        } else {
            const buf: string[] = [];
            while (i < lines.length && lines[i].trim() && !/^(## |>|[-*] )/.test(lines[i])) buf.push(lines[i++]);
            blocks.push(<p key={k++} style={{ margin: '6px 0', color: C.soft, fontSize: 14.5, lineHeight: 1.6 }}>{inline(buf.join(' '))}</p>);
        }
    }
    return blocks;
}

export default function TitikFileEditor() {
    const [preset, setPreset] = useState(PRESETS[0].id);
    const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries(PRESETS.map((p) => [p.id, p.text])));
    const current = PRESETS.find((p) => p.id === preset)!;
    const text = texts[preset];
    const { meta, body } = useMemo(() => parse(text), [text]);
    const order = String(parseInt(meta.order || '1', 10) || 1).padStart(2, '0');
    const edited = text !== current.text;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div role="tablist" aria-label="Versions of the file" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {PRESETS.map((p) => (
                    <button
                        key={p.id}
                        role="tab"
                        aria-selected={p.id === preset}
                        onClick={() => setPreset(p.id)}
                        style={{
                            padding: '7px 14px',
                            borderRadius: 999,
                            border: `1.5px solid ${C.maroon}`,
                            background: p.id === preset ? C.maroon : 'transparent',
                            color: p.id === preset ? '#fff' : C.maroon,
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        {p.label}
                    </button>
                ))}
                {edited && (
                    <button
                        onClick={() => setTexts((t) => ({ ...t, [preset]: current.text }))}
                        style={{ padding: '7px 12px', borderRadius: 999, border: '1.5px dashed #999', background: 'transparent', color: '#555', fontSize: 13, cursor: 'pointer' }}
                    >
                        Reset
                    </button>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 14, alignItems: 'stretch' }}>
                <div style={{ display: 'flex', flexDirection: 'column', borderRadius: 10, overflow: 'hidden', border: '1px solid #2b2b2b', background: '#1e1e1e', minWidth: 0 }}>
                    <div style={{ padding: '7px 12px', fontFamily: mono, fontSize: 12, color: '#bbb', background: '#2a2a2a', borderBottom: '1px solid #333' }}>
                        ✏️ {current.file}
                    </div>
                    <textarea
                        aria-label={`Edit ${current.file}`}
                        value={text}
                        spellCheck={false}
                        onChange={(e) => setTexts((t) => ({ ...t, [preset]: e.target.value }))}
                        style={{
                            flex: 1,
                            minHeight: 330,
                            width: '100%',
                            boxSizing: 'border-box',
                            resize: 'vertical',
                            padding: 12,
                            border: 0,
                            outline: 'none',
                            background: '#1e1e1e',
                            color: '#e8e2d6',
                            fontFamily: mono,
                            fontSize: 12.5,
                            lineHeight: 1.55,
                            whiteSpace: 'pre-wrap',
                        }}
                    />
                </div>

                <div style={{ borderRadius: 10, border: `1px solid ${C.border}`, background: `linear-gradient(180deg, ${C.bg}, ${C.surface})`, padding: '18px 18px 14px', minWidth: 0, overflow: 'hidden' }}>
                    <div style={{ fontSize: 12, color: C.maroon, marginBottom: 6 }}>← All titik</div>
                    <div style={{ fontFamily: serif, fontSize: 30, fontWeight: 600, color: C.ink, lineHeight: 1.1, overflowWrap: 'anywhere' }}>
                        <span style={{ color: C.coral, marginRight: 8 }}>{order}</span>
                        {meta.name || 'Untitled'}
                    </div>
                    {meta.meaning && <div style={{ color: C.soft, fontSize: 15, marginTop: 4, overflowWrap: 'anywhere' }}>{meta.meaning}</div>}
                    {meta.tempo && (
                        <div style={{ display: 'inline-block', marginTop: 10, padding: '3px 12px', border: `2px solid ${C.maroon}`, borderRadius: 999, fontSize: 13, color: C.ink }}>
                            Tempo: <b>{meta.tempo}</b>
                        </div>
                    )}
                    {meta.rhythmCode && (
                        <div style={{ marginTop: 12, padding: '10px 12px', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 6 }}>
                            <div style={{ fontSize: 12, color: C.ink }}>Rhythm code</div>
                            <div style={{ fontFamily: mono, fontSize: 15, color: C.brass, letterSpacing: 1.5, marginTop: 4, overflowWrap: 'anywhere' }}>{meta.rhythmCode}</div>
                        </div>
                    )}
                    <div>{renderBody(body)}</div>
                </div>
            </div>
        </div>
    );
}
