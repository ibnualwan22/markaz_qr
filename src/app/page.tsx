'use client';

import { useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { Download, Link, User, Loader2, ImagePlus, X } from 'lucide-react';

const MAX_LOGO_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const LOGO_MIME_TYPES = ['image/png', 'image/jpeg'];

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', url: '' });
  const [result, setResult] = useState<{ shortUrl: string; slug: string } | null>(null);

  // State untuk custom ukuran
  const [qrSize, setQrSize] = useState(256); // Ukuran QR (px)
  const [logoPercentage, setLogoPercentage] = useState(25); // Ukuran Logo (%)

  // State untuk logo: toggle, sumber logo, dan logo upload sendiri
  const [includeLogo, setIncludeLogo] = useState(true); // Sertakan logo di tengah QR atau tidak
  const [logoSource, setLogoSource] = useState<'markaz' | 'custom'>('markaz');
  const [customLogo, setCustomLogo] = useState<string | null>(null); // Data URL logo upload (hanya di sesi ini)
  const [customLogoName, setCustomLogoName] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  const qrRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: formData.name,
          originalUrl: formData.url
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
      } else {
        alert('Gagal: ' + data.error);
      }
    } catch (err) {
      alert('Terjadi kesalahan sistem');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setLogoError(null);
    if (!file) return;
    if (!LOGO_MIME_TYPES.includes(file.type)) {
      setLogoError('Format file harus PNG atau JPG.');
      return;
    }
    if (file.size > MAX_LOGO_FILE_SIZE) {
      setLogoError('Ukuran file maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCustomLogo(reader.result as string);
      setCustomLogoName(file.name);
      setLogoSource('custom');
      setIncludeLogo(true);
    };
    reader.onerror = () => setLogoError('Gagal membaca file. Coba lagi.');
    reader.readAsDataURL(file);
  };

  const removeCustomLogo = () => {
    setCustomLogo(null);
    setCustomLogoName(null);
    setLogoSource('markaz');
  };

  const downloadImage = (format: 'png' | 'pdf') => {
    if (!qrRef.current || !result) return;

    try {
      const canvas = qrRef.current.querySelector('canvas');
      if (!canvas) return;
      // Ambil langsung dari canvas agar hasil unduhan tetap beresolusi penuh
      // (qrSize), walau tampilannya mengecil mengikuti lebar layar HP.
      const dataUrl = canvas.toDataURL('image/png');
      const fileName = `QR_${formData.name.replace(/\s+/g, '_')}`;

      if (format === 'png') {
        const link = document.createElement('a');
        link.download = `${fileName}.png`;
        link.href = dataUrl;
        link.click();
      } else {
        // PDF dengan ukuran pas sesuai QR
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'px',
          format: [qrSize, qrSize]
        });

        pdf.addImage(dataUrl, 'PNG', 0, 0, qrSize, qrSize);
        pdf.save(`${fileName}.pdf`);
      }
    } catch (err) {
      console.error('Gagal download', err);
      alert('Gagal mengunduh. Coba lagi.');
    }
  };

  // Menghitung ukuran pixel logo berdasarkan persentase
  const logoPixelSize = qrSize * (logoPercentage / 100);
  // Logo yang dipakai: logo upload bila dipilih dan sudah ada, kalau tidak logo Markaz
  const logoSrc = logoSource === 'custom' && customLogo ? customLogo : '/logo-markaz.png';

  return (
    <main className="min-h-screen bg-gray-50 py-6 sm:py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-6 sm:mb-8">
          Markaz QR Generator
        </h1>

        <div className="grid md:grid-cols-2 gap-6 md:gap-8">
          {/* KOLOM KIRI: FORM INPUT */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-fit">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">Input Data</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Nama File</label>
                <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-gray-500" />
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ahmad Fulan"
                    className="w-full pl-10 pr-4 py-2 border rounded-lg
                              text-gray-900 placeholder-gray-400
                              focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <p className="text-[10px] text-gray-400 mt-1">
                            Cukup tulis angka saja, Tulisan "QR" sudah otomatis terisi oleh sistem.
                        </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Link Google Drive</label>
                <div className="relative">
                  <Link className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <input
  type="url"
  required
  placeholder="https://drive.google.com/..."
  className="w-full pl-10 pr-4 py-2 border rounded-lg
             text-gray-900 placeholder-gray-400
             focus:ring-2 focus:ring-blue-500 focus:outline-none"
  value={formData.url}
  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
/>

                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition-colors flex justify-center items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Generate QR Code'}
              </button>
            </form>
          </div>

          {/* KOLOM KANAN: HASIL QR */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center min-h-[280px] sm:min-h-[400px]">
            {!result ? (
              <p className="text-gray-400 text-center">
                Isi form di samping untuk membuat QR Code.
              </p>
            ) : (
              <div className="w-full flex flex-col items-center animate-fade-in">

                {/* SETTING SLIDERS */}
                <div className="w-full space-y-4 mb-6 bg-gray-50 p-4 rounded-lg">
                    {/* Slider Ukuran QR */}
                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-xs text-gray-600 font-medium">Resolusi QR</label>
                            <span className="text-xs text-blue-600 font-bold">{qrSize}px</span>
                        </div>
                        <input
                            type="range"
                            min="150"
                            max="500"
                            value={qrSize}
                            onChange={(e) => setQrSize(Number(e.target.value))}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    {/* Toggle sertakan logo */}
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={includeLogo}
                            onChange={(e) => setIncludeLogo(e.target.checked)}
                            className="w-4 h-4 accent-blue-600"
                        />
                        <span className="text-xs text-gray-600 font-medium">Sertakan logo di tengah QR</span>
                    </label>

                    {includeLogo && (
                      <>
                        {/* Pilihan sumber logo */}
                        <div className="space-y-2">
                            <p className="text-xs text-gray-600 font-medium">Logo yang dipakai</p>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="logo-source"
                                    checked={logoSource === 'markaz'}
                                    onChange={() => setLogoSource('markaz')}
                                    className="w-4 h-4 accent-blue-600"
                                />
                                <span className="text-xs text-gray-600">Logo Markaz (default)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    name="logo-source"
                                    checked={logoSource === 'custom'}
                                    onChange={() => setLogoSource('custom')}
                                    className="w-4 h-4 accent-blue-600"
                                />
                                <span className="text-xs text-gray-600">Upload logo sendiri</span>
                            </label>

                            {logoSource === 'custom' && (
                              <div className="pt-1">
                                <input
                                  ref={fileInputRef}
                                  type="file"
                                  accept="image/png,image/jpeg"
                                  className="hidden"
                                  onChange={handleLogoUpload}
                                />
                                {customLogo ? (
                                  <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-2">
                                    <img src={customLogo} alt="Logo sendiri" className="w-12 h-12 object-contain rounded bg-white border border-gray-100 shrink-0" />
                                    <span className="flex-1 min-w-0 text-xs text-gray-600 truncate">{customLogoName}</span>
                                    <button
                                      type="button"
                                      onClick={() => fileInputRef.current?.click()}
                                      className="text-xs text-blue-600 font-medium hover:underline shrink-0"
                                    >
                                      Ganti
                                    </button>
                                    <button
                                      type="button"
                                      onClick={removeCustomLogo}
                                      className="text-gray-400 hover:text-red-500 transition-colors shrink-0"
                                      title="Hapus logo, kembali ke logo Markaz"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full border border-dashed border-gray-300 hover:bg-white text-gray-600 text-xs py-2 rounded-lg flex justify-center items-center gap-2 transition-colors"
                                  >
                                    <ImagePlus className="w-4 h-4" /> Pilih gambar (PNG/JPG, maks 2 MB)
                                  </button>
                                )}
                                <p className="text-[10px] text-gray-400 mt-1">
                                  Disarankan gambar persegi dan latar transparan. Logo hanya dipakai di sesi ini, tidak dikirim ke server.
                                </p>
                                {logoError && (
                                  <p className="text-[11px] text-red-500 mt-1">{logoError}</p>
                                )}
                              </div>
                            )}
                        </div>

                        {/* Slider Ukuran Logo */}
                        <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-xs text-gray-600 font-medium">Ukuran Logo</label>
                                <span className="text-xs text-blue-600 font-bold">{logoPercentage}%</span>
                            </div>
                            <input
                                type="range"
                                min="10"
                                max="40"
                                step="5"
                                value={logoPercentage}
                                onChange={(e) => setLogoPercentage(Number(e.target.value))}
                                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                            />
                            <p className="text-[10px] text-gray-400 mt-1">
                                *Saran: Jangan lebih dari 30% agar mudah discan.
                            </p>
                        </div>
                      </>
                    )}
                </div>

                {/* AREA QR CODE (Rendered) */}
                <div className="w-full flex justify-center">
                  <div ref={qrRef} className="inline-block max-w-full">
                    <QRCodeCanvas
                      value={result.shortUrl}
                      size={qrSize}
                      level={"H"} // High Error Correction (Wajib untuk logo besar)
                      className="max-w-full h-auto"
                      imageSettings={
                        includeLogo
                          ? {
                              src: logoSrc,
                              x: undefined,
                              y: undefined,
                              height: logoPixelSize,
                              width: logoPixelSize,
                              excavate: true,
                            }
                          : undefined
                      }
                    />
                  </div>
                </div>

                {/* TOMBOL DOWNLOAD */}
                <div className="flex gap-3 mt-6 w-full">
                  <button
                    onClick={() => downloadImage('png')}
                    className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 py-2 rounded-lg flex justify-center items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" /> PNG
                  </button>
                  <button
                    onClick={() => downloadImage('pdf')}
                    className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 py-2 rounded-lg flex justify-center items-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" /> PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
