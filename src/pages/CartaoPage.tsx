import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const SOCIAL_LINKS = [
    {
        name: 'Instagram',
        url: 'https://www.instagram.com/marinhoponci/',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
        ),
    },
    {
        name: 'LinkedIn',
        url: 'https://www.linkedin.com/in/marinhoponci/',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect width="4" height="12" x="2" y="9" />
                <circle cx="4" cy="4" r="2" />
            </svg>
        ),
    },
    {
        name: 'YouTube',
        url: 'https://www.youtube.com/@marinhoponci',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                <path d="m10 15 5-3-5-3z" />
            </svg>
        ),
    },
    {
        name: 'Facebook',
        url: 'https://www.facebook.com/marinho.ponci/',
        icon: (
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
        ),
    },
];

export default function CartaoPage() {
    useEffect(() => {
        const previousTitle = document.title;
        document.title = 'Marinho Ponci | Cartão Virtual';

        let robots = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
        const createdRobots = !robots;
        const previousRobots = robots?.getAttribute('content') ?? null;

        if (!robots) {
            robots = document.createElement('meta');
            robots.setAttribute('name', 'robots');
            document.head.appendChild(robots);
        }
        robots.setAttribute('content', 'noindex,nofollow');

        return () => {
            document.title = previousTitle;
            if (robots) {
                if (createdRobots) {
                    robots.remove();
                } else if (previousRobots !== null) {
                    robots.setAttribute('content', previousRobots);
                }
            }
        };
    }, []);

    return (
        <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden selection:bg-accent-gold selection:text-black">
            {/* Ambient gold radial glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[500px] bg-accent-gold/[0.08] blur-[140px] rounded-full pointer-events-none" />

            <main className="relative z-10 w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
                {/* Profile Header */}
                <div className="flex flex-col items-center text-center">
                    <div className="relative mb-5">
                        <div className="absolute -inset-2 rounded-full bg-accent-gold/20 blur-xl pointer-events-none" />
                        <div className="relative w-32 h-32 rounded-full overflow-hidden ring-2 ring-accent-gold/50 ring-offset-4 ring-offset-[#0a0a0a] bg-[#141414]">
                            <img
                                src="/marinho-principal-800.webp"
                                alt="Marinho Ponci"
                                className="w-full h-full object-cover object-top grayscale contrast-125"
                            />
                        </div>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
                        Marinho <span className="text-accent-gold italic">Ponci</span>
                    </h1>
                    <p className="mt-1.5 text-xs sm:text-sm font-semibold text-white/65 max-w-xs leading-relaxed">
                        Especialista em Franchising &amp; Conselheiro Estratégico
                    </p>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-accent-gold/80 font-bold">
                        Consultoria Empresarial · Franchising Global
                    </p>

                    <img
                        src="/marinho-signature.webp"
                        alt="Assinatura Marinho Ponci"
                        className="h-12 w-auto object-contain mt-4 opacity-90"
                    />
                </div>

                {/* Primary CTA — Download vCard */}
                <div className="mt-6">
                    <a
                        href="/marinho-ponci.vcf"
                        download="Marinho-Ponci.vcf"
                        className="w-full py-4 px-5 bg-accent-gold text-black rounded-xl font-black text-xs sm:text-sm uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 hover:bg-white transition-all duration-300 shadow-[0_0_28px_rgba(225,169,96,0.28)]"
                    >
                        <span className="material-symbols-outlined text-xl">person_add</span>
                        Salvar na agenda
                    </a>
                </div>

                {/* Quick Contact Actions */}
                <div className="mt-4 space-y-2.5">
                    <a
                        href="https://wa.me/351961862223"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3.5 px-4 bg-white/[0.04] border border-white/10 hover:border-accent-gold/50 hover:bg-white/[0.07] rounded-xl flex items-center justify-between transition-all group"
                    >
                        <span className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-lg bg-accent-gold/10 border border-accent-gold/25 flex items-center justify-center text-accent-gold">
                                <span className="material-symbols-outlined text-lg">chat</span>
                            </span>
                            <span className="text-left">
                                <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white">WhatsApp</span>
                                <span className="block text-xs text-white/50">+351 961 862 223</span>
                            </span>
                        </span>
                        <span className="material-symbols-outlined text-white/30 group-hover:text-accent-gold transition-colors text-lg">
                            arrow_forward
                        </span>
                    </a>

                    <a
                        href="tel:+351961862223"
                        className="w-full py-3.5 px-4 bg-white/[0.04] border border-white/10 hover:border-accent-gold/50 hover:bg-white/[0.07] rounded-xl flex items-center justify-between transition-all group"
                    >
                        <span className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-lg bg-accent-gold/10 border border-accent-gold/25 flex items-center justify-center text-accent-gold">
                                <span className="material-symbols-outlined text-lg">call</span>
                            </span>
                            <span className="text-left">
                                <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white">Ligar</span>
                                <span className="block text-xs text-white/50">+351 961 862 223</span>
                            </span>
                        </span>
                        <span className="material-symbols-outlined text-white/30 group-hover:text-accent-gold transition-colors text-lg">
                            arrow_forward
                        </span>
                    </a>

                    <a
                        href="mailto:marinho.ponci@gmail.com"
                        className="w-full py-3.5 px-4 bg-white/[0.04] border border-white/10 hover:border-accent-gold/50 hover:bg-white/[0.07] rounded-xl flex items-center justify-between transition-all group"
                    >
                        <span className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-lg bg-accent-gold/10 border border-accent-gold/25 flex items-center justify-center text-accent-gold">
                                <span className="material-symbols-outlined text-lg">mail</span>
                            </span>
                            <span className="text-left">
                                <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white">E-mail</span>
                                <span className="block text-xs text-white/50">marinho.ponci@gmail.com</span>
                            </span>
                        </span>
                        <span className="material-symbols-outlined text-white/30 group-hover:text-accent-gold transition-colors text-lg">
                            arrow_forward
                        </span>
                    </a>

                    <Link
                        to="/"
                        className="w-full py-3.5 px-4 bg-white/[0.04] border border-white/10 hover:border-accent-gold/50 hover:bg-white/[0.07] rounded-xl flex items-center justify-between transition-all group"
                    >
                        <span className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-lg bg-accent-gold/10 border border-accent-gold/25 flex items-center justify-center text-accent-gold">
                                <span className="material-symbols-outlined text-lg">public</span>
                            </span>
                            <span className="text-left">
                                <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white">Site Oficial</span>
                                <span className="block text-xs text-white/50">marinhoponci.com</span>
                            </span>
                        </span>
                        <span className="material-symbols-outlined text-white/30 group-hover:text-accent-gold transition-colors text-lg">
                            arrow_forward
                        </span>
                    </Link>
                </div>

                {/* Social Icons */}
                <div className="mt-6 pt-5 border-t border-white/10">
                    <p className="text-center text-[10px] font-bold uppercase tracking-[0.22em] text-white/40 mb-3">
                        Redes Sociais
                    </p>
                    <div className="flex items-center justify-center gap-3">
                        {SOCIAL_LINKS.map((social) => (
                            <a
                                key={social.name}
                                href={social.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Abrir ${social.name}`}
                                title={social.name}
                                className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white/70 hover:text-accent-gold hover:border-accent-gold/50 transition-all duration-300"
                            >
                                {social.icon}
                            </a>
                        ))}
                    </div>
                </div>
            </main>

            <footer className="relative z-10 mt-6 text-center text-[10px] uppercase tracking-[0.2em] text-white/35">
                Portugal · Espanha · Brasil · Estados Unidos · Áustria
            </footer>
        </div>
    );
}
