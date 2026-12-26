import { useState } from 'react';
import { Check, Download, Image as ImageIcon, Loader2 } from 'lucide-react';

interface LogoOption {
  id: string;
  fileSlug: string;
  number: string;
  title: string;
  meta: string;
  description: string;
  src: string;
  bgClass: string;
  /** Fraction trimmed equally from each edge when rendering/exporting (to strip outer frame if present). */
  cropFraction: number;
  exportBg: string;
}

const LOGO_OPTIONS: LogoOption[] = [
  {
    id: 'beaker-drop',
    fileSlug: 'rintik-lab-opsi-1-tabung',
    number: '01',
    title: 'Tabung & Rintik',
    meta: 'Latar putih · Biru langit & emas',
    description:
      'Tabung laboratorium sederhana dengan tetesan air di atasnya dan percik emas di dalam—tegas menggambarkan konsep "Rintik Lab".',
    src: '/src/assets/images/rintik_lab_logo_beaker_1798201152784.jpg',
    bgClass: 'bg-white',
    cropFraction: 0,
    exportBg: '#FFFFFF',
  },
  {
    id: 'droplet-book',
    fileSlug: 'rintik-lab-opsi-2-buku',
    number: '02',
    title: 'Rintik Buku & Daun',
    meta: 'Latar putih · Biru, hijau & emas',
    description:
      'Tetesan air berisi buku terbuka dan aksen daun hijau—hangat dan ramah anak untuk tema Matematika, Membaca, serta Iqro.',
    src: '/src/assets/images/rintik_lab_logo_droplet_1798201152937.jpg',
    bgClass: 'bg-white',
    cropFraction: 0.145,
    exportBg: '#FFFFFF',
  },
  {
    id: 'orbit-drop',
    fileSlug: 'rintik-lab-opsi-3-orbit',
    number: '03',
    title: 'Rintik Orbit Biru',
    meta: 'Latar biru penuh · Putih & emas',
    description:
      'Ikon penuh warna biru laut dengan tetesan putih berorbit dan titik emas—paling menonjol di layar utama HP Android maupun iPhone.',
    src: '/src/assets/images/rintik_lab_logo_monogram_1798201153911.jpg',
    bgClass: 'bg-[#0284C7]',
    cropFraction: 0,
    exportBg: '#0284C7',
  },
];

const FAVORITE_KEY = 'rintik_lab_selected_logo_draft';

function renderOptionToPngBlob(option: LogoOption, size = 1024): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas tidak tersedia.'));
        return;
      }

      ctx.fillStyle = option.exportBg;
      ctx.fillRect(0, 0, size, size);

      const insetX = img.naturalWidth * option.cropFraction;
      const insetY = img.naturalHeight * option.cropFraction;
      const srcW = Math.max(1, img.naturalWidth - insetX * 2);
      const srcH = Math.max(1, img.naturalHeight - insetY * 2);

      // Keep crisp edge-to-edge composition for square icons
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, insetX, insetY, srcW, srcH, 0, 0, size, size);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Gagal membuat file PNG.'));
            return;
          }
          resolve(blob);
        },
        'image/png',
        1
      );
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar logo.'));
    img.src = option.src;
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

interface LogoOptionsGalleryProps {
  onNotice?: (type: 'ok' | 'err', text: string) => void;
}

export function LogoOptionsGallery({ onNotice }: LogoOptionsGalleryProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(FAVORITE_KEY);
    } catch {
      return null;
    }
  });

  const handleSelect = (id: string, title: string) => {
    setSelectedId(id);
    try {
      window.localStorage.setItem(FAVORITE_KEY, id);
    } catch {
      // Ignore storage quota errors
    }
    onNotice?.('ok', `Opsi favorit ditandai: ${title}.`);
  };

  const handleDownloadOne = async (option: LogoOption, size = 1024) => {
    setDownloadingId(`${option.id}-${size}`);
    try {
      const blob = await renderOptionToPngBlob(option, size);
      triggerDownload(blob, `${option.fileSlug}-${size}px.png`);
      onNotice?.('ok', `Berhasil mengunduh ${option.title} (${size}×${size} PNG).`);
    } catch {
      onNotice?.('err', `Gagal mengunduh ${option.title}.`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    setDownloadingId('all');
    try {
      for (const option of LOGO_OPTIONS) {
        const blob = await renderOptionToPngBlob(option, 1024);
        triggerDownload(blob, `${option.fileSlug}-1024px.png`);
        await new Promise((r) => window.setTimeout(r, 250));
      }
      onNotice?.('ok', 'Ketiga opsi logo Rintik Lab (1024×1024 PNG) berhasil diunduh.');
    } catch {
      onNotice?.('err', 'Gagal mengunduh seluruh opsi logo.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700">
            <ImageIcon className="w-4 h-4" />
            <span>Identitas Visual</span>
          </div>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
            Pilihan Logo Rintik Lab
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Bandingkan tiga opsi ikon di bawah ini (termasuk pratinjau ukuran layar HP), tandai favorit Anda, lalu unduh dalam format PNG jernih 1024×1024 atau 512×512.
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingId !== null}
          onClick={handleDownloadAll}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60"
        >
          {downloadingId === 'all' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          Unduh Semua (3 PNG)
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {LOGO_OPTIONS.map((option) => {
          const isSelected = selectedId === option.id;
          const isBroken = Boolean(brokenIds[option.id]);
          const scaleFactor = option.cropFraction > 0 ? 1 / (1 - option.cropFraction * 2) : 1;

          return (
            <article
              key={option.id}
              className={`rounded-2xl border p-4 flex flex-col gap-4 transition-colors ${
                isSelected ? 'border-sky-500 bg-sky-50/40' : 'border-slate-200 bg-white'
              }`}
            >
              {/* Main Square Preview */}
              <div
                className={`relative aspect-square w-full rounded-xl overflow-hidden border border-slate-200/80 ${option.bgClass}`}
              >
                {!isBroken ? (
                  <img
                    src={option.src}
                    alt={`Logo Rintik Lab opsi ${option.number}: ${option.title}`}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenIds((prev) => ({ ...prev, [option.id]: true }))}
                    className="w-full h-full object-cover select-none"
                    style={
                      scaleFactor > 1
                        ? { transform: `scale(${scaleFactor.toFixed(3)})` }
                        : undefined
                    }
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500 p-4 text-center">
                    <ImageIcon className="w-8 h-8" />
                    <span className="text-xs font-semibold">{option.title}</span>
                  </div>
                )}
              </div>

              {/* Phone Home Screen & Small Icon Preview Row */}
              <div className="flex items-center justify-between gap-3 py-2 border-y border-slate-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-[11px] overflow-hidden border border-slate-200 shrink-0 shadow-xs ${option.bgClass}`}
                  >
                    {!isBroken && (
                      <img
                        src={option.src}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        style={
                          scaleFactor > 1
                            ? { transform: `scale(${scaleFactor.toFixed(3)})` }
                            : undefined
                        }
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 truncate">Rintik Lab</div>
                    <div className="text-[11px] text-slate-500">Pratinjau ikon HP</div>
                  </div>
                </div>

                <div
                  className={`w-7 h-7 rounded-md overflow-hidden border border-slate-200 shrink-0 ${option.bgClass}`}
                  title="Pratinjau favicon 28px"
                >
                  {!isBroken && (
                    <img
                      src={option.src}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      style={
                        scaleFactor > 1
                          ? { transform: `scale(${scaleFactor.toFixed(3)})` }
                          : undefined
                      }
                    />
                  )}
                </div>
              </div>

              {/* Editorial Title & Description */}
              <div className="space-y-1.5 flex-1">
                <p className="text-xs text-slate-500">
                  Opsi {option.number} <span aria-hidden="true">·</span> {option.meta}
                </p>
                <h3 className="font-display font-bold text-base text-slate-900">
                  {option.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">{option.description}</p>
              </div>

              {/* Action Controls */}
              <div className="flex flex-col gap-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={downloadingId !== null || isBroken}
                    onClick={() => handleDownloadOne(option, 1024)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {downloadingId === `${option.id}-1024` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    PNG 1024px
                  </button>
                  <button
                    type="button"
                    disabled={downloadingId !== null || isBroken}
                    onClick={() => handleDownloadOne(option, 512)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {downloadingId === `${option.id}-512` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    PNG 512px
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelect(option.id, option.title)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                  {isSelected ? 'Ditandai Favorit' : 'Tandai Favorit'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
