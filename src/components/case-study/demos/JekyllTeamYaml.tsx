import { useMemo, useState } from 'react';

// DSC UTP kept its Core Team in _data/team.yml, and _includes/team.html looped over it
// ({% for person in site.data.team %}) to print one card per person. This demo is that loop:
// edit the YAML on the left and the cards on the right follow. The first entry is the real one
// from the repo; the second is a blank slot for the visitor.

const REAL = `- name: Muhammad Fathy Rashad
  position: Tech Manager
  image: rashad.png
  linkedin: https://www.linkedin.com/in/mfathyrashad
  github: https://github.com/mfrashad
  dev: https://dev.to/mfrashad
  medium: https://medium.com/@mfrashad`;

const START = `${REAL}
- name: Your Name
  position: New Member
  github: https://github.com/you`;

const NEW_ENTRY = `
- name: Another Member
  position: Event Crew
  linkedin: https://linkedin.com/in/someone`;

const C = {
    blue: '#4285f4',
    red: '#ea4335',
    yellow: '#fbbc04',
    green: '#34a853',
    ink: '#212121',
    soft: '#616161',
    page: '#f5f5f5',
    code: '#1e2430',
};
const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const sans = "Montserrat, 'Helvetica Neue', Arial, sans-serif";

type Person = Record<string, string>;

function parse(text: string): { people: Person[]; bad: number[] } {
    const people: Person[] = [];
    const bad: number[] = [];
    text.split('\n').forEach((raw, i) => {
        if (!raw.trim() || raw.trim().startsWith('#')) return;
        const item = raw.match(/^-\s+([A-Za-z_]+):\s*(.*)$/);
        const field = raw.match(/^\s+([A-Za-z_]+):\s*(.*)$/);
        if (item) people.push({ [item[1]]: item[2].trim() });
        else if (field && people.length) people[people.length - 1][field[1]] = field[2].trim();
        else bad.push(i + 1);
    });
    return { people, bad };
}

const SOCIALS: { key: string; label: string; color: string }[] = [
    { key: 'linkedin', label: 'in', color: '#0a66c2' },
    { key: 'github', label: 'GH', color: '#24292e' },
    { key: 'facebook', label: 'f', color: '#1877f2' },
    { key: 'dev', label: 'DEV', color: '#0a0a0a' },
    { key: 'medium', label: 'M', color: '#00ab6c' },
];
const DOTS = [C.blue, C.red, C.yellow, C.green];

function initials(name = '') {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
}

function Card({ p, i }: { p: Person; i: number }) {
    const photo = p.image === 'rashad.png' ? '/case-studies/dsc-utp/rashad-card.webp' : null;
    return (
        <div style={{ width: 150, background: '#fff', borderRadius: 4, boxShadow: '0 2px 5px rgba(0,0,0,.16), 0 2px 10px rgba(0,0,0,.12)', overflow: 'hidden', fontFamily: sans, textAlign: 'center' }}>
            {photo ? (
                <img src={photo} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} />
            ) : (
                <div style={{ width: '100%', aspectRatio: '1', background: DOTS[i % 4], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 700 }}>{initials(p.name)}</div>
            )}
            <div style={{ padding: '12px 8px 14px' }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.ink, lineHeight: 1.25, minHeight: 16 }}>{p.position || <span style={{ color: '#bbb' }}>no position</span>}</div>
                <div style={{ fontSize: 12, color: C.soft, marginTop: 6, lineHeight: 1.3 }}>{p.name || '(no name)'}</div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10, minHeight: 16 }}>
                    {SOCIALS.filter((s) => p[s.key]).map((s) => (
                        <span key={s.key} title={p[s.key]} style={{ fontSize: 10, fontWeight: 800, color: s.color, fontFamily: 'Arial, sans-serif' }}>{s.label}</span>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function JekyllTeamYaml() {
    const [text, setText] = useState(START);
    const { people, bad } = useMemo(() => parse(text), [text]);
    const btn = (primary: boolean) => ({
        padding: '7px 14px',
        borderRadius: 999,
        border: `1.5px solid ${C.blue}`,
        background: primary ? C.blue : 'transparent',
        color: primary ? '#fff' : C.blue,
        fontSize: 13,
        fontWeight: 600,
        cursor: 'pointer',
    });

    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button style={btn(true)} onClick={() => setText((t) => t.replace(/\s*$/, '') + NEW_ENTRY)}>+ Add a member</button>
                    {text !== START && <button style={btn(false)} onClick={() => setText(START)}>Reset</button>}
                </div>
                <div style={{ background: C.code, borderRadius: 10, overflow: 'hidden' }}>
                    <div style={{ padding: '8px 12px', fontFamily: mono, fontSize: 12, color: '#9aa4b2', borderBottom: '1px solid #2e3646' }}>_data/team.yml</div>
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        spellCheck={false}
                        aria-label="Edit _data/team.yml"
                        wrap="off"
                        style={{ width: '100%', boxSizing: 'border-box', minHeight: 260, resize: 'vertical', background: 'transparent', color: '#e6edf3', border: 0, outline: 'none', padding: 12, fontFamily: mono, fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre', overflowX: 'auto' }}
                    />
                </div>
                <div style={{ fontSize: 12.5, color: bad.length ? C.red : C.soft, fontFamily: mono }}>
                    {bad.length ? `Line ${bad.join(', ')} is not "key: value"` : `${people.length} ${people.length === 1 ? 'entry' : 'entries'} → ${people.length} ${people.length === 1 ? 'card' : 'cards'}`}
                </div>
            </div>
            <div style={{ flex: '1 1 300px', minWidth: 0, background: C.page, borderRadius: 10, padding: 16 }}>
                <div style={{ fontFamily: mono, fontSize: 11.5, color: '#888', marginBottom: 6 }}>{'{% for person in site.data.team %}'}</div>
                <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 20, color: '#4f4f4f', textAlign: 'center', margin: '6px 0 14px' }}>Core Team</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center' }}>
                    {people.map((p, i) => <Card key={i} p={p} i={i} />)}
                </div>
                <div style={{ fontFamily: mono, fontSize: 11.5, color: '#888', marginTop: 10 }}>{'{% endfor %}'}</div>
            </div>
        </div>
    );
}
