'use strict';
class UserError extends Error { constructor(code, message) { super(message); this.name='UserError'; this.code=code; } }
function cancelled() { return new UserError('CANCELLED','Dibatalkan. Caption belum dibuat.'); }
function checkCancel(signal) { if(signal && signal.aborted) throw cancelled(); }
function retryDelay(value, now) {
  if (!value) return null;
  const seconds=Number(value);
  if(Number.isFinite(seconds) && seconds>=0) return Math.ceil(seconds);
  const date=Date.parse(value); return Number.isFinite(date)?Math.max(0,Math.ceil((date-(now || Date.now()))/1000)):null;
}
function httpError(status, headers, body) {
  if(status===401 || status===403) return new UserError('AUTH','API key salah, dicabut, atau tidak memiliki izin. Periksa key dan akses model di dashboard provider.');
  if(status===429) {
    const secs=retryDelay(headers['retry-after']);
    return new UserError('RATE_LIMIT','Rate limit tercapai. Coba lagi setelah '+(secs===null?'batas akun pulih; waktu tunggu tidak diberikan provider.':secs+' detik.'));
  }
  if(status===413) return new UserError('TOO_LARGE','File audio terlalu besar untuk provider. Kurangi rentang dan coba lagi.');
  if(status===408 || status===504) return new UserError('TIMEOUT','Provider timeout. Periksa koneksi lalu coba rentang lebih pendek.');
  if(status===400 && /language/i.test(String(body))) return new UserError('LANGUAGE','Bahasa tidak didukung provider. Coba Auto Detect.');
  if(status===400 || status===422) return new UserError('REQUEST','Provider menolak audio atau parameter transkripsi. Coba preset WAV PCM dan periksa model.');
  if(status>=500) return new UserError('PROVIDER','Provider sedang bermasalah (HTTP '+status+'). Coba lagi nanti.');
  return new UserError('HTTP','Request ditolak provider (HTTP '+status+'). Periksa akses akun.');
}
function safeMessage(error) {
  if(error instanceof UserError) return error.message;
  const c=error && error.code;
  if(['ENOTFOUND','EAI_AGAIN','ECONNRESET','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','EPIPE'].includes(c)) return 'Koneksi internet terputus atau provider tidak bisa dijangkau. Periksa koneksi/VPN/firewall.';
  if(c==='ENOSPC') return 'Ruang disk tidak cukup untuk audio sementara.';
  if(c==='EACCES' || c==='EPERM') return 'Tidak dapat menulis/menghapus file lokal. Periksa izin folder dan antivirus.';
  if(c==='ENOENT') return 'File yang diperlukan tidak ditemukan. Periksa media, preset WAV, dan instalasi plugin.';
  // Never echo arbitrary provider/system error text: it may contain a secret or request data.
  return 'Operasi gagal. Periksa media/preset WAV dan coba lagi. Jika berulang, catat tahap terakhir serta kode '+(String(c || 'INTERNAL').replace(/[^A-Z0-9_]/g,'').slice(0,40)||'INTERNAL')+'.';
}
module.exports={UserError,cancelled,checkCancel,httpError,retryDelay,safeMessage};
