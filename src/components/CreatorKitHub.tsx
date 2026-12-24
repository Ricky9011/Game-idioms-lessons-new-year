import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  GraduationCap,
  Image as ImageIcon,
  Loader2,
  QrCode,
  Sparkles,
  Store,
} from 'lucide-react';
import { downloadMasterKitZip, type MasterZipProgress } from '../utils/masterKitZip';

const LIVE_URL = 'https://fluffy-new-year-magic.vercel.app';

interface DownloadItem {
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  filename: string;
  sizeLabel: string;
}

const KDP_BOOKS: readonly DownloadItem[] = [
  {
    title: 'Amazon KDP — Edición Español (28 págs)',
    subtitle: 'El Gran Desorden en la Bola de Nieve Mágica de Fluff · 8.625×8.75" Bleed · QR ?lang=es',
    badge: 'ES · KDP',
    href: '/kits/KDP_Libro_Espanol_Fluff_28p_Bleed.pdf',
    filename: 'KDP_Libro_Espanol_Fluff_28p_Bleed.pdf',
    sizeLabel: '3.6 MB · 28 págs',
  },
  {
    title: 'Amazon KDP — English Edition (28 pages)',
    subtitle: 'Fluff’s Magic Snow Globe: New Year Mix-Up! · 8.625×8.75" Bleed · QR ?lang=en',
    badge: 'EN · KDP',
    href: '/kits/KDP_Book_English_Fluff_28p_Bleed.pdf',
    filename: 'KDP_Book_English_Fluff_28p_Bleed.pdf',
    sizeLabel: '3.6 MB · 28 pages',
  },
  {
    title: 'Amazon KDP — Edição Português Brasil (28 págs)',
    subtitle: 'A Grande Bagunça no Globo de Neve Mágico de Fluff · 8.625×8.75" Bleed · QR ?lang=pt',
    badge: 'PT · KDP',
    href: '/kits/KDP_Livro_Portugues_Fluff_28p_Bleed.pdf',
    filename: 'KDP_Livro_Portugues_Fluff_28p_Bleed.pdf',
    sizeLabel: '3.6 MB · 28 págs',
  },
];

const KDP_COVERS: readonly DownloadItem[] = [
  {
    title: 'Portada Tapa Blanda KDP — Español (PDF)',
    subtitle: 'Contraportada + lomo + portada · 17.316×8.75" exacto con zona libre para código de barras',
    badge: 'ES · COVER',
    href: '/kits/KDP_Portada_TapaBlanda_Espanol_17.32x8.75.pdf',
    filename: 'KDP_Portada_TapaBlanda_Espanol_17.32x8.75.pdf',
    sizeLabel: '596 KB · 17.32×8.75"',
  },
  {
    title: 'Paperback Wrap Cover KDP — English (PDF)',
    subtitle: 'Back + spine + front · Exact 17.316×8.75" bleed with reserved ISBN barcode area',
    badge: 'EN · COVER',
    href: '/kits/KDP_Cover_Paperback_English_17.32x8.75.pdf',
    filename: 'KDP_Cover_Paperback_English_17.32x8.75.pdf',
    sizeLabel: '596 KB · 17.32×8.75"',
  },
  {
    title: 'Capa Brochura KDP — Português (PDF)',
    subtitle: 'Contracapa + lombada + capa · 17.316×8.75" com espaço livre para código de barras',
    badge: 'PT · COVER',
    href: '/kits/KDP_Capa_Brochura_Portugues_17.32x8.75.pdf',
    filename: 'KDP_Capa_Brochura_Portugues_17.32x8.75.pdf',
    sizeLabel: '599 KB · 17.32×8.75"',
  },
  {
    title: 'ZIP Todas las Portadas (3 Wrap PDF + 3 Kindle/Tiendas JPG 300 DPI)',
    subtitle: 'Incluye las 3 portadas tapa blanda + 3 portadas cuadradas 2550×2550 px para Kindle/Payhip/Estante',
    badge: 'ZIP · 6 PORTADAS',
    href: '/kits/Portadas_KDP_Kindle_y_Tiendas_Fluff.zip',
    filename: 'Portadas_KDP_Kindle_y_Tiendas_Fluff.zip',
    sizeLabel: '3.8 MB · 6 archivos',
  },
];

const DIGITAL_KITS: readonly DownloadItem[] = [
  {
    title: 'ZIP Completo — Payhip & Estante.store (Trilingüe)',
    subtitle: 'Incluye los 4 PDFs listos con el Fluff real del juego: Acceso QR + Cuento + Colorear + Guía',
    badge: 'ZIP · PAYHIP',
    href: '/kits/Kit_Digital_Payhip_Estante_Fluff_ES_PT_EN.zip',
    filename: 'Kit_Digital_Payhip_Estante_Fluff_ES_PT_EN.zip',
    sizeLabel: '3.5 MB · 4 PDFs',
  },
  {
    title: 'Teachers Pay Teachers — Classroom Edition Pack (EN)',
    subtitle: 'Plan de clase 45–60 min + 6 tarjetas ESL/TPR + 3 hojas de trabajo + Diploma + QR Aula',
    badge: 'TpT · EN-GB',
    href: '/kits/TpT_Classroom_Edition_Fluff_EN_Pack.pdf',
    filename: 'TpT_Classroom_Edition_Fluff_EN_Pack.pdf',
    sizeLabel: '2.6 MB · 12 pages',
  },
  {
    title: 'Pack Ilustraciones 300 DPI (2550×2550 px) + Fluff Original + 5 QRs',
    subtitle: '8 escenas Pixar con tu Fluff turquesa real + 4 colorear a 300 DPI + Fluff original + 5 QRs PNG',
    badge: '300 DPI · ART',
    href: '/kits/Ilustraciones_300DPI_2550x2550_Fluff.zip',
    filename: 'Ilustraciones_300DPI_2550x2550_Fluff.zip',
    sizeLabel: '12 MB · 18 archivos',
  },
];

const ESTANTE_INDIVIDUAL: readonly DownloadItem[] = [
  {
    title: '1. Acceso_al_Juego_Fluff.pdf',
    subtitle: 'Hoja VIP con botón clicable, QR y clave FLUFF2026',
    badge: '1 pág',
    href: '/kits/estante/Acceso_al_Juego_Fluff.pdf',
    filename: 'Acceso_al_Juego_Fluff.pdf',
    sizeLabel: '360 KB',
  },
  {
    title: '2. Cuento_Fluff_Snow_Globe_Trilingue.pdf',
    subtitle: 'Los 6 episodios en ES / PT / EN + glosario ilustrado',
    badge: '8 págs',
    href: '/kits/estante/Cuento_Fluff_Snow_Globe_Trilingue.pdf',
    filename: 'Cuento_Fluff_Snow_Globe_Trilingue.pdf',
    sizeLabel: '2.8 MB',
  },
  {
    title: '3. Actividades_y_Colorear_Fluff.pdf',
    subtitle: '4 láminas de colorear con vocabulario trilingüe',
    badge: '4 págs',
    href: '/kits/estante/Actividades_y_Colorear_Fluff.pdf',
    filename: 'Actividades_y_Colorear_Fluff.pdf',
    sizeLabel: '1.0 MB',
  },
  {
    title: '4. Guia_para_Padres_y_Profes.pdf',
    subtitle: 'Uso con 1–4 niños, autoguardado y diplomas PNG',
    badge: '1 pág',
    href: '/kits/estante/Guia_para_Padres_y_Profes.pdf',
    filename: 'Guia_para_Padres_y_Profes.pdf',
    sizeLabel: '57 KB',
  },
];

const QR_ITEMS = [
  {
    label: 'Edición Español (KDP)',
    url: `${LIVE_URL}/?lang=es&code=FLUFF2026`,
    img: '/kits/qr/QR_Edicion_Espanol.png',
    file: 'QR_Edicion_Espanol.png',
  },
  {
    label: 'English Edition (KDP)',
    url: `${LIVE_URL}/?lang=en&code=FLUFF2026`,
    img: '/kits/qr/QR_Edicion_Ingles.png',
    file: 'QR_Edicion_Ingles.png',
  },
  {
    label: 'Edição Português (KDP)',
    url: `${LIVE_URL}/?lang=pt&code=FLUFF2026`,
    img: '/kits/qr/QR_Edicion_Portugues.png',
    file: 'QR_Edicion_Portugues.png',
  },
  {
    label: 'Aula / Teachers (TpT)',
    url: `${LIVE_URL}/?mode=english`,
    img: '/kits/qr/QR_Edicion_Aula_Teachers.png',
    file: 'QR_Edicion_Aula_Teachers.png',
  },
  {
    label: 'Global Trilingüe (Payhip)',
    url: `${LIVE_URL}/?code=FLUFF2026`,
    img: '/kits/qr/QR_Global_Trilingue.png',
    file: 'QR_Global_Trilingue.png',
  },
] as const;

const COPY_BLOCKS = [
  {
    id: 'kdp-es',
    label: 'Amazon KDP / Payhip / Estante (Español)',
    title:
      'El Gran Desorden en la Bola de Nieve Mágica de Fluff: Cuento Interactivo con Acertijos, Juegos y App Educativa',
    keywords:
      'cuento navidad niños 4 8 años, libro interactivo infantil con qr, actividades año nuevo niños, aprender ingles portugues jugando, libro colorear navidad infantil, juegos memoria colores niños, regalo educativo navidad niños',
    categories:
      'Libros infantiles > Fiestas y celebraciones > Navidad y Año Nuevo | Libros infantiles > Educación y aprendizaje temprano',
    body: `¡Una emergencia mágica antes de medianoche! ¿Podrás ayudar a Fluff a salvar el Año Nuevo?

Alguien agitó demasiado fuerte la Bola de Nieve Mágica de Fluff y todo quedó patas arriba: el árbol de Navidad es rosa y tiene plátanos colgando, la casita está al revés, hay pingüinos tomando sol y las luces perdieron su secuencia.

Más que un cuento, una aventura interactiva para leer, moverse y aprender:
• 6 retos ilustrados paso a paso: Acertijos de colores, números, memoria visual, secuencias lógicas y misiones físicas para jugar en familia.
• Acceso incluido a la App Web Interactiva (con código QR en el interior): Escanea el código del libro y entra sin registros ni suscripciones al juego con voz narrada, efectos mágicos y modo multijugador (1 a 4 niños).
• Aprendizaje de idiomas natural: Ideal para niños de 4 a 8 años. Incluye glosario ilustrado en Español, Inglés y Portugués.
• Diploma Oficial de Ayudante Mágico: Listo para completar al finalizar la misión.`,
  },
  {
    id: 'tpt-en',
    label: 'Teachers Pay Teachers & Amazon KDP (English)',
    title:
      'Fluff’s Magic Snow Globe: New Year Mix-Up! | Interactive ESL/EFL Story + Voice Web Game (Ages 4–8)',
    keywords:
      'christmas interactive picture book kids 4 8, new year story puzzle book children, esl efl holiday lesson game british english, kids winter activity coloring book qr, bilingual spanish portuguese english kids, preschool kindergarten winter tpr game, holiday gift picture book ages 5 7',
    categories:
      'Children’s Books > Holidays & Celebrations > Christmas & New Year | Education & Reference > Foreign Language Learning',
    body: `Bring holiday magic to your home or classroom with an interactive, screen-plus-movement adventure! Designed for young learners and ESL/EFL beginners (ages 4–8), this resource combines an illustrated 6-challenge storybook with direct browser access to Fluff’s Magic Snow Globe.

What’s Included:
• Interactive Voice Web Game: No logins or sign-ups required. Features clear studio voice narration, slow-speech mode for beginners, and 1–4 student turn rotation.
• 6 Hands-On Illustrated Challenges: Colours, counting, face parts & winter clothes, TPR Freeze Dance movement break, visual memory ("What’s Missing?"), weather, and blue/yellow colour patterns.
• Printable Colouring Worksheets & Award Certificate: Ready-to-print worksheets plus customizable holiday diplomas.`,
  },
  {
    id: 'kdp-pt',
    label: 'Amazon KDP Brasil / Payhip (Português)',
    title:
      'A Grande Bagunça no Globo de Neve Mágico de Fluff: História Interativa com 6 Desafios, Atividades e App de Voz',
    keywords:
      'livro infantil natal ano novo 4 8 anos, historia interativa criancas qr code, livro atividades colorir natal infantil, jogos educativos memoria cores criancas, presente educativo infantil natal, aprender ingles espanhol brincando, conto de inverno ilustrado criancas',
    categories:
      'Infantil > Datas Comemorativas > Natal e Ano Novo | Infantil > Atividades, Jogos e Aprendizagem',
    body: `Uma emergência mágica antes da meia-noite! Você consegue ajudar o Fluff a salvar o Ano Novo?

Alguém sacudiu forte demais o Globo de Neve Mágico de Fluff e tudo ficou de cabeça para baixo: a árvore de Natal ficou rosa cheia de bananas, a casinha está flutuando invertida, os pinguins acham que estão na praia e as luzinhas quebraram!

• 6 desafios ilustrados passo a passo: Cores, números, memória visual, padrões lógicos e pausas ativas para brincar em família.
• Jogo Web Interativo com Voz incluído (via QR Code no interior): Acesso direto em Português do Brasil, sem cadastro nem assinaturas, para 1 a 4 crianças.
• Páginas para colorir, glossário ilustrado trilíngue (PT/EN/ES) e Diploma Oficial de Ajudante Mágico!`,
  },
] as const;

export const CreatorKitHub: React.FC<{ onBackToGame: () => void }> = ({ onBackToGame }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [zipProgress, setZipProgress] = useState<MasterZipProgress | null>(null);
  const [zipDoneCount, setZipDoneCount] = useState<number | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);

  const handleDownloadMasterZip = async () => {
    if (zipProgress) return;
    setZipError(null);
    setZipDoneCount(null);
    try {
      const count = await downloadMasterKitZip((p) => setZipProgress(p));
      setZipDoneCount(count);
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'Error al armar el ZIP completo.');
    } finally {
      setZipProgress(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  return (
    <div
      data-testid="creator-kit-hub"
      className="min-h-screen w-full bg-slate-950 text-slate-100 px-4 py-8 sm:px-8"
    >
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-400/30 rounded-full px-3 py-1 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Centro Privado de Publicación · Amazon KDP · Payhip · Estante · TpT
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Kit Comercial Completo — Fluff’s Magic Snow Globe
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Todos tus libros PDF con sangrado KDP, ZIPs listos para tiendas, arte 300 DPI, códigos QR PNG y textos de venta.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToGame}
            className="inline-flex items-center gap-2 self-start sm:self-center px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-bold text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al juego
          </button>
        </header>

        {/* Master 1-Click All-in-One ZIP Banner */}
        <section className="rounded-3xl bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-sky-500/20 border-2 border-amber-400/50 p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-xl shadow-amber-950/30">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
              <FileArchive className="w-3.5 h-3.5" />
              Recomendado · 1 Solo Clic · 44 Archivos Organizados
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Descargar TODO el Kit Completo en 1 Solo ZIP
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
              Carpetas listas por plataforma: <strong>01 Amazon KDP</strong> (3 libros + 3 portadas tapa blanda + 3 Kindle JPG + keywords), <strong>02 Payhip &amp; Estante</strong>, <strong>03 Teachers Pay Teachers</strong>, <strong>04 Ilustraciones 300 DPI + 5 QRs</strong> y <strong>05 Manuales + Promoción (Reels, TikTok, WhatsApp, Pinterest)</strong>.
            </p>
            {zipProgress && (
              <div className="pt-1 space-y-1">
                <div className="text-xs font-bold text-amber-200">
                  Paso {zipProgress.step}/{zipProgress.total}: {zipProgress.label}
                </div>
                <div className="w-full max-w-md h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${Math.round((zipProgress.step / zipProgress.total) * 100)}%` }}
                  />
                </div>
              </div>
            )}
            {zipDoneCount !== null && !zipProgress && (
              <div className="text-xs font-bold text-emerald-300 pt-1">
                ¡Listo! Se descargó Fluff_Master_Kit_Completo_2026.zip con {zipDoneCount} archivos organizados.
              </div>
            )}
            {zipError && (
              <div className="text-xs font-bold text-rose-300 pt-1">
                {zipError}
              </div>
            )}
          </div>
          <div className="shrink-0 flex flex-col gap-2">
            <button
              type="button"
              data-testid="download-master-zip-btn"
              disabled={Boolean(zipProgress)}
              onClick={handleDownloadMasterZip}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-70 text-slate-950 font-black text-sm sm:text-base shadow-lg transition cursor-pointer"
            >
              {zipProgress ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
              <span>
                {zipProgress
                  ? `Empaquetando (${zipProgress.step}/${zipProgress.total})...`
                  : 'Descargar ZIP Maestro (Todo)'}
              </span>
            </button>
            <a
              href="/kits/Manuales_y_Promocion_Fluff_2026.zip"
              download="Manuales_y_Promocion_Fluff_2026.zip"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-amber-200 font-bold text-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              Solo Manuales y Promoción (ZIP 15 KB)
            </a>
          </div>
        </section>

        {/* Section 1: Amazon KDP 28-page Bleed Books */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-black text-lg">
            <BookOpen className="w-5 h-5" />
            1. Libros Amazon KDP (28 páginas · 8.625 × 8.75 in con sangrado · 3 idiomas)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {KDP_BOOKS.map((item) => (
              <div
                key={item.filename}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-block text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                    {item.badge}
                  </span>
                  <h3 className="text-base font-black text-white mt-2">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.subtitle}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold">{item.sizeLabel}</span>
                  <a
                    href={item.href}
                    download={item.filename}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl bg-slate-900/70 border border-amber-400/25 p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Portadas Tapa Blanda KDP (17.316 × 8.75 in con lomo y zona de código de barras) + Kindle 300 DPI
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {KDP_COVERS.map((item) => (
                <a
                  key={item.filename}
                  href={item.href}
                  download={item.filename}
                  className="rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 p-3 flex flex-col justify-between gap-2 transition"
                >
                  <div>
                    <span className="inline-block text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300">
                      {item.badge}
                    </span>
                    <div className="text-xs font-black text-white mt-1.5 leading-snug">{item.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.subtitle}</div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-300 pt-1">
                    <span>{item.sizeLabel}</span>
                    <Download className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Payhip, Estante.store, TpT & 300 DPI Art Pack */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-emerald-300 font-black text-lg">
            <FileArchive className="w-5 h-5" />
            2. Paquetes Payhip, Estante.store, Teachers Pay Teachers y Arte 300 DPI
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DIGITAL_KITS.map((item) => (
              <div
                key={item.filename}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-block text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
                    {item.badge}
                  </span>
                  <h3 className="text-base font-black text-white mt-2">{item.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.subtitle}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold">{item.sizeLabel}</span>
                  <a
                    href={item.href}
                    download={item.filename}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Individual Estante.store files */}
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-3">
              <Store className="w-4 h-4" />
              Archivos individuales para arrastrar juntos en Estante.store (sin ZIP previo)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ESTANTE_INDIVIDUAL.map((f) => (
                <a
                  key={f.filename}
                  href={f.href}
                  download={f.filename}
                  className="rounded-xl bg-slate-950/80 hover:bg-slate-800 border border-slate-800 p-3 flex flex-col justify-between gap-2 transition"
                >
                  <div>
                    <div className="text-xs font-black text-white truncate">{f.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{f.subtitle}</div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
                    <span>{f.sizeLabel}</span>
                    <Download className="w-3.5 h-3.5" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: 5 Transparent High-Res QR PNGs */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sky-300 font-black text-lg">
            <QrCode className="w-5 h-5" />
            3. Códigos QR PNG de Alta Resolución (1200×1200 px, fondo transparente)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {QR_ITEMS.map((qr) => (
              <div
                key={qr.file}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex flex-col items-center text-center gap-2.5"
              >
                <div className="w-28 h-28 rounded-xl bg-white p-2">
                  <img src={qr.img} alt={qr.label} className="w-full h-full object-contain" />
                </div>
                <div className="text-xs font-black text-white leading-tight">{qr.label}</div>
                <div className="flex items-center gap-1.5 w-full">
                  <a
                    href={qr.img}
                    download={qr.file}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11px] font-black"
                  >
                    <Download className="w-3 h-3" />
                    PNG
                  </a>
                  <a
                    href={qr.url}
                    target="_blank"
                    rel="noreferrer"
                    title="Probar enlace"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Ready-to-Paste Store Copy, 7 KDP Keywords & Categories */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-rose-300 font-black text-lg">
            <GraduationCap className="w-5 h-5" />
            4. Textos de Venta, 7 Palabras Clave y Categorías (Copiar en 1 clic)
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {COPY_BLOCKS.map((block) => (
              <div
                key={block.id}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-rose-300">
                    {block.label}
                  </div>
                  <div className="text-xs font-bold text-white bg-slate-950 rounded-xl p-2.5 border border-slate-800">
                    {block.title}
                  </div>
                  <div className="text-[11px] text-slate-300 whitespace-pre-line max-h-40 overflow-y-auto bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/70">
                    {block.body}
                  </div>
                  <div className="text-[11px] text-amber-200/90 bg-amber-500/10 rounded-xl p-2 border border-amber-500/20">
                    <strong>7 Keywords KDP:</strong> {block.keywords}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    <strong className="text-slate-300">Categorías:</strong> {block.categories}
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleCopy(`${block.id}-desc`, `${block.title}\n\n${block.body}`)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs cursor-pointer"
                  >
                    {copiedId === `${block.id}-desc` ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar descripción
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(`${block.id}-kw`, block.keywords)}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-black text-xs cursor-pointer"
                  >
                    {copiedId === `${block.id}-kw` ? '¡OK!' : 'Keywords'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="text-center text-xs text-slate-500 pb-4 flex items-center justify-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5" />
          Acceso privado del creador (?creator=kit) · No aparece para compradores ni alumnos.
        </footer>
      </div>
    </div>
  );
};
