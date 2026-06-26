import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  HeadingLevel,
  WidthType,
  BorderStyle,
  ShadingType,
} from 'docx';
import { marked } from 'marked';
import type { Token, Tokens } from 'marked';

const HEADING_LEVELS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
  HeadingLevel.HEADING_6,
] as const;

function headingLevelForDepth(depth: number): (typeof HEADING_LEVELS)[number] {
  return HEADING_LEVELS[Math.min(Math.max(depth, 1), 6) - 1];
}

function inlineToRuns(tokens: Token[] | undefined, opts: { bold?: boolean; italics?: boolean } = {}): TextRun[] {
  if (!tokens?.length) return [];
  const runs: TextRun[] = [];
  for (const t of tokens) {
    switch (t.type) {
      case 'text':
      case 'escape':
        runs.push(
          new TextRun({
            text: (t as Tokens.Text).text,
            bold: opts.bold,
            italics: opts.italics,
          }),
        );
        break;
      case 'strong':
        runs.push(...inlineToRuns((t as Tokens.Strong).tokens, { ...opts, bold: true }));
        break;
      case 'em':
        runs.push(...inlineToRuns((t as Tokens.Em).tokens, { ...opts, italics: true }));
        break;
      case 'codespan':
        runs.push(
          new TextRun({
            text: (t as Tokens.Codespan).text,
            font: 'Consolas',
            shading: { type: ShadingType.CLEAR, fill: 'F3F4F6' },
          }),
        );
        break;
      case 'br':
        runs.push(new TextRun({ break: 1 }));
        break;
      case 'link':
        runs.push(
          new TextRun({
            text: (t as Tokens.Link).text,
            bold: opts.bold,
            italics: opts.italics,
          }),
        );
        break;
      case 'del':
        runs.push(
          new TextRun({
            text: (t as Tokens.Del).text,
            strike: true,
            bold: opts.bold,
            italics: opts.italics,
          }),
        );
        break;
      default:
        if ('text' in t && typeof (t as { text?: string }).text === 'string') {
          runs.push(
            new TextRun({
              text: (t as { text: string }).text,
              bold: opts.bold,
              italics: opts.italics,
            }),
          );
        }
        break;
    }
  }
  return runs;
}

function cellParagraph(cell: Tokens.TableCell): Paragraph {
  const runs = inlineToRuns(cell.tokens);
  return new Paragraph({
    children: runs.length ? runs : [new TextRun({ text: cell.text || '' })],
  });
}

function markdownToDocxChildren(markdown: string): (Paragraph | Table)[] {
  const tokens = marked.lexer(markdown);
  const children: (Paragraph | Table)[] = [];

  for (const token of tokens) {
    switch (token.type) {
      case 'heading': {
        const h = token as Tokens.Heading;
        const runs = inlineToRuns(h.tokens);
        children.push(
          new Paragraph({
            heading: headingLevelForDepth(h.depth),
            children: runs.length ? runs : [new TextRun({ text: h.text })],
            spacing: { after: 120 },
          }),
        );
        break;
      }
      case 'paragraph': {
        const p = token as Tokens.Paragraph;
        const runs = inlineToRuns(p.tokens);
        children.push(
          new Paragraph({
            children: runs.length ? runs : [new TextRun({ text: p.text || '' })],
            spacing: { after: 120 },
          }),
        );
        break;
      }
      case 'table': {
        const tbl = token as Tokens.Table;
        const colCount = tbl.header.length;
        const pct = Math.floor(100 / Math.max(colCount, 1));
        const headerRow = new TableRow({
          children: tbl.header.map(
            (cell) =>
              new TableCell({
                children: [cellParagraph(cell)],
                width: { size: pct, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: 'F3F4F6' },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                },
              }),
          ),
        });
        const bodyRows = tbl.rows.map(
          (row) =>
            new TableRow({
              children: row.map(
                (cell) =>
                  new TableCell({
                    children: [cellParagraph(cell)],
                    width: { size: pct, type: WidthType.PERCENTAGE },
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                      bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                      left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                      right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
                    },
                  }),
              ),
            }),
        );
        children.push(
          new Table({
            rows: [headerRow, ...bodyRows],
            width: { size: 100, type: WidthType.PERCENTAGE },
            margins: { top: 80, bottom: 200, left: 80, right: 80 },
          }),
        );
        break;
      }
      case 'hr':
        children.push(
          new Paragraph({
            border: {
              bottom: { color: 'E5E7EB', space: 1, style: BorderStyle.SINGLE, size: 6 },
            },
            spacing: { after: 200 },
          }),
        );
        break;
      case 'code': {
        const c = token as Tokens.Code;
        children.push(
          new Paragraph({
            children: [new TextRun({ text: c.text, font: 'Consolas' })],
            shading: { type: ShadingType.CLEAR, fill: 'F3F4F6' },
            spacing: { after: 120 },
          }),
        );
        break;
      }
      case 'list': {
        const list = token as Tokens.List;
        const startNum = typeof list.start === 'number' ? list.start : 1;
        list.items.forEach((item, i) => {
          const runs = inlineToRuns(item.tokens);
          const prefix = list.ordered ? `${startNum + i}. ` : '• ';
          children.push(
            new Paragraph({
              children: [new TextRun({ text: prefix }), ...(runs.length ? runs : [new TextRun({ text: item.text })])],
              spacing: { after: 80 },
              indent: { left: 360 },
            }),
          );
        });
        break;
      }
      case 'blockquote': {
        const bq = token as Tokens.Blockquote;
        const runs = inlineToRuns(bq.tokens);
        children.push(
          new Paragraph({
            children: runs.length ? runs : [new TextRun({ text: bq.text })],
            indent: { left: 720 },
            spacing: { after: 120 },
            border: {
              left: { color: 'D1D5DB', space: 8, style: BorderStyle.SINGLE, size: 12 },
            },
          }),
        );
        break;
      }
      case 'space':
        break;
      default:
        break;
    }
  }

  return children;
}

export async function buildProcedureDocxBlob(markdown: string, title?: string): Promise<Blob> {
  const children = markdownToDocxChildren(markdown);
  const doc = new Document({
    title: title ?? 'Battery Test Procedure',
    creator: 'Battery Test Profile Generator',
    description: 'Generated test procedure',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children: children.length ? children : [new Paragraph({ children: [new TextRun('(No procedure content)')] })],
      },
    ],
  });

  return Packer.toBlob(doc);
}
