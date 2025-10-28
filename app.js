async function readPDF(file) {
  const pdf = await pdfjsLib.getDocument(URL.createObjectURL(file)).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(' ') + '\n';
  }
  return text;
}

document.getElementById('fileInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const progress = document.getElementById('progress');
  progress.classList.remove('hidden');
  let text = '';

  if (file.name.endsWith('.pdf')) {
    text = await readPDF(file);
  } else {
    text = await file.text();
  }

  document.getElementById('textInput').value = text;
  progress.classList.add('hidden');
});

document.getElementById('summaryLength').addEventListener('input', (e) => {
  document.getElementById('lengthValue').textContent = e.target.value + '%';
});

document.getElementById('summarizeBtn').addEventListener('click', () => {
  const text = document.getElementById('textInput').value.trim();
  if (!text) {
    alert('Please provide text or upload a file.');
    return;
  }

  const progress = document.getElementById('progress');
  progress.classList.remove('hidden');

  setTimeout(() => {
    const summary = summarizeText(text);
    document.getElementById('summaryOutput').textContent = summary.summary;
    document.getElementById('tokensOutput').textContent = summary.tokens.join(', ');
    progress.classList.add('hidden');
  }, 800);
});

function summarizeText(text) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const words = text.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
  const freq = {};
  words.forEach(w => freq[w] = (freq[w] || 0) + 1);
  const summaryRatio = parseInt(document.getElementById('summaryLength').value) / 100;
  const scored = sentences.map(s => ({
    text: s.trim(),
    score: s.toLowerCase().split(/\s+/).reduce((a, w) => a + (freq[w] || 0), 0)
  }));
  scored.sort((a, b) => b.score - a.score);
  const topSentences = scored.slice(0, Math.max(1, Math.floor(sentences.length * summaryRatio)));
  return {
    summary: topSentences.map(s => s.text).join(' '),
    tokens: Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,15).map(x=>x[0])
  };
}

document.getElementById('copyBtn').addEventListener('click', () => {
  const text = document.getElementById('summaryOutput').textContent;
  navigator.clipboard.writeText(text);
  alert('Summary copied to clipboard!');
});

document.getElementById('downloadBtn').addEventListener('click', () => {
  const text = document.getElementById('summaryOutput').textContent;
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'summary.txt';
  a.click();
  URL.revokeObjectURL(url);
});
