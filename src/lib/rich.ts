// Tiny inline markup for case-study props (strings in MDX/frontmatter):
//   **bold**   ==accent highlight==   __Mogra word__   ~~script aside~~   [text](url)
// Escapes HTML first, so props can't inject markup.
export function rich(input: string | undefined | null): string {
    if (!input) return '';
    let s = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t, u) => {
        const ext = /^https?:/.test(u);
        return `<a href="${u.replace(/"/g, '%22')}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${t}</a>`;
    });
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/==(.+?)==/g, '<span class="cs-hl">$1</span>');
    s = s.replace(/__(.+?)__/g, '<span class="cs-mogra">$1</span>');
    s = s.replace(/~~(.+?)~~/g, '<span class="cs-hl--script">$1</span>');
    return s;
}
