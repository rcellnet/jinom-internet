/**
 * JINOM INTERNET — Apps Script backend
 * Database: spreadsheet JINOM khusus.
 * Jalankan setupJINOM() satu kali sebelum deploy.
 */
const DB_ID = '12N_AOms0_FcwnZuG-qZFeB8YxyDyH-Ytx8mgqgmPUzk';
const ADMIN_EMAILS = []; // Isi email Google admin, contoh: ['admin@email.com']
const TZ = 'Asia/Jakarta';

const DB = {
  PELANGGAN: ['customer_id','tanggal_daftar','nama_lengkap','no_hp','email','alamat','koordinat','paket_id','status_pelanggan','catatan'],
  PAKET: ['paket_id','nama_paket','kecepatan_mbps','harga_bulanan','biaya_instalasi','deskripsi','status_aktif'],
  PEMBAYARAN: ['payment_id','customer_id','periode','tanggal_tagihan','jatuh_tempo','tanggal_bayar','jumlah','metode','status_pembayaran','referensi'],
  AREA_COVERAGE: ['coverage_id','nama_area','alamat_cakupan','latitude','longitude','status_tersedia','catatan'],
  TIKET: ['ticket_id','customer_id','tanggal_buat','kategori','judul','deskripsi','prioritas','status_tiket','tanggal_selesai','petugas'],
  PENGATURAN: ['key','value','keterangan'],
  ADMIN_LOG: ['log_id','waktu','admin','aksi','detail']
};

function doGet(e) {
  const page = (e && e.parameter && e.parameter.page) || 'home';
  const file = page === 'admin' ? 'Admin' : page === 'account' ? 'Account' : 'Index';
  return HtmlService.createTemplateFromFile(file).evaluate()
    .setTitle('JINOM INTERNET')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function include(file) { return HtmlService.createHtmlOutputFromFile(file).getContent(); }

function setupJINOM() {
  const ss = SpreadsheetApp.openById(DB_ID);
  const report = [];
  Object.keys(DB).forEach(name => {
    const sh = ss.getSheetByName(name);
    if (!sh) throw new Error('Tab "' + name + '" belum ada. Jalankan setupDatabaseJINOM() pada spreadsheet terlebih dahulu.');
    const expected = DB[name];
    const current = sh.getRange(1,1,1,expected.length).getDisplayValues()[0];
    if (current.every(v => !v)) {
      sh.getRange(1,1,1,expected.length).setValues([expected]);
      sh.setFrozenRows(1);
      sh.getRange(1,1,1,expected.length).setFontWeight('bold').setBackground('#123B64').setFontColor('#FFFFFF');
      sh.autoResizeColumns(1, expected.length);
      report.push(name + ': header dibuat');
    } else if (expected.some((h,i) => current[i] !== h)) {
      throw new Error('Header tab "' + name + '" tidak sesuai. Tidak ada data yang diubah.');
    } else {
      sh.setFrozenRows(1);
      report.push(name + ': siap');
    }
  });
  return {ok:true, spreadsheetUrl:ss.getUrl(), report:report};
}
function ss_(){ return SpreadsheetApp.openById(DB_ID); }
function sh_(name){ const s=ss_().getSheetByName(name); if(!s) throw new Error('Tab database tidak ditemukan: '+name); return s; }
function all_(name) {
  const vals=sh_(name).getDataRange().getValues();
  if(vals.length<2) return [];
  const headers=vals[0];
  return vals.slice(1).filter(r=>r.some(v=>v!=='' && v!==null)).map(r=>{
    const o={}; headers.forEach((h,i)=>o[h]=r[i] instanceof Date ? Utilities.formatDate(r[i],TZ,"yyyy-MM-dd'T'HH:mm:ss") : r[i]); return o;
  });
}
function append_(name,obj) {
  const headers=DB[name]; const row=headers.map(h=>obj[h]===undefined?'':obj[h]);
  sh_(name).appendRow(row); return obj;
}
function patch_(name,key,id,changes) {
  const s=sh_(name), values=s.getDataRange().getValues(), headers=values[0], k=headers.indexOf(key);
  if(k<0) throw new Error('Kolom '+key+' tidak ditemukan.');
  for(let r=1;r<values.length;r++) if(String(values[r][k])===String(id)) {
    Object.keys(changes).forEach(field=>{const c=headers.indexOf(field); if(c>=0)s.getRange(r+1,c+1).setValue(changes[field]);});
    return true;
  }
  return false;
}
function id_(prefix){return prefix+'-'+Utilities.getUuid().slice(0,8).toUpperCase();}
function now_(){return Utilities.formatDate(new Date(),TZ,"yyyy-MM-dd'T'HH:mm:ss");}
function log_(actor,action,detail){try{append_('ADMIN_LOG',{log_id:id_('LOG'),waktu:now_(),admin:actor||'publik',aksi:action,detail:detail});}catch(e){}}

function publicData() {
  const packages=all_('PAKET').filter(p=>String(p.status_aktif).toLowerCase()!=='false' && String(p.status_aktif).toLowerCase()!=='nonaktif').map(p=>({
    id:p.paket_id, name:p.nama_paket, speed:p.kecepatan_mbps, price:p.harga_bulanan,
    description:p.deskripsi, active:true
  }));
  const settings=Object.fromEntries(all_('PENGATURAN').map(x=>[x.key,x.value]));
  const areas=all_('AREA_COVERAGE').filter(a=>String(a.status_tersedia).toLowerCase()==='tersedia').map(a=>({
    village:a.nama_area, district:a.alamat_cakupan, status:'Aktif'
  }));
  return {brand:settings.brand||'JINOM INTERNET',packages:packages,areas:areas,settings:settings};
}
function registerCustomer(data) {
  data=data||{};
  ['name','phone','address','packageId'].forEach(k=>{if(!String(data[k]||'').trim())throw new Error('Mohon lengkapi '+k+'.');});
  const pkg=all_('PAKET').find(p=>String(p.paket_id)===String(data.packageId) && String(p.status_aktif).toLowerCase()!=='false' && String(p.status_aktif).toLowerCase()!=='nonaktif');
  if(!pkg) throw new Error('Paket tidak ditemukan atau tidak aktif.');
  const id=id_('JNM');
  append_('PELANGGAN',{
    customer_id:id,tanggal_daftar:now_(),nama_lengkap:String(data.name).trim(),no_hp:String(data.phone).trim(),
    email:String(data.email||'').trim(),alamat:String(data.address).trim(),koordinat:'',
    paket_id:data.packageId,status_pelanggan:'Baru',catatan:String(data.notes||'')
  });
  log_('publik','pendaftaran',id);
  return {ok:true,id:id,message:'Pendaftaran diterima. Admin akan menghubungi Anda.'};
}
function createTicket(data) {
  data=data||{};
  ['customerName','phone','message'].forEach(k=>{if(!String(data[k]||'').trim())throw new Error('Mohon lengkapi '+k+'.');});
  const id=id_('TKT');
  append_('TIKET',{ticket_id:id,customer_id:'',tanggal_buat:now_(),kategori:data.category||'Lainnya',
    judul:'Laporan dari '+data.customerName,deskripsi:String(data.message),prioritas:'Normal',
    status_tiket:'Baru',tanggal_selesai:'',petugas:''});
  log_('publik','tiket',id);
  return {ok:true,id:id};
}
function submitPayment(data) {
  data=data||{};
  if(!data.customerName || !data.amount) throw new Error('Nama pelanggan dan nominal wajib diisi.');
  const id=id_('PAY');
  append_('PEMBAYARAN',{payment_id:id,customer_id:data.customerId||'',periode:data.period||'',
    tanggal_tagihan:'',jatuh_tempo:'',tanggal_bayar:'',jumlah:Number(data.amount),
    metode:data.method||'Transfer',status_pembayaran:'Menunggu Verifikasi',referensi:data.proofUrl||''});
  log_('publik','pembayaran',id);
  return {ok:true,id:id};
}
function checkCoverage(query) {
  const q=String(query||'').toLowerCase().trim();
  if(!q)return {found:false,message:'Masukkan nama area atau alamat.'};
  const matches=all_('AREA_COVERAGE').filter(a=>
    (String(a.nama_area)+' '+String(a.alamat_cakupan)).toLowerCase().includes(q) &&
    String(a.status_tersedia).toLowerCase()==='tersedia'
  ).map(a=>({village:a.nama_area,district:a.alamat_cakupan}));
  return matches.length?{found:true,areas:matches}:{found:false,message:'Area belum tercantum. Hubungi admin untuk pengecekan jaringan.'};
}
function isAdmin_(){
  const email=Session.getActiveUser().getEmail();
  return !!email && ADMIN_EMAILS.map(x=>x.toLowerCase()).includes(email.toLowerCase());
}
function adminData(){
  if(!isAdmin_())throw new Error('Akses admin ditolak. Isi ADMIN_EMAILS di Code.gs dan pastikan deployment mengizinkan identifikasi akun admin.');
  const customers=all_('PELANGGAN').map(x=>({id:x.customer_id,name:x.nama_lengkap,phone:x.no_hp,email:x.email,address:x.alamat,packageId:x.paket_id,status:x.status_pelanggan,createdAt:x.tanggal_daftar}));
  const payments=all_('PEMBAYARAN').map(x=>({id:x.payment_id,customerId:x.customer_id,customerName:x.customer_id,period:x.periode,amount:x.jumlah,method:x.metode,status:x.status_pembayaran,paidAt:x.tanggal_bayar,createdAt:x.tanggal_tagihan}));
  const tickets=all_('TIKET').map(x=>({id:x.ticket_id,customerName:x.customer_id,phone:'',category:x.kategori,message:x.deskripsi,status:x.status_tiket,adminNote:'',createdAt:x.tanggal_buat,updatedAt:x.tanggal_selesai}));
  const packages=all_('PAKET').map(x=>({id:x.paket_id,name:x.nama_paket,speed:x.kecepatan_mbps,price:x.harga_bulanan,description:x.deskripsi,active:x.status_aktif}));
  return {registrations:customers,customers:customers,payments:payments,tickets:tickets,packages:packages,areas:all_('AREA_COVERAGE'),activity:all_('ADMIN_LOG').slice(-50).reverse()};
}
function adminUpdate(type,id,status,note){
  if(!isAdmin_())throw new Error('Akses admin ditolak.');
  const map={registration:['PELANGGAN','customer_id','status_pelanggan'],payment:['PEMBAYARAN','payment_id','status_pembayaran'],ticket:['TIKET','ticket_id','status_tiket']};
  const m=map[type]; if(!m)throw new Error('Jenis data tidak valid.');
  const ok=patch_(m[0],m[1],id,{[m[2]]:status});
  if(ok)log_(Session.getActiveUser().getEmail(),'ubah_status_'+type,id+' => '+status);
  return {ok:ok};
}
function adminSavePackage(p){
  if(!isAdmin_())throw new Error('Akses admin ditolak.');
  const exists=all_('PAKET').some(x=>String(x.paket_id)===String(p.id));
  const obj={nama_paket:p.name,kecepatan_mbps:Number(p.speed),harga_bulanan:Number(p.price),deskripsi:p.description,status_aktif:p.active===false?'Nonaktif':'Aktif'};
  if(exists)patch_('PAKET','paket_id',p.id,obj);
  else append_('PAKET',{paket_id:id_('PKT'),...obj,biaya_instalasi:0});
  return {ok:true};
}
