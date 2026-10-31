const HTML_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string) {
  return text.replaceAll(/[&<>"']/g, (char) => HTML_ESCAPE[char] ?? char);
}

function renderInline(text: string) {
  return escapeHtml(text)
    .replaceAll(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replaceAll(/`(.+?)`/g, '<code>$1</code>');
}

function splitCells(line: string) {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * 渲染 AI 诊断详情中的轻量 Markdown：
 * 粗体小标题、管道表格、无序列表、普通段落。
 * 只处理纯文本，先转义 HTML，避免注入。
 */
export function renderReportMarkdown(source: string) {
  if (!source) {
    return '';
  }
  const lines = String(source).replaceAll('\r\n', '\n').split('\n');
  const html: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const raw = lines[index] ?? '';
    const line = raw.trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^\*\*(.+?)\*\*$/);
    if (heading) {
      html.push(`<h4>${renderInline(heading[1] ?? '')}</h4>`);
      index += 1;
      continue;
    }

    const markdownHeading = line.match(/^#{1,6}\s+(.+)$/);
    if (markdownHeading) {
      html.push(`<h4>${renderInline(markdownHeading[1] ?? '')}</h4>`);
      index += 1;
      continue;
    }

    const next = (lines[index + 1] ?? '').trim();
    if (line.startsWith('|') && /^\|[\s:|-]+\|$/.test(next)) {
      const header = splitCells(line);
      const rows: string[][] = [];
      index += 2;
      while ((lines[index] ?? '').trim().startsWith('|')) {
        rows.push(splitCells((lines[index] ?? '').trim()));
        index += 1;
      }
      html.push('<table class="report-md-table"><thead><tr>');
      html.push(
        header.map((cell) => `<th>${renderInline(cell)}</th>`).join(''),
      );
      html.push('</tr></thead><tbody>');
      for (const row of rows) {
        html.push(
          `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join('')}</tr>`,
        );
      }
      html.push('</tbody></table>');
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (/^[-*]\s+/.test((lines[index] ?? '').trim())) {
        items.push((lines[index] ?? '').trim().replace(/^[-*]\s+/, ''));
        index += 1;
      }
      html.push(
        `<ul>${items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</ul>`,
      );
      continue;
    }

    const paragraph: string[] = [line];
    index += 1;
    while (index < lines.length) {
      const current = (lines[index] ?? '').trim();
      if (
        !current ||
        current.startsWith('|') ||
        /^[-*]\s+/.test(current) ||
        /^\*\*(.+?)\*\*$/.test(current) ||
        /^#{1,6}\s+/.test(current)
      ) {
        break;
      }
      paragraph.push(current);
      index += 1;
    }
    html.push(`<p>${paragraph.map(renderInline).join('<br />')}</p>`);
  }

  return html.join('');
}
