import fs from 'node:fs';

function emit(decision, reason) {
  const out = reason ? { decision, reason } : { decision };
  process.stdout.write(`${JSON.stringify(out)}\n`);
  process.exit(0);
}

let input = {};
try {
  const raw = fs.readFileSync(0, 'utf8').trim();
  if (raw) {
    input = JSON.parse(raw);
  }
} catch {
  emit('allow');
}

const toolName = input?.toolCall?.name || '';
const args = input?.toolCall?.args || {};

if (toolName === 'run_command') {
  const cmd = String(args.CommandLine || '');
  const destructiveRules = [
    {
      pattern: /\bprisma\s+migrate\s+reset\b/i,
      reason: 'Perintah `prisma migrate reset` berisiko menghapus seluruh database.',
    },
    {
      pattern: /\bprisma\s+db\s+push\b(?=.*--force-reset\b)/i,
      reason: 'Perintah `prisma db push --force-reset` berisiko menghapus seluruh data.',
    },
    {
      pattern: /\bDROP\s+(?:TABLE|DATABASE|SCHEMA)\b/i,
      reason: 'Perintah SQL `DROP TABLE/DATABASE/SCHEMA` diblokir oleh Kreiya guard.',
    },
    {
      pattern: /\bTRUNCATE\s+TABLE\b/i,
      reason: 'Perintah SQL `TRUNCATE TABLE` diblokir oleh Kreiya guard.',
    },
    {
      pattern: /\bgit\s+push\b(?=.*(?:--force|-f)\b)(?=.*\b(?:main|master)\b)/i,
      reason: 'Force push ke branch `main`/`master` diblokir oleh Kreiya guard.',
    },
  ];

  for (const rule of destructiveRules) {
    if (rule.pattern.test(cmd)) {
      emit('deny', rule.reason);
    }
  }
}

if (toolName === 'write_file' || toolName === 'edit_file') {
  const normPath = String(args.Path || '').replace(/\\/g, '/');

  if (/(?:^|\/)\.env(?:\.local)?$/i.test(normPath)) {
    emit(
      'ask',
      'Perubahan pada file .env / .env.local memerlukan konfirmasi agar secret tidak tertimpa atau bocor.'
    );
  }

  if (/(?:^|\/)(?:src|prisma)\//i.test(normPath)) {
    const pieces = [
      typeof args.Content === 'string' ? args.Content : '',
      typeof args.Replacement === 'string' ? args.Replacement : '',
      Array.isArray(args.Edits)
        ? args.Edits.map((edit) => (typeof edit?.Replacement === 'string' ? edit.Replacement : '')).join('\n')
        : '',
    ];
    const textToInspect = pieces.join('\n');

    if (/\btaraka\b/i.test(textToInspect)) {
      emit(
        'ask',
        'Terdeteksi kata lama "TARAKA" di dalam src/ atau prisma/. Gunakan nama resmi Kreiya.'
      );
    }
  }
}

emit('allow');
