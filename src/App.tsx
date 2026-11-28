/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Database, FolderTree, Terminal, ShieldCheck, CheckCircle2 } from 'lucide-react';

const PHASE_1_FILES = [
  { path: '.env.example', desc: 'Environment template for DB_ADMIN, jh_app, jh_report, and upload settings' },
  { path: 'schema/01_extensions.sql', desc: 'Enables pgcrypto extension for in-DB bcrypt hashing' },
  { path: 'schema/02_tables.sql', desc: '10 normalized tables, foreign keys, delete rules, and named constraints' },
  { path: 'schema/03_indexes_and_views.sql', desc: '24 indexes, v_case_overview, v_lawyer_leaderboard, mv_district_stats, mv_monthly_trends' },
  { path: 'schema/04_roles_and_grants.sql', desc: 'Least-privilege jh_app and read-only jh_report roles' },
  { path: 'seed/01_districts.sql', desc: 'Idempotent seed of all 64 districts across 8 divisions of Bangladesh' },
  { path: 'scripts/setup_phase1.ps1', desc: 'Idempotent Windows PowerShell setup script (safe to run twice)' },
  { path: 'scripts/verify_phase1.sql', desc: 'Non-destructive checks for 10 tables, 64 districts, views, and role grants' },
  { path: 'scripts/reset_dev_db.ps1', desc: 'Separate destructive dev reset requiring -ConfirmReset' },
];

const WINDOWS_COMMANDS = `Copy-Item .env.example .env
notepad .env
powershell -ExecutionPolicy Bypass -File .\\scripts\\setup_phase1.ps1
powershell -ExecutionPolicy Bypass -File .\\scripts\\setup_phase1.ps1`;

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="border border-slate-800 bg-slate-900/80 rounded-xl p-6">
          <div className="flex items-center gap-3 text-emerald-400 text-sm font-medium mb-2">
            <Database className="w-4 h-4" />
            <span>PostgreSQL 15+ &amp; PHP 8 PDO Exportable Project — Phase 1 Complete</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            JusticeHammer-BD
          </h1>
          <p className="mt-2 text-slate-300 text-sm md:text-base leading-relaxed">
            Centralized case reporting and legal assistance platform for Bangladesh (ICE 3244 DBMS Project).
          </p>
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            <strong>Why you see this status view instead of the live web app:</strong>{' '}
            This preview container does not include PostgreSQL or PHP, and the project stack has been kept strictly as{' '}
            <strong>PostgreSQL 15+ / PL/pgSQL + PHP 8 PDO + Bootstrap 5</strong> without substituting a mock database.
            Furthermore, only <strong>Phase 1</strong> (database schema, 64-district seed, roles, and setup scripts) has been generated so far;
            the PHP web pages start in Phases 4–6.
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sky-400 font-semibold">
              <Terminal className="w-4 h-4" />
              <h2>Run Phase 1 Locally on Windows</h2>
            </div>
            <p className="text-xs text-slate-400">
              Export/download the project files, ensure PostgreSQL 15+ (<code className="text-slate-200">psql</code>) is on PATH, and run setup twice to verify idempotency:
            </p>
            <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-emerald-300 overflow-x-auto leading-relaxed">
              {WINDOWS_COMMANDS}
            </pre>
          </div>

          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <h2>Phase 1 Checks &amp; Safeguards</h2>
            </div>
            <ul className="space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>10 normalized tables with named PK, FK, UNIQUE, and CHECK constraints</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>64 Bangladesh districts across 8 divisions seeded idempotently</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span><code className="text-slate-200">jh_app</code> blocked from DDL &amp; audit deletion; <code className="text-slate-200">jh_report</code> restricted to reporting views</span>
              </li>
            </ul>
          </div>
        </section>

        <section className="border border-slate-800 bg-slate-900/60 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-200 font-semibold mb-3">
            <FolderTree className="w-4 h-4 text-indigo-400" />
            <h2>Generated Phase 1 Files</h2>
          </div>
          <div className="divide-y divide-slate-800">
            {PHASE_1_FILES.map((item) => (
              <div key={item.path} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <code className="text-xs font-mono text-indigo-300">{item.path}</code>
                <span className="text-xs text-slate-400">{item.desc}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
