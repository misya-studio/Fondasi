import { ShieldCheck, X } from 'lucide-react';

interface LegalModalProps {
  mode: 'privacy' | 'terms';
  onClose: () => void;
}

export function LegalModal({ mode, onClose }: LegalModalProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden animate-pop-in">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0" />
            <h2 className="font-display font-bold text-lg text-slate-900 truncate">
              {isPrivacy ? 'Kebijakan Privasi' : 'Syarat & Ketentuan'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-600 leading-relaxed">
          {isPrivacy ? (
            <>
              <p>
                <strong>Rintik Lab</strong> menghormati privasi orang tua dan anak. Aplikasi ini hanya mengumpulkan data seminimal mungkin agar progres belajar dapat tersimpan aman dan status langganan dapat dikelola.
              </p>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900">1. Data yang Kami Simpan</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Nama tampilan dan alamat email akun orang tua (melalui Google Sign-In atau pendaftaran email).</li>
                  <li>Progres belajar anak (XP, bintang, pelajaran selesai, huruf dikuasai) agar dapat dilanjutkan di perangkat lain.</li>
                  <li>Penanda perangkat aktif (nama browser/OS singkat, maksimal 4 perangkat per akun) untuk mencegah penyalahgunaan akun.</li>
                </ul>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900">2. Penggunaan &amp; Keamanan Data</h3>
                <p>
                  Data Anda tidak pernah dijual atau dibagikan kepada pihak ketiga untuk iklan. Akses data dilindungi aturan keamanan database sehingga hanya pemilik akun dan admin resmi yang dapat membaca informasi akun Anda.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900">3. Menghapus Data</h3>
                <p>
                  Anda dapat mengeluarkan perangkat kapan saja dari menu Akun, atau menghubungi admin aplikasi untuk meminta penghapusan akun beserta seluruh progres yang tersimpan.
                </p>
              </div>
            </>
          ) : (
            <>
              <p>
                Dengan masuk dan menggunakan <strong>Rintik Lab</strong>, Anda menyetujui ketentuan penggunaan berikut demi kenyamanan bersama.
              </p>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900">1. Akses Gratis &amp; Akses Penuh</h3>
                <p>
                  Akun gratis dapat mencoba pelajaran awal di Matematika (Unit 1–2 per tingkat), Membaca (Jilid 1), dan Iqro (Iqro 1). Akses Penuh membuka seluruh 348 kartu belajar setelah diaktifkan oleh admin.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900">2. Batas Maksimal 4 Perangkat</h3>
                <p>
                  Satu akun diperuntukkan bagi pemakaian pribadi/keluarga pada maksimal 4 perangkat aktif sekaligus. Dilarang memperjualbelikan atau membagikan email langganan secara massal. Jika ingin berpindah ke perangkat ke-5, cukup keluarkan salah satu perangkat lama melalui menu akun.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900">3. Pembaruan &amp; Penghentian Akses</h3>
                <p>
                  Admin berhak menonaktifkan akses apabila ditemukan penyalahgunaan akun atau masa berlaku langganan telah berakhir.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
