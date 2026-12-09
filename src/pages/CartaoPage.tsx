import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const SOCIAL_LINKS = [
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
        <div className="min-h-screen bg-black text-white flex flex-col items-center selection:bg-accent-gold selection:text-black">
            <main className="w-full max-w-md mx-auto pb-12">
                {/* Full-bleed Hero */}
                <div className="relative w-full overflow-hidden bg-gradient-to-b from-[#17191b] via-[#111314] to-black">
                    <img
                        src="/cartao/marinho-cartao-hero.webp"
                        alt="Marinho Ponci"
                        className="w-full h-auto block object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black via-black/85 to-transparent pointer-events-none" />
                </div>

                {/* Overlapping Headline */}
                <div className="relative -mt-24 px-5 text-center z-10">
                    <h1 className="text-5xl sm:text-6xl font-black italic tracking-tight text-accent-gold leading-none">
                        38 anos
                    </h1>
                    <p className="mt-2 text-base sm:text-lg text-white/90 font-normal leading-snug">
                        conectando <strong className="font-black italic text-white">marcas, pessoas</strong> e{' '}
                        <strong className="font-black italic text-white">mercados.</strong>
                    </p>
                    <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.32em] text-white/45">
                        Business Architect
                    </p>
                </div>

                {/* Actions Container */}
                <div className="px-5 mt-7">
                    {/* Primary CTA — Download vCard */}
                    <a
                        href="/marinho-ponci.vcf"
                        download="Marinho-Ponci.vcf"
                        className="w-full py-4 px-5 bg-accent-gold text-black font-black text-xs sm:text-sm uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 hover:bg-white transition-all duration-300 shadow-[0_0_28px_rgba(225,169,96,0.28)]"
                    >
                        <span className="material-symbols-outlined text-xl">person_add</span>
                        Salvar na agenda
                    </a>

                    {/* Quick Contact Actions */}
                    <div className="mt-4 space-y-2.5">
                        <a
                            href="https://wa.me/351961862223"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-3.5 px-4 bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between transition-all group"
                        >
                            <span className="flex items-center gap-3">
                                <span className="w-9 h-9 bg-accent-gold/10 flex items-center justify-center text-accent-gold">
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.328-5.141-4.531-.141-.203-1.219-1.625-1.219-3.094 0-1.469.766-2.188 1.047-2.484.281-.313.609-.375.813-.375.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.094.203-.156.328-.313.516-.156.172-.328.391-.469.516-.156.156-.313.328-.141.625.172.313.781 1.297 1.672 2.094 1.156 1.031 2.125 1.344 2.422 1.5.313.156.484.125.672-.078.188-.219.797-.938 1.016-1.25.203-.313.422-.266.703-.156.281.109 1.797.844 2.109 1 .313.156.516.234.594.359.078.141.078.797-.172 1.5z" />
                                    </svg>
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
                            className="w-full py-3.5 px-4 bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between transition-all group"
                        >
                            <span className="flex items-center gap-3">
                                <span className="w-9 h-9 bg-accent-gold/10 flex items-center justify-center text-accent-gold">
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
                            className="w-full py-3.5 px-4 bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between transition-all group"
                        >
                            <span className="flex items-center gap-3">
                                <span className="w-9 h-9 bg-accent-gold/10 flex items-center justify-center text-accent-gold">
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
                            to="/link"
                            className="w-full py-3.5 px-4 bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between transition-all group"
                        >
                            <span className="flex items-center gap-3">
                                <span className="w-9 h-9 bg-accent-gold/10 flex items-center justify-center text-accent-gold">
                                    <span className="material-symbols-outlined text-lg">public</span>
                                </span>
                                <span className="text-left">
                                    <span className="block text-xs font-bold uppercase tracking-[0.14em] text-white">Site Oficial</span>
                                    <span className="block text-xs text-white/50">marinhoponci.com/link</span>
                                </span>
                            </span>
                            <span className="material-symbols-outlined text-white/30 group-hover:text-accent-gold transition-colors text-lg">
                                arrow_forward
                            </span>
                        </Link>
                    </div>

                    {/* Social Icons */}
                    <div className="flex justify-center gap-6 mt-8">
                        {SOCIAL_LINKS.map((social) => (
                            <a
                                key={social.name}
                                href={social.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Abrir ${social.name}`}
                                title={social.name}
                                className="text-white/80 hover:text-accent-gold transition-colors p-2"
                            >
                                {social.icon}
                            </a>
                        ))}
                    </div>

                    {/* Signature Footer */}
                    <div className="mt-6 flex justify-center">
                        <img
                            src="/marinho-ponci-logo.webp"
                            alt="Marinho Ponci"
                            className="h-12 sm:h-14 w-auto opacity-90"
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}
