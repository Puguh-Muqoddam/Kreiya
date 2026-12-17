import fs from 'node:fs';

try {
  // Drain stdin safely even if unused by SessionStart context injection.
  fs.readFileSync(0, 'utf8');
} catch {
  // Ignore stdin read errors so SessionStart never blocks startup.
}

const payload = {
  injectSteps: [
    {
      systemMessage: {
        systemMessage:
          'Kreiya workspace active. Reference roadmapKreiya.md, DESIGN.md, and implementation.md. Enforce: brand name Kreiya (no TARAKA in src/), no AI-generated art assets, Next.js 16 docs check, Zod validation, and append-only escrow ledger.',
      },
    },
  ],
};

process.stdout.write(`${JSON.stringify(payload)}\n`);
process.exit(0);
