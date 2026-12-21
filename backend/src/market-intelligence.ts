import express, { Express, Request, Response, NextFunction } from 'express';
import { Pool } from 'pg';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface MarketIntelligenceOptions {
    pool: Pool;
    requireAuth: (req: Request, res: Response, next: () => void) => void;
    publicMediaDir: string;
    publicUrl: string;
    getTransporter?: () => { sendMail: (options: Record<string, any>) => Promise<any> } | undefined;
}

const VALID_CATEGORIES = new Set(['relatorio', 'analise', 'noticia', 'tendencia']);
const VALID_STATUSES = new Set(['draft', 'pending_approval', 'approved', 'published', 'archived', 'rejected']);

function slugify(input: string): string {
    return input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 72) || `edicao-${Date.now()}`;
}

function sanitizeFilename(input: string, fallbackExt: string): string {
    const clean = input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 96);
    if (!clean) return `arquivo-${Date.now()}.${fallbackExt}`;
    return clean.includes('.') ? clean : `${clean}.${fallbackExt}`;
}

function parseBase64Payload(raw: string): { mime: string; buffer: Buffer } | null {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    const match = trimmed.match(/^data:([^;]+);base64,([\s\S]+)$/);
    const mime = match ? match[1].toLowerCase() : 'application/octet-stream';
    const b64 = match ? match[2] : trimmed;
    try {
        const buffer = Buffer.from(b64, 'base64');
        if (!buffer.length) return null;
        return { mime, buffer };
    } catch {
        return null;
    }
}

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

export function installMarketIntelligence(app: Express, opts: MarketIntelligenceOptions) {
    const { pool, requireAuth, publicMediaDir, publicUrl, getTransporter } = opts;
    const miMediaDir = path.join(publicMediaDir, 'market-intelligence');
    fs.mkdirSync(miMediaDir, { recursive: true });

    // Parser dedicado com limite maior (30 MB) apenas para rotas de upload/integração do Market Intelligence
    const largeJson = express.json({ limit: '30mb' });

    // =========================================================================
    // 1. AUTO-MIGRAÇÃO E SEED IDEMPOTENTE
    // =========================================================================
    async function ensureSchema() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS market_intelligence_reports (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                slug TEXT UNIQUE NOT NULL,
                title TEXT NOT NULL,
                subtitle TEXT NOT NULL DEFAULT '',
                summary TEXT NOT NULL DEFAULT '',
                content_markdown TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT 'relatorio',
                edition_label TEXT NOT NULL DEFAULT '',
                cover_image_url TEXT NOT NULL DEFAULT '',
                pdf_url TEXT NOT NULL DEFAULT '',
                pdf_filename TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'draft',
                scheduled_for TIMESTAMPTZ,
                published_at TIMESTAMPTZ,
                is_featured BOOLEAN NOT NULL DEFAULT false,
                source TEXT NOT NULL DEFAULT 'admin',
                ai_notes TEXT NOT NULL DEFAULT '',
                download_count INTEGER NOT NULL DEFAULT 0,
                notified_subscribers_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
            ALTER TABLE market_intelligence_reports
                ADD COLUMN IF NOT EXISTS notified_subscribers_at TIMESTAMPTZ;
            CREATE INDEX IF NOT EXISTS idx_mi_reports_status_sched
                ON market_intelligence_reports (status, scheduled_for DESC, published_at DESC);

            CREATE TABLE IF NOT EXISTS market_intelligence_subscribers (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                name TEXT NOT NULL DEFAULT '',
                email TEXT UNIQUE NOT NULL,
                company TEXT NOT NULL DEFAULT '',
                whatsapp TEXT NOT NULL DEFAULT '',
                source TEXT NOT NULL DEFAULT 'market-intelligence',
                is_active BOOLEAN NOT NULL DEFAULT true,
                created_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );

            CREATE TABLE IF NOT EXISTS market_intelligence_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
            );
        `);

        const defaultApiKey = process.env.MARKET_INTELLIGENCE_API_KEY
            || `mi_live_${crypto.randomBytes(24).toString('hex')}`;

        await pool.query(
            `INSERT INTO market_intelligence_settings (key, value) VALUES
                ('whatsapp_channel_url', ''),
                ('launch_date', '2027-01-10T09:00:00Z'),
                ('institutional_tagline', 'Inteligência de grandes empresas. Ao alcance de pequenos negócios.'),
                ('chatgpt_api_key', $1)
             ON CONFLICT (key) DO NOTHING`,
            [defaultApiKey]
        );

        // Seed da edição inaugural (10/01/2027) apenas se a tabela estiver vazia
        const existing = await pool.query('SELECT COUNT(*)::int AS total FROM market_intelligence_reports');
        if ((existing.rows[0]?.total || 0) === 0) {
            await pool.query(
                `INSERT INTO market_intelligence_reports (
                    slug, title, subtitle, summary, content_markdown, category,
                    edition_label, cover_image_url, status, scheduled_for, is_featured, source
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
                [
                    'portugal-2026-2027-balanco-e-previsoes',
                    'Portugal 2026/2027',
                    'Balanço de 2026 e previsões para 2027.',
                    'Relatório inaugural do Market Intelligence da HUb.INTELLIG3NCE com leitura prática do varejo, consumo, crédito, turismo e oportunidades reais para pequenos empresários em Portugal.',
                    [
                        '## O que este relatório cobre',
                        '',
                        '- **Balanço de 2026 em Portugal**: comportamento do consumo nas regiões de Lisboa, Porto, Braga e Algarve, evolução de custos operacionais e margens no pequeno varejo.',
                        '- **Previsões para 2027**: setores com demanda reprimida, mudanças de hábito do consumidor português e pontos de atenção para quem opera ou planeja abrir negócio.',
                        '- **Oportunidades práticas para pequenos empresários**: decisões de ponto comercial, posicionamento de preço, fidelização e expansão com caixa protegido.',
                    ].join('\n'),
                    'relatorio',
                    'Edição #01 · Lançamento',
                    '/novo/market-portugal-2027.jpg',
                    'approved',
                    '2027-01-10T09:00:00Z',
                    true,
                    'admin',
                ]
            );
        }
    }

    ensureSchema().catch((err) => console.error('[market-intelligence] schema init error:', err));

    // =========================================================================
    // 2. AUTOMAÇÃO DE E-MAIL (CONFIRMAÇÃO + DISPARO NO LANÇAMENTO) & SCHEDULER
    //    (Nunca publica itens em pending_approval ou draft!)
    // =========================================================================
    function buildNewsletterEmailHtml(optsMail: {
        eyebrow: string;
        heading: string;
        bodyHtml: string;
        ctaLabel: string;
        ctaUrl: string;
        footerNote?: string;
    }): string {
        return `<!doctype html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#050505;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f5f5f3;">
  <div style="max-width:600px;margin:0 auto;background:#080c0a;border:1px solid rgba(28,242,139,0.22);">
    <div style="padding:32px 28px 24px;border-bottom:1px solid rgba(255,255,255,0.08);">
      <p style="margin:0 0 8px;color:#1CF28B;font-size:11px;font-weight:800;letter-spacing:2.4px;text-transform:uppercase;">${optsMail.eyebrow}</p>
      <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;line-height:1.15;">${optsMail.heading}</h1>
    </div>
    <div style="padding:28px;color:rgba(255,255,255,0.82);font-size:15px;line-height:1.68;">
      ${optsMail.bodyHtml}
      <div style="margin:28px 0 8px;">
        <a href="${optsMail.ctaUrl}" style="display:inline-block;padding:14px 26px;background:#1CF28B;color:#04110a;text-decoration:none;border-radius:999px;font-size:13px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;">${optsMail.ctaLabel}</a>
      </div>
    </div>
    <div style="padding:20px 28px;border-top:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.45);font-size:12px;line-height:1.5;">
      <p style="margin:0 0 6px;color:#1CF28B;font-weight:700;">Inteligência de grandes empresas. Ao alcance de pequenos negócios.</p>
      <p style="margin:0;">${optsMail.footerNote || 'Market Intelligence · HUb.INTELLIG3NCE · Marinho Ponci'}</p>
    </div>
  </div>
</body></html>`;
    }

    async function notifySubscribersOfPublishedReport(reportId: string, force = false): Promise<{ sent: number; failed: number; total: number; skipped?: boolean }> {
        const transporter = getTransporter?.();
        if (!transporter || !process.env.SMTP_USER) {
            console.warn('[market-intelligence] SMTP não configurado — disparo da newsletter ignorado.');
            return { sent: 0, failed: 0, total: 0, skipped: true };
        }

        const claimQuery = force
            ? `UPDATE market_intelligence_reports SET notified_subscribers_at = now(), updated_at = now() WHERE id = $1 AND status = 'published' RETURNING *`
            : `UPDATE market_intelligence_reports SET notified_subscribers_at = now(), updated_at = now() WHERE id = $1 AND status = 'published' AND notified_subscribers_at IS NULL RETURNING *`;

        const claimed = await pool.query(claimQuery, [reportId]);
        if (!claimed.rowCount) return { sent: 0, failed: 0, total: 0, skipped: true };

        const report = claimed.rows[0];
        const subsRes = await pool.query(
            `SELECT name, email FROM market_intelligence_subscribers WHERE is_active = true ORDER BY created_at ASC`
        );
        const subscribers = subsRes.rows;
        if (!subscribers.length) return { sent: 0, failed: 0, total: 0 };

        const baseSite = publicUrl.replace(/\/$/, '');
        const pageUrl = `${baseSite}/market-intelligence`;
        const ctaUrl = report.pdf_url && report.pdf_url.startsWith('http') ? report.pdf_url : pageUrl;
        const fromAddr = `"Market Intelligence · Marinho Ponci" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`;

        let sent = 0;
        let failed = 0;

        for (const sub of subscribers) {
            const firstName = (sub.name || '').trim().split(' ')[0];
            const greeting = firstName ? `Olá ${firstName},` : 'Olá,';
            const bodyHtml = `
              <p style="margin:0 0 14px;">${greeting}</p>
              <p style="margin:0 0 14px;">Acabou de sair uma nova edição do <strong>Market Intelligence</strong>:</p>
              <p style="margin:0 0 8px;color:#ffffff;font-size:18px;font-weight:800;">${report.title}</p>
              ${report.subtitle ? `<p style="margin:0 0 14px;color:#1CF28B;font-weight:600;">${report.subtitle}</p>` : ''}
              ${report.summary ? `<p style="margin:0 0 14px;">${report.summary}</p>` : ''}
              <p style="margin:0;">O acesso é gratuito. Clique abaixo para ler e baixar o relatório completo.</p>
            `;
            const html = buildNewsletterEmailHtml({
                eyebrow: report.edition_label || 'Nova Edição · Market Intelligence',
                heading: report.title,
                bodyHtml,
                ctaLabel: report.pdf_url ? 'Acessar Relatório (PDF)' : 'Ler Edição Completa',
                ctaUrl,
            });
            const text = `${greeting}\n\nAcabou de sair uma nova edição do Market Intelligence:\n${report.title}${report.subtitle ? ` — ${report.subtitle}` : ''}\n\n${report.summary || ''}\n\nAcesse gratuitamente em: ${ctaUrl}\n\nInteligência de grandes empresas. Ao alcance de pequenos negócios.`;

            try {
                await transporter.sendMail({
                    from: fromAddr,
                    to: sub.email,
                    subject: `Market Intelligence: ${report.title}`,
                    text,
                    html,
                });
                sent += 1;
            } catch (err: unknown) {
                failed += 1;
                console.error(`[market-intelligence] Falha ao enviar newsletter para ${sub.email}:`, err);
            }
        }

        console.log(`[market-intelligence] Newsletter "${report.title}" disparada: ${sent}/${subscribers.length} enviados, ${failed} falhas.`);
        return { sent, failed, total: subscribers.length };
    }

    async function promoteDueReports(): Promise<number> {
        try {
            const res = await pool.query(
                `UPDATE market_intelligence_reports
                 SET status = 'published',
                     published_at = COALESCE(published_at, now()),
                     updated_at = now()
                 WHERE status = 'approved'
                   AND scheduled_for IS NOT NULL
                   AND scheduled_for <= now()
                 RETURNING id, title`
            );
            if ((res.rowCount ?? 0) > 0) {
                console.log(`[market-intelligence] Publicadas automaticamente ${res.rowCount} edição(ões) agendada(s).`);
                for (const row of res.rows) {
                    notifySubscribersOfPublishedReport(row.id, false).catch((err: unknown) =>
                        console.error('[market-intelligence] auto-notify error:', err)
                    );
                }
            }
            return res.rowCount ?? 0;
        } catch (err) {
            console.error('[market-intelligence] promoteDueReports error:', err);
            return 0;
        }
    }

    setInterval(() => {
        promoteDueReports().catch(() => {});
    }, 60_000);

    // =========================================================================
    // 3. HELPERS DE CONFIGURAÇÃO & UPLOAD
    // =========================================================================
    async function getSettingsMap(): Promise<Record<string, string>> {
        const r = await pool.query('SELECT key, value FROM market_intelligence_settings');
        const map: Record<string, string> = {};
        for (const row of r.rows) map[row.key] = row.value;
        return map;
    }

    async function getActiveApiKey(): Promise<string> {
        if (process.env.MARKET_INTELLIGENCE_API_KEY) {
            return process.env.MARKET_INTELLIGENCE_API_KEY.trim();
        }
        const r = await pool.query(
            `SELECT value FROM market_intelligence_settings WHERE key = 'chatgpt_api_key' LIMIT 1`
        );
        return (r.rows[0]?.value || '').trim();
    }

    async function requireIntegrationKey(req: Request, res: Response, next: NextFunction) {
        try {
            const expected = await getActiveApiKey();
            if (!expected) {
                return res.status(503).json({ error: 'API Key de integração não configurada no servidor.' });
            }
            const headerKey = req.header('x-api-key') || '';
            const authHeader = req.header('authorization') || '';
            const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
            const supplied = (headerKey || bearer).trim();

            if (!supplied || !safeEqual(expected, supplied)) {
                return res.status(401).json({ error: 'Chave de API inválida ou ausente.' });
            }
            next();
        } catch (err) {
            console.error('[market-intelligence] auth error:', err);
            res.status(500).json({ error: 'Falha ao validar credenciais da integração.' });
        }
    }

    function saveUploadedBase64(kind: 'pdf' | 'cover', rawBase64: string, filename?: string): { url: string; filename: string; bytes: number } {
        const parsed = parseBase64Payload(rawBase64);
        if (!parsed) throw new Error('Arquivo base64 inválido.');

        const maxBytes = kind === 'pdf' ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
        if (parsed.buffer.length > maxBytes) {
            throw new Error(kind === 'pdf' ? 'PDF excede o limite de 25 MB.' : 'Imagem excede o limite de 8 MB.');
        }

        const ext = kind === 'pdf'
            ? 'pdf'
            : parsed.mime.includes('png')
                ? 'png'
                : parsed.mime.includes('webp')
                    ? 'webp'
                    : 'jpg';

        const safeName = `${Date.now()}-${sanitizeFilename(filename || `${kind}.${ext}`, ext)}`;
        const finalPath = path.join(miMediaDir, safeName);
        if (!finalPath.startsWith(miMediaDir)) {
            throw new Error('Nome de arquivo inválido.');
        }
        fs.writeFileSync(finalPath, parsed.buffer);
        return {
            url: `/api/media/market-intelligence/${safeName}`,
            filename: safeName,
            bytes: parsed.buffer.length,
        };
    }

    // =========================================================================
    // 4. ROTAS PÚBLICAS (consumidas por /market-intelligence)
    // =========================================================================
    app.get('/api/market-intelligence/public', async (req: Request, res: Response) => {
        try {
            await promoteDueReports();

            const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
            const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

            const [pubRes, upRes, settings] = await Promise.all([
                pool.query(
                    `SELECT id, slug, title, subtitle, summary, content_markdown, category,
                            edition_label, cover_image_url, pdf_url, pdf_filename, status,
                            scheduled_for, published_at, is_featured, download_count
                     FROM market_intelligence_reports
                     WHERE status = 'published'
                     ORDER BY is_featured DESC, COALESCE(published_at, scheduled_for, created_at) DESC`
                ),
                pool.query(
                    `SELECT id, slug, title, subtitle, summary, content_markdown, category,
                            edition_label, cover_image_url, pdf_url, pdf_filename, status,
                            scheduled_for, is_featured
                     FROM market_intelligence_reports
                     WHERE status = 'approved' AND scheduled_for > now()
                     ORDER BY scheduled_for ASC
                     LIMIT 3`
                ),
                getSettingsMap(),
            ]);

            const published = pubRes.rows;
            const upcoming = upRes.rows;
            const featured = published[0] || upcoming[0] || null;
            const featuredId = featured?.id || null;

            let archive = published.filter((r) => r.id !== featuredId);
            if (category && category !== 'todos' && VALID_CATEGORIES.has(category)) {
                archive = archive.filter((r) => r.category === category);
            }
            if (search) {
                archive = archive.filter((r) =>
                    `${r.title} ${r.subtitle} ${r.summary} ${r.edition_label}`.toLowerCase().includes(search)
                );
            }

            res.json({
                featured,
                featured_is_upcoming: Boolean(featured && featured.status === 'approved'),
                upcoming,
                archive,
                total_published: published.length,
                settings: {
                    whatsapp_channel_url: settings.whatsapp_channel_url || '',
                    launch_date: settings.launch_date || '2027-01-10T09:00:00Z',
                    institutional_tagline: settings.institutional_tagline || 'Inteligência de grandes empresas. Ao alcance de pequenos negócios.',
                },
            });
        } catch (err) {
            console.error('[market-intelligence] public list error:', err);
            res.status(500).json({ error: 'Não foi possível carregar o Market Intelligence.' });
        }
    });

    app.get('/api/market-intelligence/reports/:slug', async (req: Request, res: Response) => {
        try {
            await promoteDueReports();
            const slug = String(req.params.slug || '');
            const r = await pool.query(
                `SELECT id, slug, title, subtitle, summary, content_markdown, category,
                        edition_label, cover_image_url, pdf_url, pdf_filename, status,
                        scheduled_for, published_at, download_count
                 FROM market_intelligence_reports
                 WHERE slug = $1 AND status IN ('published', 'approved')
                 LIMIT 1`,
                [slug]
            );
            if (!r.rowCount) return res.status(404).json({ error: 'Publicação não encontrada.' });
            res.json(r.rows[0]);
        } catch (err) {
            console.error('[market-intelligence] get report error:', err);
            res.status(500).json({ error: 'Erro interno.' });
        }
    });

    app.get('/api/market-intelligence/reports/:slug/download', async (req: Request, res: Response) => {
        try {
            const slug = String(req.params.slug || '');
            const r = await pool.query(
                `SELECT id, pdf_url, pdf_filename, status
                 FROM market_intelligence_reports
                 WHERE slug = $1 AND status = 'published'
                 LIMIT 1`,
                [slug]
            );
            if (!r.rowCount || !r.rows[0].pdf_url) {
                return res.status(404).send('Relatório PDF não disponível.');
            }
            const row = r.rows[0];
            await pool.query(
                'UPDATE market_intelligence_reports SET download_count = download_count + 1 WHERE id = $1',
                [row.id]
            );
            return res.redirect(row.pdf_url);
        } catch (err) {
            console.error('[market-intelligence] download error:', err);
            return res.status(500).send('Erro ao acessar o PDF.');
        }
    });

    app.post('/api/market-intelligence/newsletter', async (req: Request, res: Response) => {
        const { name, email, company, whatsapp } = req.body || {};
        const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ error: 'Informe um e-mail válido.' });
        }
        try {
            const cleanName = typeof name === 'string' ? name.trim().slice(0, 140) : '';
            const cleanCompany = typeof company === 'string' ? company.trim().slice(0, 140) : '';
            const cleanWa = typeof whatsapp === 'string' ? whatsapp.trim().slice(0, 60) : '';

            await pool.query(
                `INSERT INTO market_intelligence_subscribers (name, email, company, whatsapp, is_active)
                 VALUES ($1, $2, $3, $4, true)
                 ON CONFLICT (email) DO UPDATE SET
                    name = COALESCE(NULLIF(EXCLUDED.name, ''), market_intelligence_subscribers.name),
                    company = COALESCE(NULLIF(EXCLUDED.company, ''), market_intelligence_subscribers.company),
                    whatsapp = COALESCE(NULLIF(EXCLUDED.whatsapp, ''), market_intelligence_subscribers.whatsapp),
                    is_active = true`,
                [cleanName, cleanEmail, cleanCompany, cleanWa]
            );

            // E-mail de confirmação HTML + texto usando o SMTP já conectado ao site
            const transporter = getTransporter?.();
            if (transporter && process.env.SMTP_USER) {
                const firstName = cleanName.split(' ')[0];
                const greeting = firstName ? `Olá ${firstName},` : 'Olá,';
                const pageUrl = `${publicUrl.replace(/\/$/, '')}/market-intelligence`;
                const html = buildNewsletterEmailHtml({
                    eyebrow: 'Inscrição Confirmada · Market Intelligence',
                    heading: 'Você está na lista da 1ª edição oficial.',
                    bodyHtml: `
                      <p style="margin:0 0 14px;">${greeting}</p>
                      <p style="margin:0 0 14px;">Sua inscrição gratuita na newsletter <strong>Market Intelligence</strong> está confirmada.</p>
                      <p style="margin:0 0 14px;">Assim que o relatório inaugural <strong>Portugal 2026/2027 — Balanço de 2026 e previsões para 2027</strong> for lançado em <strong>10 de janeiro de 2027</strong>, enviaremos o PDF completo automaticamente para este e-mail, junto com todas as próximas edições e análises sobre o mercado português.</p>
                    `,
                    ctaLabel: 'Acessar Market Intelligence',
                    ctaUrl: pageUrl,
                });
                transporter.sendMail({
                    from: `"Market Intelligence · Marinho Ponci" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
                    to: cleanEmail,
                    subject: 'Inscrição confirmada · Market Intelligence (1ª edição em 10/01/2027)',
                    text: `${greeting}\n\nSua inscrição gratuita na newsletter Market Intelligence (HUb.INTELLIG3NCE) está confirmada.\n\nAssim que a 1ª edição oficial (Portugal 2026/2027 — 10 de janeiro de 2027) for lançada, você receberá o PDF completo automaticamente neste e-mail.\n\nInteligência de grandes empresas. Ao alcance de pequenos negócios.\n${pageUrl}`,
                    html,
                }).catch((err: unknown) => console.error('[market-intelligence] newsletter welcome email error:', err));
            }

            res.status(201).json({
                ok: true,
                message: 'Inscrição confirmada! Você receberá as próximas edições direto no seu e-mail.',
            });
        } catch (err) {
            console.error('[market-intelligence] newsletter error:', err);
            res.status(500).json({ error: 'Não foi possível concluir a inscrição agora.' });
        }
    });

    // =========================================================================
    // 5. ROTAS ADMINISTRATIVAS (Aba Market Intelligence no AdminDashboard)
    // =========================================================================
    app.get('/api/admin/market-intelligence/overview', requireAuth, async (_req: Request, res: Response) => {
        try {
            await promoteDueReports();
            const [reportsRes, subsRes, settings] = await Promise.all([
                pool.query(
                    `SELECT * FROM market_intelligence_reports
                     ORDER BY
                        CASE status
                            WHEN 'pending_approval' THEN 1
                            WHEN 'approved' THEN 2
                            WHEN 'published' THEN 3
                            WHEN 'draft' THEN 4
                            ELSE 5
                        END,
                        COALESCE(scheduled_for, published_at, created_at) DESC`
                ),
                pool.query(
                    `SELECT * FROM market_intelligence_subscribers ORDER BY created_at DESC LIMIT 1000`
                ),
                getSettingsMap(),
            ]);

            const apiKey = await getActiveApiKey();

            res.json({
                reports: reportsRes.rows,
                subscribers: subsRes.rows,
                stats: {
                    pending_approval: reportsRes.rows.filter((r) => r.status === 'pending_approval').length,
                    scheduled: reportsRes.rows.filter((r) => r.status === 'approved').length,
                    published: reportsRes.rows.filter((r) => r.status === 'published').length,
                    subscribers: subsRes.rows.filter((s) => s.is_active).length,
                    total_downloads: reportsRes.rows.reduce((acc, r) => acc + (Number(r.download_count) || 0), 0),
                },
                settings: {
                    whatsapp_channel_url: settings.whatsapp_channel_url || '',
                    launch_date: settings.launch_date || '2027-01-10T09:00:00Z',
                    institutional_tagline: settings.institutional_tagline || 'Inteligência de grandes empresas. Ao alcance de pequenos negócios.',
                    chatgpt_api_key: apiKey,
                    chatgpt_api_key_from_env: Boolean(process.env.MARKET_INTELLIGENCE_API_KEY),
                    openapi_url: `${publicUrl.replace(/\/$/, '')}/api/integrations/market-intelligence/openapi.json`,
                },
            });
        } catch (err) {
            console.error('[market-intelligence] admin overview error:', err);
            res.status(500).json({ error: 'Falha ao carregar dados do Market Intelligence.' });
        }
    });

    app.post('/api/admin/market-intelligence/upload', requireAuth, largeJson, async (req: Request, res: Response) => {
        try {
            const { kind, data_base64, filename } = req.body || {};
            if (kind !== 'pdf' && kind !== 'cover') {
                return res.status(400).json({ error: 'Tipo de arquivo inválido (use pdf ou cover).' });
            }
            const saved = saveUploadedBase64(kind, data_base64, filename);
            res.status(201).json({ ok: true, ...saved });
        } catch (err: any) {
            res.status(400).json({ error: err.message || 'Falha no upload.' });
        }
    });

    app.post('/api/admin/market-intelligence/reports', requireAuth, largeJson, async (req: Request, res: Response) => {
        try {
            const b = req.body || {};
            const title = typeof b.title === 'string' ? b.title.trim() : '';
            if (!title) return res.status(400).json({ error: 'Título é obrigatório.' });

            const category = VALID_CATEGORIES.has(b.category) ? b.category : 'relatorio';
            const status = VALID_STATUSES.has(b.status) ? b.status : 'draft';
            const baseSlug = slugify(b.slug || title);
            const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;

            let pdfUrl = typeof b.pdf_url === 'string' ? b.pdf_url.trim() : '';
            let pdfFilename = typeof b.pdf_filename === 'string' ? b.pdf_filename.trim() : '';
            if (b.pdf_base64) {
                const uploaded = saveUploadedBase64('pdf', b.pdf_base64, pdfFilename || `${baseSlug}.pdf`);
                pdfUrl = uploaded.url;
                pdfFilename = uploaded.filename;
            }

            let coverUrl = typeof b.cover_image_url === 'string' ? b.cover_image_url.trim() : '';
            if (b.cover_base64) {
                const uploaded = saveUploadedBase64('cover', b.cover_base64, `${baseSlug}-cover.jpg`);
                coverUrl = uploaded.url;
            }

            const scheduledFor = b.scheduled_for ? new Date(b.scheduled_for).toISOString() : null;
            const publishedAt = status === 'published' ? new Date().toISOString() : null;

            if (b.is_featured) {
                await pool.query('UPDATE market_intelligence_reports SET is_featured = false WHERE is_featured = true');
            }

            const result = await pool.query(
                `INSERT INTO market_intelligence_reports (
                    slug, title, subtitle, summary, content_markdown, category, edition_label,
                    cover_image_url, pdf_url, pdf_filename, status, scheduled_for, published_at,
                    is_featured, source, ai_notes
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'admin',$15)
                RETURNING *`,
                [
                    slug,
                    title,
                    String(b.subtitle || '').trim(),
                    String(b.summary || '').trim(),
                    String(b.content_markdown || '').trim(),
                    category,
                    String(b.edition_label || '').trim(),
                    coverUrl,
                    pdfUrl,
                    pdfFilename,
                    status,
                    scheduledFor,
                    publishedAt,
                    Boolean(b.is_featured),
                    String(b.ai_notes || '').trim(),
                ]
            );
            res.status(201).json(result.rows[0]);
        } catch (err: any) {
            console.error('[market-intelligence] admin create error:', err);
            res.status(500).json({ error: err.message || 'Erro ao criar publicação.' });
        }
    });

    app.patch('/api/admin/market-intelligence/reports/:id', requireAuth, largeJson, async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const b = req.body || {};

            const cur = await pool.query('SELECT * FROM market_intelligence_reports WHERE id = $1', [id]);
            if (!cur.rowCount) return res.status(404).json({ error: 'Publicação não encontrada.' });
            const existing = cur.rows[0];

            let pdfUrl = b.pdf_url !== undefined ? String(b.pdf_url || '').trim() : existing.pdf_url;
            let pdfFilename = b.pdf_filename !== undefined ? String(b.pdf_filename || '').trim() : existing.pdf_filename;
            if (b.pdf_base64) {
                const uploaded = saveUploadedBase64('pdf', b.pdf_base64, pdfFilename || `${existing.slug}.pdf`);
                pdfUrl = uploaded.url;
                pdfFilename = uploaded.filename;
            }

            let coverUrl = b.cover_image_url !== undefined ? String(b.cover_image_url || '').trim() : existing.cover_image_url;
            if (b.cover_base64) {
                const uploaded = saveUploadedBase64('cover', b.cover_base64, `${existing.slug}-cover.jpg`);
                coverUrl = uploaded.url;
            }

            const nextStatus = b.status && VALID_STATUSES.has(b.status) ? b.status : existing.status;
            const nextCategory = b.category && VALID_CATEGORIES.has(b.category) ? b.category : existing.category;
            const nextScheduled = b.scheduled_for !== undefined
                ? (b.scheduled_for ? new Date(b.scheduled_for).toISOString() : null)
                : existing.scheduled_for;
            const nextPublishedAt = nextStatus === 'published'
                ? (existing.published_at || new Date().toISOString())
                : existing.published_at;
            const nextFeatured = b.is_featured !== undefined ? Boolean(b.is_featured) : existing.is_featured;

            if (nextFeatured && !existing.is_featured) {
                await pool.query('UPDATE market_intelligence_reports SET is_featured = false WHERE id <> $1', [id]);
            }

            const updated = await pool.query(
                `UPDATE market_intelligence_reports SET
                    title = $1,
                    subtitle = $2,
                    summary = $3,
                    content_markdown = $4,
                    category = $5,
                    edition_label = $6,
                    cover_image_url = $7,
                    pdf_url = $8,
                    pdf_filename = $9,
                    status = $10,
                    scheduled_for = $11,
                    published_at = $12,
                    is_featured = $13,
                    ai_notes = $14,
                    updated_at = now()
                 WHERE id = $15
                 RETURNING *`,
                [
                    b.title !== undefined ? String(b.title).trim() : existing.title,
                    b.subtitle !== undefined ? String(b.subtitle).trim() : existing.subtitle,
                    b.summary !== undefined ? String(b.summary).trim() : existing.summary,
                    b.content_markdown !== undefined ? String(b.content_markdown).trim() : existing.content_markdown,
                    nextCategory,
                    b.edition_label !== undefined ? String(b.edition_label).trim() : existing.edition_label,
                    coverUrl,
                    pdfUrl,
                    pdfFilename,
                    nextStatus,
                    nextScheduled,
                    nextPublishedAt,
                    nextFeatured,
                    b.ai_notes !== undefined ? String(b.ai_notes).trim() : existing.ai_notes,
                    id,
                ]
            );
            res.json(updated.rows[0]);
        } catch (err: any) {
            console.error('[market-intelligence] admin update error:', err);
            res.status(500).json({ error: err.message || 'Erro ao atualizar publicação.' });
        }
    });

    app.post('/api/admin/market-intelligence/reports/:id/approve', requireAuth, async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { publish_now, scheduled_for, is_featured } = req.body || {};

            const cur = await pool.query('SELECT * FROM market_intelligence_reports WHERE id = $1', [id]);
            if (!cur.rowCount) return res.status(404).json({ error: 'Publicação não encontrada.' });
            const existing = cur.rows[0];

            const targetSchedule = scheduled_for !== undefined
                ? (scheduled_for ? new Date(scheduled_for) : null)
                : (existing.scheduled_for ? new Date(existing.scheduled_for) : null);

            const shouldPublishNow = Boolean(publish_now) || !targetSchedule || targetSchedule.getTime() <= Date.now();
            const nextStatus = shouldPublishNow ? 'published' : 'approved';
            const nextPublishedAt = shouldPublishNow ? new Date().toISOString() : null;

            if (is_featured) {
                await pool.query('UPDATE market_intelligence_reports SET is_featured = false WHERE id <> $1', [id]);
            }

            const updated = await pool.query(
                `UPDATE market_intelligence_reports
                 SET status = $1,
                     scheduled_for = $2,
                     published_at = COALESCE($3, published_at),
                     is_featured = COALESCE($4, is_featured),
                     updated_at = now()
                 WHERE id = $5
                 RETURNING *`,
                [
                    nextStatus,
                    targetSchedule ? targetSchedule.toISOString() : null,
                    nextPublishedAt,
                    is_featured !== undefined ? Boolean(is_featured) : null,
                    id,
                ]
            );
            if (shouldPublishNow) {
                notifySubscribersOfPublishedReport(String(id), false).catch((err: unknown) =>
                    console.error('[market-intelligence] approve-notify error:', err)
                );
            }
            res.json(updated.rows[0]);
        } catch (err: any) {
            console.error('[market-intelligence] approve error:', err);
            res.status(500).json({ error: err.message || 'Erro ao aprovar publicação.' });
        }
    });

    app.post('/api/admin/market-intelligence/reports/:id/notify-subscribers', requireAuth, async (req: Request, res: Response) => {
        try {
            const result = await notifySubscribersOfPublishedReport(String(req.params.id), true);
            if (result.skipped) {
                return res.status(400).json({ error: 'Publicação precisa estar publicada e o servidor SMTP configurado.' });
            }
            res.json({ ok: true, ...result });
        } catch (err: any) {
            console.error('[market-intelligence] manual notify error:', err);
            res.status(500).json({ error: err.message || 'Erro ao disparar newsletter.' });
        }
    });

    app.post('/api/admin/market-intelligence/reports/:id/reject', requireAuth, async (req: Request, res: Response) => {
        try {
            const updated = await pool.query(
                `UPDATE market_intelligence_reports
                 SET status = 'rejected', is_featured = false, updated_at = now()
                 WHERE id = $1 RETURNING *`,
                [req.params.id]
            );
            if (!updated.rowCount) return res.status(404).json({ error: 'Publicação não encontrada.' });
            res.json(updated.rows[0]);
        } catch (err) {
            res.status(500).json({ error: 'Erro ao rejeitar publicação.' });
        }
    });

    app.delete('/api/admin/market-intelligence/reports/:id', requireAuth, async (req: Request, res: Response) => {
        try {
            await pool.query('DELETE FROM market_intelligence_reports WHERE id = $1', [req.params.id]);
            res.json({ ok: true });
        } catch (err) {
            res.status(500).json({ error: 'Erro ao excluir publicação.' });
        }
    });

    app.delete('/api/admin/market-intelligence/subscribers/:id', requireAuth, async (req: Request, res: Response) => {
        try {
            await pool.query('DELETE FROM market_intelligence_subscribers WHERE id = $1', [req.params.id]);
            res.json({ ok: true });
        } catch (err) {
            res.status(500).json({ error: 'Erro ao remover inscrito.' });
        }
    });

    app.patch('/api/admin/market-intelligence/settings', requireAuth, async (req: Request, res: Response) => {
        try {
            const { whatsapp_channel_url, launch_date, institutional_tagline, regenerate_api_key } = req.body || {};
            const updates: Array<[string, string]> = [];

            if (typeof whatsapp_channel_url === 'string') {
                updates.push(['whatsapp_channel_url', whatsapp_channel_url.trim()]);
            }
            if (typeof launch_date === 'string' && launch_date.trim()) {
                updates.push(['launch_date', launch_date.trim()]);
            }
            if (typeof institutional_tagline === 'string' && institutional_tagline.trim()) {
                updates.push(['institutional_tagline', institutional_tagline.trim()]);
            }
            if (regenerate_api_key === true && !process.env.MARKET_INTELLIGENCE_API_KEY) {
                updates.push(['chatgpt_api_key', `mi_live_${crypto.randomBytes(24).toString('hex')}`]);
            }

            for (const [key, value] of updates) {
                await pool.query(
                    `INSERT INTO market_intelligence_settings (key, value, updated_at)
                     VALUES ($1, $2, now())
                     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
                    [key, value]
                );
            }

            const settings = await getSettingsMap();
            res.json({
                ok: true,
                settings: {
                    whatsapp_channel_url: settings.whatsapp_channel_url || '',
                    launch_date: settings.launch_date || '2027-01-10T09:00:00Z',
                    institutional_tagline: settings.institutional_tagline || '',
                    chatgpt_api_key: await getActiveApiKey(),
                },
            });
        } catch (err) {
            console.error('[market-intelligence] settings update error:', err);
            res.status(500).json({ error: 'Erro ao salvar configurações.' });
        }
    });

    // =========================================================================
    // 6. API SEGURA PARA O CHATGPT (Custom GPT Actions)
    //    Permissão restrita: apenas cria/atualiza rascunhos em pending_approval.
    //    Nunca publica nem exclui nada sem aprovação do Marinho no Admin.
    // =========================================================================
    app.get('/api/integrations/market-intelligence/openapi.json', (_req: Request, res: Response) => {
        const base = publicUrl.replace(/\/$/, '');
        res.json({
            openapi: '3.1.0',
            info: {
                title: 'HUb.INTELLIG3NCE — Market Intelligence API',
                version: '1.0.0',
                description: 'API segura para o ChatGPT inserir, revisar e agendar relatórios, notícias e análises de mercado na fila de aprovação do painel de Marinho Ponci.',
            },
            servers: [{ url: base }],
            components: {
                securitySchemes: {
                    ApiKeyAuth: {
                        type: 'apiKey',
                        in: 'header',
                        name: 'X-API-Key',
                    },
                },
            },
            security: [{ ApiKeyAuth: [] }],
            paths: {
                '/api/integrations/market-intelligence/reports': {
                    get: {
                        operationId: 'listMarketReports',
                        summary: 'Lista relatórios e análises cadastrados com seus status e datas agendadas.',
                        responses: {
                            '200': {
                                description: 'Lista de relatórios e calendário editorial.',
                            },
                        },
                    },
                    post: {
                        operationId: 'submitMarketReportForApproval',
                        summary: 'Envia um novo relatório, análise ou notícia para a fila de aprovação do administrador com data prevista de publicação.',
                        requestBody: {
                            required: true,
                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'object',
                                        required: ['title', 'summary'],
                                        properties: {
                                            title: { type: 'string', description: 'Título da edição ou análise (ex.: Portugal 2026/2027).' },
                                            subtitle: { type: 'string', description: 'Subtítulo curto de impacto.' },
                                            summary: { type: 'string', description: 'Resumo executivo exibido no card da biblioteca.' },
                                            content_markdown: { type: 'string', description: 'Corpo completo da análise, tendências ou notícia em Markdown.' },
                                            category: { type: 'string', enum: ['relatorio', 'analise', 'tendencia', 'noticia'], default: 'relatorio' },
                                            edition_label: { type: 'string', description: 'Rótulo da edição (ex.: Edição #02 · Fevereiro 2027).' },
                                            scheduled_for: { type: 'string', format: 'date-time', description: 'Data e hora prevista de publicação em ISO 8601 (ex.: 2027-01-10T09:00:00Z).' },
                                            pdf_url: { type: 'string', description: 'URL pública do arquivo PDF, se já hospedado.' },
                                            cover_image_url: { type: 'string', description: 'URL da imagem de capa opcional.' },
                                            ai_notes: { type: 'string', description: 'Notas da IA para ajudar Marinho na revisão/aprovação.' },
                                        },
                                    },
                                },
                            },
                        },
                        responses: {
                            '201': {
                                description: 'Conteúdo recebido e colocado em pending_approval aguardando aprovação humana.',
                            },
                        },
                    },
                },
                '/api/integrations/market-intelligence/reports/{id}': {
                    patch: {
                        operationId: 'updatePendingMarketReport',
                        summary: 'Atualiza um conteúdo que ainda está pendente de aprovação (não altera conteúdos já aprovados ou publicados).',
                        parameters: [
                            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
                        ],
                        requestBody: {
                            required: true,
                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'object',
                                        properties: {
                                            title: { type: 'string' },
                                            subtitle: { type: 'string' },
                                            summary: { type: 'string' },
                                            content_markdown: { type: 'string' },
                                            category: { type: 'string', enum: ['relatorio', 'analise', 'tendencia', 'noticia'] },
                                            edition_label: { type: 'string' },
                                            scheduled_for: { type: 'string', format: 'date-time' },
                                            pdf_url: { type: 'string' },
                                            cover_image_url: { type: 'string' },
                                            ai_notes: { type: 'string' },
                                        },
                                    },
                                },
                            },
                        },
                        responses: {
                            '200': { description: 'Rascunho atualizado e mantido em pending_approval.' },
                        },
                    },
                },
            },
        });
    });

    app.get('/api/integrations/market-intelligence/reports', requireIntegrationKey, async (_req: Request, res: Response) => {
        try {
            const r = await pool.query(
                `SELECT id, slug, title, subtitle, category, edition_label, status, scheduled_for, published_at, pdf_url, source, updated_at
                 FROM market_intelligence_reports
                 ORDER BY COALESCE(scheduled_for, published_at, created_at) DESC
                 LIMIT 50`
            );
            res.json({ reports: r.rows });
        } catch (err) {
            res.status(500).json({ error: 'Erro ao listar publicações.' });
        }
    });

    app.post('/api/integrations/market-intelligence/reports', requireIntegrationKey, largeJson, async (req: Request, res: Response) => {
        try {
            const b = req.body || {};
            const title = typeof b.title === 'string' ? b.title.trim() : '';
            if (!title) return res.status(400).json({ error: 'Campo "title" é obrigatório.' });

            const category = VALID_CATEGORIES.has(b.category) ? b.category : 'relatorio';
            const baseSlug = slugify(b.slug || title);
            const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;

            let pdfUrl = typeof b.pdf_url === 'string' ? b.pdf_url.trim() : '';
            let pdfFilename = typeof b.pdf_filename === 'string' ? b.pdf_filename.trim() : '';
            if (b.pdf_base64) {
                const uploaded = saveUploadedBase64('pdf', b.pdf_base64, pdfFilename || `${baseSlug}.pdf`);
                pdfUrl = uploaded.url;
                pdfFilename = uploaded.filename;
            }

            let coverUrl = typeof b.cover_image_url === 'string' ? b.cover_image_url.trim() : '';
            if (b.cover_base64) {
                const uploaded = saveUploadedBase64('cover', b.cover_base64, `${baseSlug}-cover.jpg`);
                coverUrl = uploaded.url;
            }

            const scheduledFor = b.scheduled_for ? new Date(b.scheduled_for).toISOString() : null;

            // Status é SEMPRE 'pending_approval' — a IA nunca publica direto
            const result = await pool.query(
                `INSERT INTO market_intelligence_reports (
                    slug, title, subtitle, summary, content_markdown, category, edition_label,
                    cover_image_url, pdf_url, pdf_filename, status, scheduled_for,
                    is_featured, source, ai_notes
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending_approval',$11,false,'chatgpt_api',$12)
                RETURNING id, slug, title, status, scheduled_for, created_at`,
                [
                    slug,
                    title,
                    String(b.subtitle || '').trim(),
                    String(b.summary || '').trim(),
                    String(b.content_markdown || '').trim(),
                    category,
                    String(b.edition_label || '').trim(),
                    coverUrl,
                    pdfUrl,
                    pdfFilename,
                    scheduledFor,
                    String(b.ai_notes || '').trim(),
                ]
            );

            res.status(201).json({
                ok: true,
                message: 'Conteúdo recebido com sucesso e enviado para aprovação do Marinho no painel Admin.',
                report: result.rows[0],
            });
        } catch (err: any) {
            console.error('[market-intelligence] chatgpt submit error:', err);
            res.status(400).json({ error: err.message || 'Erro ao registrar conteúdo.' });
        }
    });

    app.patch('/api/integrations/market-intelligence/reports/:id', requireIntegrationKey, largeJson, async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const cur = await pool.query('SELECT * FROM market_intelligence_reports WHERE id = $1', [id]);
            if (!cur.rowCount) return res.status(404).json({ error: 'Publicação não encontrada.' });

            const existing = cur.rows[0];
            if (existing.status !== 'pending_approval' && existing.status !== 'draft') {
                return res.status(403).json({
                    error: 'Este conteúdo já foi aprovado ou publicado e não pode ser alterado pela API de IA.',
                });
            }

            const b = req.body || {};
            let pdfUrl = b.pdf_url !== undefined ? String(b.pdf_url || '').trim() : existing.pdf_url;
            let pdfFilename = b.pdf_filename !== undefined ? String(b.pdf_filename || '').trim() : existing.pdf_filename;
            if (b.pdf_base64) {
                const uploaded = saveUploadedBase64('pdf', b.pdf_base64, pdfFilename || `${existing.slug}.pdf`);
                pdfUrl = uploaded.url;
                pdfFilename = uploaded.filename;
            }

            const updated = await pool.query(
                `UPDATE market_intelligence_reports SET
                    title = $1,
                    subtitle = $2,
                    summary = $3,
                    content_markdown = $4,
                    category = $5,
                    edition_label = $6,
                    cover_image_url = $7,
                    pdf_url = $8,
                    pdf_filename = $9,
                    scheduled_for = $10,
                    ai_notes = $11,
                    status = 'pending_approval',
                    updated_at = now()
                 WHERE id = $12
                 RETURNING id, slug, title, status, scheduled_for, updated_at`,
                [
                    b.title !== undefined ? String(b.title).trim() : existing.title,
                    b.subtitle !== undefined ? String(b.subtitle).trim() : existing.subtitle,
                    b.summary !== undefined ? String(b.summary).trim() : existing.summary,
                    b.content_markdown !== undefined ? String(b.content_markdown).trim() : existing.content_markdown,
                    b.category && VALID_CATEGORIES.has(b.category) ? b.category : existing.category,
                    b.edition_label !== undefined ? String(b.edition_label).trim() : existing.edition_label,
                    b.cover_image_url !== undefined ? String(b.cover_image_url).trim() : existing.cover_image_url,
                    pdfUrl,
                    pdfFilename,
                    b.scheduled_for !== undefined ? (b.scheduled_for ? new Date(b.scheduled_for).toISOString() : null) : existing.scheduled_for,
                    b.ai_notes !== undefined ? String(b.ai_notes).trim() : existing.ai_notes,
                    id,
                ]
            );

            res.json({
                ok: true,
                message: 'Rascunho atualizado e mantido na fila de aprovação.',
                report: updated.rows[0],
            });
        } catch (err: any) {
            res.status(400).json({ error: err.message || 'Erro ao atualizar rascunho.' });
        }
    });
}
