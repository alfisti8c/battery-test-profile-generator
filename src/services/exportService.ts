import { marked } from 'marked';
import { buildProcedureDocxBlob } from './wordExport.ts';
import { profileToEsdYaml } from './esdYamlExport.ts';
import type { TestProfile } from '../types/testProfile.ts';

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAsMarkdown(text: string, filename?: string): void {
  downloadBlob(text, filename ?? 'test-procedure.md', 'text/markdown;charset=utf-8');
}

export function exportAsPlainText(text: string, filename?: string): void {
  const plain = text
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\|/g, '\t')
    .replace(/---+/g, '─'.repeat(40));

  downloadBlob(plain, filename ?? 'test-procedure.txt', 'text/plain;charset=utf-8');
}

export function exportAsYaml(profile: TestProfile, filename?: string): void {
  const yamlContent = profileToEsdYaml(profile);
  const safeName = profile.name.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_').trim() || 'test_profile';
  downloadBlob(
    yamlContent,
    filename ?? `${safeName}.yaml`,
    'application/yaml;charset=utf-8',
  );
}

export async function exportAsHtml(markdownText: string, filename?: string): Promise<void> {
  const htmlBody = await marked(markdownText);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Battery Test Procedure</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 900px; margin: 2rem auto; padding: 0 1rem; color: #1f2937; line-height: 1.6; }
    h1 { font-size: 1.5rem; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.5rem; }
    h2 { font-size: 1.25rem; margin-top: 2rem; color: #374151; }
    h3 { font-size: 1.1rem; color: #4b5563; }
    table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
    th, td { border: 1px solid #d1d5db; padding: 0.5rem 0.75rem; text-align: left; font-size: 0.875rem; }
    th { background: #f3f4f6; font-weight: 600; }
    hr { border: none; border-top: 1px solid #e5e7eb; margin: 1.5rem 0; }
    code { background: #f3f4f6; padding: 0.125rem 0.375rem; border-radius: 0.25rem; }
    @media print { body { max-width: none; margin: 0; } }
  </style>
</head>
<body>
${htmlBody}
</body>
</html>`;

  downloadBlob(fullHtml, filename ?? 'test-procedure.html', 'text/html;charset=utf-8');
}

export async function exportAsWord(markdownText: string, filename?: string): Promise<void> {
  const blob = await buildProcedureDocxBlob(markdownText, filename?.replace(/\.docx$/i, '') ?? 'Battery Test Procedure');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename?.endsWith('.docx') ? filename : `${filename ?? 'test-procedure'}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
