import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
} from 'docx';
import type {
  AuditLog,
  Language,
  Transaction,
  UserProfile,
} from '@/types/finance';
import { t } from '@/lib/i18n';

interface ExportPayload {
  lang: Language;
  scope: 'income_rent' | 'full';
  transactions: Transaction[];
  users?: UserProfile[];
  auditLogs?: AuditLog[];
  rentPercentage: number;
}

function filterTx(txs: Transaction[], scope: 'income_rent' | 'full') {
  if (scope === 'income_rent') {
    return txs.filter((x) => x.type === 'income' || x.type === 'rent');
  }
  return txs;
}

export function exportToExcel(payload: ExportPayload) {
  const { lang, scope, transactions, users = [], auditLogs = [], rentPercentage } = payload;
  const wb = XLSX.utils.book_new();
  const rows = filterTx(transactions, scope);

  const txSheetData = rows.map((tx) => ({
    [t(lang, 'date')]: tx.occurred_on,
    [t(lang, 'user')]: tx.user_email ?? '',
    [t(lang, 'title')]: tx.title,
    [t(lang, 'category')]: tx.category,
    [t(lang, 'type')]: t(lang, tx.type),
    [t(lang, 'amount')]: Number(tx.amount),
  }));

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(txSheetData),
    scope === 'income_rent' ? 'Income_Rent' : 'Transactions'
  );

  if (scope === 'full') {
    const userSheet = users.map((u) => ({
      [t(lang, 'fullName')]: u.full_name ?? '',
      [t(lang, 'email')]: u.email,
      [t(lang, 'role')]: u.role,
      [t(lang, 'date')]: u.created_at.slice(0, 10),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(userSheet), 'Users');

    const logSheet = auditLogs.map((l) => ({
      [t(lang, 'date')]: new Date(l.created_at).toLocaleString(),
      [t(lang, 'user')]: l.actor_email,
      [t(lang, 'action')]: l.action,
      Details: l.details ?? '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(logSheet), 'Audit_Logs');

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet([{ [t(lang, 'rentPercentage')]: rentPercentage }]),
      'Settings'
    );
  }

  XLSX.writeFile(wb, `FinControlPro_${scope}_${lang}.xlsx`);
}

export function exportToPdf(payload: ExportPayload) {
  const { lang, scope, transactions, users = [], auditLogs = [], rentPercentage } = payload;
  const doc = new jsPDF();
  const rows = filterTx(transactions, scope);

  doc.setFontSize(16);
  doc.text(
    `FinControl Pro - ${scope === 'income_rent' ? t(lang, 'downloadIncomeRent') : t(lang, 'downloadFullSystem')}`,
    14,
    16
  );
  doc.setFontSize(10);
  doc.text(`${t(lang, 'rentPercentage')}: ${rentPercentage}%`, 14, 24);

  autoTable(doc, {
    startY: 30,
    head: [[t(lang, 'date'), t(lang, 'user'), t(lang, 'title'), t(lang, 'type'), t(lang, 'amount')]],
    body: rows.map((tx) => [
      tx.occurred_on,
      tx.user_email ?? '',
      tx.title,
      t(lang, tx.type),
      String(tx.amount),
    ]),
  });

  if (scope === 'full' && users.length > 0) {
    autoTable(doc, {
      head: [[t(lang, 'fullName'), t(lang, 'email'), t(lang, 'role')]],
      body: users.map((u) => [u.full_name ?? '', u.email, u.role]),
    });
  }

  if (scope === 'full' && auditLogs.length > 0) {
    autoTable(doc, {
      head: [[t(lang, 'date'), t(lang, 'user'), t(lang, 'action'), 'Details']],
      body: auditLogs.slice(0, 100).map((l) => [
        new Date(l.created_at).toLocaleString(),
        l.actor_email,
        l.action,
        l.details ?? '',
      ]),
    });
  }

  doc.save(`FinControlPro_${scope}_${lang}.pdf`);
}

export async function exportToDocx(payload: ExportPayload) {
  const { lang, scope, transactions, users = [], auditLogs = [], rentPercentage } = payload;
  const rows = filterTx(transactions, scope);

  const txTableRows = [
    new TableRow({
      children: [t(lang, 'date'), t(lang, 'user'), t(lang, 'title'), t(lang, 'type'), t(lang, 'amount')].map(
        (h) =>
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })],
          })
      ),
    }),
    ...rows.map(
      (tx) =>
        new TableRow({
          children: [
            tx.occurred_on,
            tx.user_email ?? '',
            tx.title,
            t(lang, tx.type),
            String(tx.amount),
          ].map((val) => new TableCell({ children: [new Paragraph(val)] })),
        })
    ),
  ];

  const children: (Paragraph | Table)[] = [
    new Paragraph({
      children: [
        new TextRun({
          text: `FinControl Pro - ${scope === 'income_rent' ? t(lang, 'downloadIncomeRent') : t(lang, 'downloadFullSystem')}`,
          bold: true,
          size: 32,
        }),
      ],
    }),
    new Paragraph({
      text: `${t(lang, 'rentPercentage')}: ${rentPercentage}%`,
      spacing: { after: 200 },
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: txTableRows,
    }),
  ];

  if (scope === 'full') {
    children.push(
      new Paragraph({
        text: t(lang, 'users'),
        spacing: { before: 300, after: 100 },
      }),
      ...users.map((u) => new Paragraph(`${u.full_name ?? ''} | ${u.email} | ${u.role}`)),
      new Paragraph({
        text: t(lang, 'auditLogs'),
        spacing: { before: 300, after: 100 },
      }),
      ...auditLogs.slice(0, 100).map(
        (l) =>
          new Paragraph(
            `${new Date(l.created_at).toLocaleString()} | ${l.actor_email} | ${l.action} | ${l.details ?? ''}`
          )
      )
    );
  }

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FinControlPro_${scope}_${lang}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
