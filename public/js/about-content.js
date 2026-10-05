function renderAboutBlocks(description, headingLevel = 2) {
  const headingTag = headingLevel === 3 ? 'h3' : 'h2';
  const blocks = String(description || '').split(/\n\s*\n/).map(block => block.trim()).filter(Boolean);

  return blocks.map(block => {
    if (block.startsWith('## ')) {
      return `<${headingTag} data-scroll-reveal>${escapeHtml(block.slice(3))}</${headingTag}>`;
    }

    const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length && lines.every(line => line.startsWith('- '))) {
      return `<ul data-scroll-reveal>${lines.map(line => `<li>${escapeHtml(line.slice(2))}</li>`).join('')}</ul>`;
    }

    return `<p data-scroll-reveal>${lines.map(escapeHtml).join('<br>')}</p>`;
  });
}