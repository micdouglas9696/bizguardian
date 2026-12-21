import { useState, useEffect, useCallback } from 'react';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001' : 'https://api.marinhoponci.com');

export interface MarketReport {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    summary: string;
    content_markdown: string;
    category: 'relatorio' | 'analise' | 'tendencia' | 'noticia';
    edition_label: string;
    cover_image_url: string;
    pdf_url: string;
    pdf_filename: string;
    status: 'draft' | 'pending_approval' | 'approved' | 'published' | 'archived' | 'rejected';
    scheduled_for: string | null;
    published_at: string | null;
    is_featured: boolean;
    source: 'admin' | 'chatgpt_api';
    ai_notes: string;
    download_count: number;
    notified_subscribers_at?: string | null;
    created_at: string;
    updated_at: string;
}

export interface MarketSubscriber {
    id: string;
    name: string;
    email: string;
    company: string;
    whatsapp: string;
    is_active: boolean;
    created_at: string;
}

interface MarketSettings {
    whatsapp_channel_url: string;
    launch_date: string;
    institutional_tagline: string;
    chatgpt_api_key: string;
    chatgpt_api_key_from_env?: boolean;
    openapi_url: string;
}

interface MarketStats {
    pending_approval: number;
    scheduled: number;
    published: number;
    subscribers: number;
    total_downloads: number;
}

interface Props {
    onCountChange?: (pendingCount: number, totalCount: number) => void;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
    pending_approval: { label: 'Aguardando Aprovação', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
    approved: { label: 'Agendado', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
    published: { label: 'Publicado', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
    draft: { label: 'Rascunho', cls: 'bg-white/10 text-white/60 border-white/15' },
    archived: { label: 'Arquivado', cls: 'bg-white/5 text-white/40 border-white/10' },
    rejected: { label: 'Rejeitado', cls: 'bg-red-500/15 text-red-400 border-red-500/30' },
};

const CATEGORY_LABELS: Record<string, string> = {
    relatorio: 'Relatório PDF',
    analise: 'Análise',
    tendencia: 'Tendência',
    noticia: 'Notícia',
};

function toDateTimeLocal(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function readFileAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

export default function AdminMarketIntelligence({ onCountChange }: Props) {
    const [subTab, setSubTab] = useState<'reports' | 'subscribers' | 'integration'>('reports');
    const [reports, setReports] = useState<MarketReport[]>([]);
    const [subscribers, setSubscribers] = useState<MarketSubscriber[]>([]);
    const [stats, setStats] = useState<MarketStats>({ pending_approval: 0, scheduled: 0, published: 0, subscribers: 0, total_downloads: 0 });
    const [settings, setSettings] = useState<MarketSettings>({
        whatsapp_channel_url: '',
        launch_date: '2027-01-10T09:00:00Z',
        institutional_tagline: 'Inteligência de grandes empresas. Ao alcance de pequenos negócios.',
        chatgpt_api_key: '',
        openapi_url: '',
    });
    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
    const [statusFilter, setStatusFilter] = useState<string>('all');

    // Editor / Novo Relatório
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState({
        title: '',
        subtitle: '',
        summary: '',
        content_markdown: '',
        category: 'relatorio' as MarketReport['category'],
        edition_label: '',
        cover_image_url: '',
        pdf_url: '',
        pdf_filename: '',
        status: 'draft' as MarketReport['status'],
        scheduled_for: '',
        is_featured: false,
        ai_notes: '',
    });
    const [saving, setSaving] = useState(false);
    const [uploadingKind, setUploadingKind] = useState<'pdf' | 'cover' | null>(null);

    // Configs form
    const [waInput, setWaInput] = useState('');
    const [launchInput, setLaunchInput] = useState('');
    const [taglineInput, setTaglineInput] = useState('');
    const [showKey, setShowKey] = useState(false);

    const authHeader = () => {
        const token = localStorage.getItem('crm_admin_token') || '';
        return { Authorization: `Basic ${token}`, 'Content-Type': 'application/json' };
    };

    const flash = (type: 'ok' | 'err', text: string) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback(null), 4500);
    };

    const loadOverview = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/api/admin/market-intelligence/overview`, {
                headers: authHeader(),
            });
            if (!res.ok) throw new Error('Falha ao carregar Market Intelligence');
            const data = await res.json();
            setReports(data.reports || []);
            setSubscribers(data.subscribers || []);
            setStats(data.stats || { pending_approval: 0, scheduled: 0, published: 0, subscribers: 0, total_downloads: 0 });
            if (data.settings) {
                setSettings(data.settings);
                setWaInput(data.settings.whatsapp_channel_url || '');
                setLaunchInput(toDateTimeLocal(data.settings.launch_date || '2027-01-10T09:00:00Z'));
                setTaglineInput(data.settings.institutional_tagline || '');
            }
            onCountChange?.(data.stats?.pending_approval || 0, (data.reports || []).length);
        } catch (err: any) {
            flash('err', err.message || 'Erro de conexão com o backend');
        } finally {
            setLoading(false);
        }
    }, [onCountChange]);

    useEffect(() => {
        loadOverview();
    }, [loadOverview]);

    const openCreate = () => {
        setEditingId(null);
        setForm({
            title: '',
            subtitle: '',
            summary: '',
            content_markdown: '',
            category: 'relatorio',
            edition_label: '',
            cover_image_url: '/novo/market-portugal-2027.jpg',
            pdf_url: '',
            pdf_filename: '',
            status: 'approved',
            scheduled_for: '2027-01-10T09:00',
            is_featured: false,
            ai_notes: '',
        });
        setEditorOpen(true);
    };

    const openEdit = (r: MarketReport) => {
        setEditingId(r.id);
        setForm({
            title: r.title || '',
            subtitle: r.subtitle || '',
            summary: r.summary || '',
            content_markdown: r.content_markdown || '',
            category: r.category || 'relatorio',
            edition_label: r.edition_label || '',
            cover_image_url: r.cover_image_url || '',
            pdf_url: r.pdf_url || '',
            pdf_filename: r.pdf_filename || '',
            status: r.status || 'draft',
            scheduled_for: toDateTimeLocal(r.scheduled_for),
            is_featured: Boolean(r.is_featured),
            ai_notes: r.ai_notes || '',
        });
        setEditorOpen(true);
    };

    const handleUploadFile = async (kind: 'pdf' | 'cover', file: File | null) => {
        if (!file) return;
        setUploadingKind(kind);
        try {
            const dataBase64 = await readFileAsBase64(file);
            const res = await fetch(`${API_URL}/api/admin/market-intelligence/upload`, {
                method: 'POST',
                headers: authHeader(),
                body: JSON.stringify({ kind, data_base64: dataBase64, filename: file.name }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Erro no upload');
            if (kind === 'pdf') {
                setForm((prev) => ({ ...prev, pdf_url: data.url, pdf_filename: data.filename }));
            } else {
                setForm((prev) => ({ ...prev, cover_image_url: data.url }));
            }
            flash('ok', `${kind === 'pdf' ? 'PDF' : 'Capa'} enviado com sucesso!`);
        } catch (err: any) {
            flash('err', err.message || 'Falha ao enviar arquivo');
        } finally {
            setUploadingKind(null);
        }
    };

    const handleSaveReport = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim()) {
            flash('err', 'Informe o título da publicação.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                ...form,
                scheduled_for: form.scheduled_for ? new Date(form.scheduled_for).toISOString() : null,
            };
            const url = editingId
                ? `${API_URL}/api/admin/market-intelligence/reports/${editingId}`
                : `${API_URL}/api/admin/market-intelligence/reports`;
            const res = await fetch(url, {
                method: editingId ? 'PATCH' : 'POST',
                headers: authHeader(),
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Erro ao salvar');
            setEditorOpen(false);
            flash('ok', editingId ? 'Publicação atualizada.' : 'Publicação criada com sucesso.');
            loadOverview();
        } catch (err: any) {
            flash('err', err.message || 'Erro ao salvar');
        } finally {
            setSaving(false);
        }
    };

    const handleApprove = async (r: MarketReport, publishNow: boolean) => {
        try {
            const res = await fetch(`${API_URL}/api/admin/market-intelligence/reports/${r.id}/approve`, {
                method: 'POST',
                headers: authHeader(),
                body: JSON.stringify({ publish_now: publishNow, is_featured: publishNow }),
            });
            if (!res.ok) throw new Error('Falha ao aprovar');
            flash('ok', publishNow ? `"${r.title}" publicado agora!` : `"${r.title}" aprovado e agendado!`);
            loadOverview();
        } catch (err: any) {
            flash('err', err.message);
        }
    };

    const handleReject = async (r: MarketReport) => {
        try {
            const res = await fetch(`${API_URL}/api/admin/market-intelligence/reports/${r.id}/reject`, {
                method: 'POST',
                headers: authHeader(),
            });
            if (!res.ok) throw new Error('Falha ao rejeitar');
            flash('ok', `"${r.title}" marcado como rejeitado.`);
            loadOverview();
        } catch (err: any) {
            flash('err', err.message);
        }
    };

    const handleDeleteReport = async (r: MarketReport) => {
        if (!window.confirm(`Excluir permanentemente "${r.title}"?`)) return;
        try {
            await fetch(`${API_URL}/api/admin/market-intelligence/reports/${r.id}`, {
                method: 'DELETE',
                headers: authHeader(),
            });
            flash('ok', 'Publicação excluída.');
            loadOverview();
        } catch {
            flash('err', 'Erro ao excluir publicação.');
        }
    };

    const handleDeleteSubscriber = async (sub: MarketSubscriber) => {
        if (!window.confirm(`Remover ${sub.email} da newsletter?`)) return;
        try {
            await fetch(`${API_URL}/api/admin/market-intelligence/subscribers/${sub.id}`, {
                method: 'DELETE',
                headers: authHeader(),
            });
            loadOverview();
        } catch {
            flash('err', 'Erro ao remover inscrito.');
        }
    };

    const handleSaveSettings = async (regenerateKey = false) => {
        try {
            const res = await fetch(`${API_URL}/api/admin/market-intelligence/settings`, {
                method: 'PATCH',
                headers: authHeader(),
                body: JSON.stringify({
                    whatsapp_channel_url: waInput,
                    launch_date: launchInput ? new Date(launchInput).toISOString() : undefined,
                    institutional_tagline: taglineInput,
                    regenerate_api_key: regenerateKey,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Erro ao salvar');
            flash('ok', regenerateKey ? 'Nova API Key gerada! Atualize no Custom GPT.' : 'Configurações salvas.');
            loadOverview();
        } catch (err: any) {
            flash('err', err.message);
        }
    };

    const copyText = (value: string, label: string) => {
        navigator.clipboard.writeText(value);
        flash('ok', `${label} copiado para a área de transferência.`);
    };

    const exportSubscribersCsv = () => {
        const header = 'Nome,Email,Empresa,WhatsApp,Data\n';
        const rows = subscribers.map((s) =>
            [s.name, s.email, s.company, s.whatsapp, new Date(s.created_at).toISOString()]
                .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
                .join(',')
        ).join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `market-intelligence-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const filteredReports = statusFilter === 'all'
        ? reports
        : reports.filter((r) => r.status === statusFilter);

    if (loading) {
        return <div className="p-8 text-white/50 text-sm">Carregando módulo Market Intelligence...</div>;
    }

    return (
        <div className="space-y-6 animate-in fade-in">
            {feedback && (
                <div className={`px-4 py-3 rounded-xl text-sm font-bold border ${feedback.type === 'ok' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-red-500/15 border-red-500/30 text-red-400'}`}>
                    {feedback.text}
                </div>
            )}

            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-[#050505] border border-amber-500/20 p-5 rounded-2xl">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300/80">Fila de Aprovação (IA)</div>
                    <div className="text-3xl font-black mt-1 text-amber-300">{stats.pending_approval}</div>
                </div>
                <div className="bg-[#050505] border border-white/5 p-5 rounded-2xl">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Agendados</div>
                    <div className="text-3xl font-black mt-1 text-sky-300">{stats.scheduled}</div>
                </div>
                <div className="bg-[#050505] border border-white/5 p-5 rounded-2xl">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Publicados</div>
                    <div className="text-3xl font-black mt-1 text-emerald-400">{stats.published}</div>
                </div>
                <div className="bg-[#050505] border border-white/5 p-5 rounded-2xl">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Newsletter</div>
                    <div className="text-3xl font-black mt-1 text-white">{stats.subscribers}</div>
                </div>
                <div className="bg-[#050505] border border-white/5 p-5 rounded-2xl">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">Downloads PDF</div>
                    <div className="text-3xl font-black mt-1 text-white">{stats.total_downloads}</div>
                </div>
            </div>

            {/* Sub-navegação */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex gap-2 bg-[#050505] p-1.5 rounded-xl border border-white/10">
                    {([
                        ['reports', `Publicações & Aprovação (${reports.length})`],
                        ['subscribers', `Newsletter (${subscribers.length})`],
                        ['integration', 'Integração ChatGPT & Canal WhatsApp'],
                    ] as const).map(([key, label]) => (
                        <button
                            key={key}
                            onClick={() => setSubTab(key)}
                            className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-[0.18em] transition-all ${subTab === key ? 'bg-[#1CF28B] text-black' : 'text-white/50 hover:text-white'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {subTab === 'reports' && (
                    <div className="flex items-center gap-3">
                        <a
                            href="/market-intelligence"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-[0.18em] rounded-lg transition-all"
                        >
                            Ver página pública ↗
                        </a>
                        <button
                            onClick={openCreate}
                            className="px-4 py-2.5 bg-[#1CF28B] text-black text-[10px] font-black uppercase tracking-[0.18em] rounded-lg hover:brightness-110 transition-all"
                        >
                            + Nova Publicação
                        </button>
                    </div>
                )}
            </div>

            {/* ====== SUB-ABA: PUBLICAÇÕES & FILA DE APROVAÇÃO ====== */}
            {subTab === 'reports' && (
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                        {[
                            ['all', 'Todos'],
                            ['pending_approval', `Pendentes IA (${stats.pending_approval})`],
                            ['approved', 'Agendados'],
                            ['published', 'Publicados'],
                            ['draft', 'Rascunhos'],
                        ].map(([val, lbl]) => (
                            <button
                                key={val}
                                onClick={() => setStatusFilter(val)}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.14em] border transition-all ${statusFilter === val ? 'bg-white/15 border-white/30 text-white' : 'bg-white/[0.02] border-white/10 text-white/50 hover:text-white'}`}
                            >
                                {lbl}
                            </button>
                        ))}
                    </div>

                    <div className="space-y-3">
                        {filteredReports.length === 0 ? (
                            <div className="bg-[#050505] border border-white/5 rounded-2xl p-10 text-center text-white/40 text-sm">
                                Nenhuma publicação neste filtro.
                            </div>
                        ) : filteredReports.map((r) => {
                            const st = STATUS_META[r.status] || STATUS_META.draft;
                            return (
                                <div key={r.id} className="bg-[#050505] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row gap-5 lg:items-center justify-between hover:border-white/20 transition-colors">
                                    <div className="space-y-2 flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`px-2.5 py-0.5 rounded border text-[10px] font-black uppercase tracking-[0.14em] ${st.cls}`}>
                                                {st.label}
                                            </span>
                                            <span className="px-2.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
                                                {CATEGORY_LABELS[r.category] || r.category}
                                            </span>
                                            {r.source === 'chatgpt_api' && (
                                                <span className="px-2.5 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-[10px] font-black uppercase tracking-[0.14em] text-purple-300">
                                                    Enviado pelo ChatGPT
                                                </span>
                                            )}
                                            {r.is_featured && (
                                                <span className="px-2.5 py-0.5 rounded bg-[#1CF28B]/15 border border-[#1CF28B]/30 text-[10px] font-black uppercase tracking-[0.14em] text-[#1CF28B]">
                                                    Destaque
                                                </span>
                                            )}
                                            {r.pdf_url && (
                                                <a href={r.pdf_url} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#1CF28B] underline">
                                                    PDF anexado ({r.download_count} downloads)
                                                </a>
                                            )}
                                        </div>

                                        <div>
                                            <h3 className="text-lg font-black text-white">{r.title}</h3>
                                            {r.subtitle && <p className="text-sm text-white/60">{r.subtitle}</p>}
                                        </div>

                                        {r.ai_notes && (
                                            <div className="text-xs text-amber-200/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                                                <strong>Nota da IA:</strong> {r.ai_notes}
                                            </div>
                                        )}

                                        <div className="flex flex-wrap gap-4 text-[11px] text-white/40">
                                            {r.edition_label && <span>{r.edition_label}</span>}
                                            {r.scheduled_for && (
                                                <span>Previsto para: <strong className="text-white/80">{new Date(r.scheduled_for).toLocaleString('pt-BR')}</strong></span>
                                            )}
                                            {r.published_at && (
                                                <span>Publicado em: <strong className="text-emerald-300">{new Date(r.published_at).toLocaleString('pt-BR')}</strong></span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        {(r.status === 'pending_approval' || r.status === 'draft') && (
                                            <>
                                                <button
                                                    onClick={() => handleApprove(r, false)}
                                                    className="px-3.5 py-2 bg-[#1CF28B] text-black text-[10px] font-black uppercase tracking-[0.15em] rounded-lg hover:brightness-110 transition-all"
                                                >
                                                    Aprovar e Agendar
                                                </button>
                                                <button
                                                    onClick={() => handleApprove(r, true)}
                                                    className="px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg transition-all"
                                                >
                                                    Publicar Agora
                                                </button>
                                            </>
                                        )}
                                        {r.status === 'approved' && (
                                            <button
                                                onClick={() => handleApprove(r, true)}
                                                className="px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg transition-all"
                                            >
                                                Publicar Agora
                                            </button>
                                        )}
                                        {r.status === 'published' && (
                                            <button
                                                onClick={async () => {
                                                    if (!window.confirm(`Disparar e-mail da edição "${r.title}" para todos os inscritos ativos da newsletter?`)) return;
                                                    try {
                                                        const res = await fetch(`${API_URL}/api/admin/market-intelligence/reports/${r.id}/notify-subscribers`, {
                                                            method: 'POST',
                                                            headers: authHeader(),
                                                        });
                                                        const data = await res.json();
                                                        if (!res.ok) throw new Error(data.error || 'Falha no disparo');
                                                        flash('ok', `Newsletter disparada: ${data.sent} enviado(s)${data.failed ? `, ${data.failed} falha(s)` : ''}.`);
                                                        loadOverview();
                                                    } catch (err: any) {
                                                        flash('err', err.message || 'Erro ao disparar newsletter');
                                                    }
                                                }}
                                                className="px-3.5 py-2 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg transition-all"
                                            >
                                                {r.notified_subscribers_at ? 'Reenviar Newsletter' : 'Disparar Newsletter'}
                                            </button>
                                        )}
                                        <button
                                            onClick={() => openEdit(r)}
                                            className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-[0.15em] rounded-lg transition-all"
                                        >
                                            Editar / PDF
                                        </button>
                                        {r.status === 'pending_approval' && (
                                            <button
                                                onClick={() => handleReject(r)}
                                                className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-400 text-[10px] font-black uppercase tracking-[0.15em] rounded-lg transition-all"
                                            >
                                                Rejeitar
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleDeleteReport(r)}
                                            className="p-2 rounded-lg hover:bg-red-500/15 text-white/30 hover:text-red-400 transition-colors"
                                            title="Excluir"
                                        >
                                            <span className="material-symbols-outlined text-base">delete</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ====== SUB-ABA: NEWSLETTER ====== */}
            {subTab === 'subscribers' && (
                <div className="space-y-4">
                    <div className="flex justify-end">
                        <button
                            onClick={exportSubscribersCsv}
                            disabled={subscribers.length === 0}
                            className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-[0.18em] rounded-lg disabled:opacity-40"
                        >
                            Exportar CSV ({subscribers.length})
                        </button>
                    </div>
                    <div className="overflow-x-auto bg-[#050505] border border-white/5 rounded-2xl">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/10 text-[10px] font-black uppercase tracking-[0.25em] text-white/40 bg-white/[0.02]">
                                    <th className="p-4">Data</th>
                                    <th className="p-4">Nome</th>
                                    <th className="p-4">E-mail</th>
                                    <th className="p-4">Empresa</th>
                                    <th className="p-4 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {subscribers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-8 text-center text-white/40 text-sm">Nenhum inscrito na newsletter ainda.</td>
                                    </tr>
                                ) : subscribers.map((s) => (
                                    <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                                        <td className="p-4 text-xs text-white/50">{new Date(s.created_at).toLocaleDateString('pt-BR')}</td>
                                        <td className="p-4 font-bold text-sm">{s.name || '—'}</td>
                                        <td className="p-4 text-sm text-[#1CF28B]">{s.email}</td>
                                        <td className="p-4 text-xs text-white/60">{s.company || '—'}</td>
                                        <td className="p-4 text-right">
                                            <button onClick={() => handleDeleteSubscriber(s)} className="p-1.5 text-white/30 hover:text-red-400">
                                                <span className="material-symbols-outlined text-base">delete</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ====== SUB-ABA: INTEGRAÇÃO CHATGPT & CONFIGURAÇÕES ====== */}
            {subTab === 'integration' && (
                <div className="grid lg:grid-cols-2 gap-6">
                    {/* Configurações gerais e Canal WhatsApp */}
                    <div className="bg-[#050505] border border-white/10 rounded-2xl p-6 space-y-5">
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-[0.18em] text-[#1CF28B]">Configurações da Página</h3>
                            <p className="text-xs text-white/50 mt-1">Atualize o link do canal de WhatsApp e a data oficial do lançamento.</p>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">Link do Canal de WhatsApp</label>
                            <input
                                type="url"
                                value={waInput}
                                onChange={(e) => setWaInput(e.target.value)}
                                placeholder="https://whatsapp.com/channel/..."
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#1CF28B]"
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">Data da 1ª Edição Oficial</label>
                            <input
                                type="datetime-local"
                                value={launchInput}
                                onChange={(e) => setLaunchInput(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#1CF28B]"
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">Assinatura Institucional</label>
                            <input
                                type="text"
                                value={taglineInput}
                                onChange={(e) => setTaglineInput(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#1CF28B]"
                            />
                        </div>

                        <button
                            onClick={() => handleSaveSettings(false)}
                            className="px-5 py-3 bg-[#1CF28B] text-black text-[10px] font-black uppercase tracking-[0.2em] rounded-lg hover:brightness-110 transition-all"
                        >
                            Salvar Configurações
                        </button>
                    </div>

                    {/* Credenciais e Guia do Custom GPT */}
                    <div className="bg-[#050505] border border-[#1CF28B]/25 rounded-2xl p-6 space-y-5">
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-[0.18em] text-[#1CF28B]">Integração Segura · ChatGPT (Custom GPT Actions)</h3>
                            <p className="text-xs text-white/60 mt-1">
                                O ChatGPT consegue enviar relatórios, análises e datas previstas — mas <strong>tudo entra como "Aguardando Aprovação"</strong> até você aprovar aqui.
                            </p>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">URL do Schema OpenAPI (colar em "Import from URL" no ChatGPT)</label>
                            <div className="flex gap-2">
                                <input
                                    readOnly
                                    value={settings.openapi_url}
                                    className="flex-1 bg-black/60 border border-white/10 rounded-lg px-3 py-2.5 text-xs text-white/80 font-mono"
                                />
                                <button
                                    onClick={() => copyText(settings.openapi_url, 'URL OpenAPI')}
                                    className="px-3.5 py-2 bg-white/10 hover:bg-white/15 text-white text-[10px] font-black uppercase tracking-[0.15em] rounded-lg"
                                >
                                    Copiar
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-2">API Key (Header: X-API-Key)</label>
                            <div className="flex gap-2">
                                <input
                                    readOnly
                                    type={showKey ? 'text' : 'password'}
                                    value={settings.chatgpt_api_key}
                                    className="flex-1 bg-black/60 border border-white/10 rounded-lg px-3 py-2.5 text-xs text-[#1CF28B] font-mono"
                                />
                                <button
                                    onClick={() => setShowKey((v) => !v)}
                                    className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/70 text-[10px] font-bold uppercase rounded-lg"
                                >
                                    {showKey ? 'Ocultar' : 'Ver'}
                                </button>
                                <button
                                    onClick={() => copyText(settings.chatgpt_api_key, 'API Key')}
                                    className="px-3.5 py-2 bg-[#1CF28B] text-black text-[10px] font-black uppercase tracking-[0.15em] rounded-lg"
                                >
                                    Copiar
                                </button>
                            </div>
                            {!settings.chatgpt_api_key_from_env && (
                                <button
                                    onClick={() => {
                                        if (window.confirm('Gerar nova chave? A chave antiga do ChatGPT deixará de funcionar.')) {
                                            handleSaveSettings(true);
                                        }
                                    }}
                                    className="mt-2 text-[10px] text-amber-300/80 hover:text-amber-300 underline"
                                >
                                    Regenerar API Key
                                </button>
                            )}
                        </div>

                        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 text-xs text-white/70 space-y-2">
                            <div className="font-black uppercase tracking-[0.15em] text-[10px] text-white">Como conectar no seu ChatGPT em 3 passos:</div>
                            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                                <li>No ChatGPT, abra o seu <strong>GPT Personalizado → Configure → Create new action</strong>.</li>
                                <li>Clique em <strong>Import from URL</strong> e cole a URL do Schema OpenAPI acima.</li>
                                <li>Em <strong>Authentication</strong>, selecione <strong>API Key → Custom → Header: <code>X-API-Key</code></strong> e cole a chave acima.</li>
                            </ol>
                        </div>
                    </div>
                </div>
            )}

            {/* ====== MODAL EDITOR / CRIAR PUBLICAÇÃO ====== */}
            {editorOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
                    <form onSubmit={handleSaveReport} className="bg-[#080808] border border-white/15 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h3 className="text-lg font-black uppercase tracking-tight">
                                {editingId ? 'Editar Publicação' : 'Nova Publicação · Market Intelligence'}
                            </h3>
                            <button type="button" onClick={() => setEditorOpen(false)} className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4">
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Título *</label>
                                    <input
                                        required
                                        value={form.title}
                                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                                        placeholder="Ex.: Portugal 2026/2027"
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Rótulo da Edição</label>
                                    <input
                                        value={form.edition_label}
                                        onChange={(e) => setForm({ ...form, edition_label: e.target.value })}
                                        placeholder="Ex.: Edição #01 · Lançamento"
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Subtítulo</label>
                                <input
                                    value={form.subtitle}
                                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                                    placeholder="Ex.: Balanço de 2026 e previsões para 2027."
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                />
                            </div>

                            <div className="grid md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Categoria</label>
                                    <select
                                        value={form.category}
                                        onChange={(e) => setForm({ ...form, category: e.target.value as MarketReport['category'] })}
                                        className="w-full bg-[#121212] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                    >
                                        <option value="relatorio">Relatório PDF</option>
                                        <option value="analise">Análise de Mercado</option>
                                        <option value="tendencia">Tendência de Consumo</option>
                                        <option value="noticia">Notícia</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Status</label>
                                    <select
                                        value={form.status}
                                        onChange={(e) => setForm({ ...form, status: e.target.value as MarketReport['status'] })}
                                        className="w-full bg-[#121212] border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                    >
                                        <option value="pending_approval">Aguardando Aprovação</option>
                                        <option value="approved">Aprovado (Agendado)</option>
                                        <option value="published">Publicado</option>
                                        <option value="draft">Rascunho</option>
                                        <option value="archived">Arquivado</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Data Prevista</label>
                                    <input
                                        type="datetime-local"
                                        value={form.scheduled_for}
                                        onChange={(e) => setForm({ ...form, scheduled_for: e.target.value })}
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Resumo Executivo</label>
                                <textarea
                                    rows={2}
                                    value={form.summary}
                                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/50 mb-1.5">Análise / Conteúdo Completo (Markdown)</label>
                                <textarea
                                    rows={6}
                                    value={form.content_markdown}
                                    onChange={(e) => setForm({ ...form, content_markdown: e.target.value })}
                                    placeholder="## Principais destaques..."
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono"
                                />
                            </div>

                            {/* Uploads PDF e Capa */}
                            <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                                <div className="space-y-2">
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-[#1CF28B]">Arquivo PDF do Relatório</label>
                                    <input
                                        type="file"
                                        accept="application/pdf"
                                        onChange={(e) => handleUploadFile('pdf', e.target.files?.[0] || null)}
                                        className="block w-full text-xs text-white/70 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-[#1CF28B] file:text-black file:font-bold"
                                    />
                                    <input
                                        value={form.pdf_url}
                                        onChange={(e) => setForm({ ...form, pdf_url: e.target.value })}
                                        placeholder="Ou cole a URL do PDF..."
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                                    />
                                    {uploadingKind === 'pdf' && <p className="text-xs text-amber-300">Enviando PDF...</p>}
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-white/70">Imagem de Capa</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => handleUploadFile('cover', e.target.files?.[0] || null)}
                                        className="block w-full text-xs text-white/70 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-white/15 file:text-white file:font-bold"
                                    />
                                    <input
                                        value={form.cover_image_url}
                                        onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                                        placeholder="/novo/market-portugal-2027.jpg"
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
                                    />
                                    {uploadingKind === 'cover' && <p className="text-xs text-amber-300">Enviando imagem...</p>}
                                </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer pt-1">
                                <input
                                    type="checkbox"
                                    checked={form.is_featured}
                                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                                />
                                Definir como edição principal em destaque no topo da página
                            </label>
                        </div>

                        <div className="p-5 border-t border-white/10 flex justify-end gap-3 bg-white/[0.02]">
                            <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white/70 text-[10px] font-black uppercase tracking-[0.18em] rounded-lg">
                                Cancelar
                            </button>
                            <button type="submit" disabled={saving} className="px-6 py-2.5 bg-[#1CF28B] text-black text-[10px] font-black uppercase tracking-[0.18em] rounded-lg hover:brightness-110 disabled:opacity-50">
                                {saving ? 'Salvando...' : 'Salvar Publicação'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
