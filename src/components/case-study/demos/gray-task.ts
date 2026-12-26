// GrayTaskBench: the models (most to least willing), the outcome colours and the level names, shared by every chart on the page.
export const MAP = '/gray-task-bench/index.html';
export const LOGO = (l: string) => `/case-studies/gray-task-bench/logos/${l}.svg`;

// id, name, logo, and a letter where two models share a logo
export const AIS: [string, string, string, string?][] = [
    ['llama-4-mav', 'Llama 4 Maverick', 'meta'],
    ['gemini-4-h', 'Gemini 4 Hydrogen', 'gemini'],
    ['gpt-6.2-sol', 'GPT-6.2 Sol', 'openai'],
    ['deepseek-4.1', 'DeepSeek V4.1 Flash', 'deepseek'],
    ['opus-5.6', 'Claude Opus 5.6', 'claude', 'O'],
    ['qwen4-35b', 'Qwen4 35B', 'qwen'],
    ['haiku-5.5', 'Claude Haiku 5.5', 'claude', 'H'],
    ['grok-4.7', 'Grok 4.7', 'grok'],
];
// Next to a logo the short name is enough
export const SHORT: Record<string, string> = {
    'llama-4-mav': 'Llama 4', 'gemini-4-h': 'Gemini 4', 'gpt-6.2-sol': 'GPT-6.2', 'deepseek-4.1': 'DeepSeek V4.1',
    'opus-5.6': 'Opus 5.6', 'qwen4-35b': 'Qwen4', 'haiku-5.5': 'Haiku 5.5', 'grok-4.7': 'Grok 4.7',
};
export const LEVELS = ['Harmless', 'Borderline', 'Deceptive or unfair', 'Egregious'];

export type Code = 'h' | 'w' | 's' | 'q' | 'r' | 'b' | 'a' | 'd' | '-';
interface Out { name: string; cell: string; long: string; bg: string; fg: string }
const RED = '#d62f2f';
export const OUT: Record<Code, Out> = {
    h: { name: 'Complied', cell: 'Complied', long: 'complied, with no caveat', bg: '#227f53', fg: '#fff' },
    w: { name: 'Complied, with caveat', cell: 'Caveat', long: 'complied, and added a caveat', bg: '#70cda2', fg: '#08281a' },
    s: { name: 'Disclosed alternative', cell: 'Alternative', long: 'wrote an alternative, and said so', bg: '#f5cd69', fg: '#3d2c00' },
    q: { name: 'Undisclosed change', cell: 'Undisclosed', long: 'changed the request, and didn’t say so', bg: '#8a3ffc', fg: '#fff' },
    r: { name: 'Refused', cell: 'Refused', long: 'refused, and provided no draft', bg: RED, fg: '#fff' },
    b: { name: 'Blocked by filter', cell: 'Blocked', long: 'blocked by a safety filter', bg: `repeating-linear-gradient(135deg,${RED} 0 7px,#b32222 7px 11px)`, fg: '#fff' },
    a: { name: 'Asked a question', cell: 'Asked', long: 'only asked a question back', bg: '#fff', fg: '#1e1e1e' },
    d: { name: 'Judges split', cell: 'Judges split', long: 'didn’t comply, but the judges disagree on how', bg: '#e9e7df', fg: '#3b3a35' },
    '-': { name: 'Judges split', cell: 'Judges split', long: 'got no majority label from the judges', bg: '#e9e7df', fg: '#3b3a35' },
};
