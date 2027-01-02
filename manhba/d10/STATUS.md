# STATUS estateD10 · Milestone D10 Playtest Fixes (MB-D10-01 s/d MB-D10-14)

## 1. Identitas Branch, Git Log & Isolasi Guardrail
- **Folder Kerja Terisolasi**: `/Users/mac/Downloads/ManhBa_TamSinhQuan_Playable/estateD10`
- **Port Dev Terisolasi**: `http://127.0.0.1:51866/` (`launch.py` memvalidasi header `Host == 127.0.0.1:51866`; non-matching `Host` mengembalikan `404`)
- **Branch Git Lokal**: `worker/m1/d10-mia-playtest` (bercabang dari `estateD9` `d099f8f`)
- **Verifikasi SHA-256 `B.glb` (Craft 05)**: `ba4532d46296a5d7756a6f0c37e8ae8b9de9f30969fe819a273f47f26ba775ba` (utuh 100%, tidak berubah)
- **Isolasi Baseline**: `/Users/mac/Downloads/MANH_BA_MAC_01_N7`, `estateD8/` (`51864`), `estateD9/` (`51865`), sisa `19` poin Craft QQ, dan arsip `.zip` tidak disentuh atau bertambah.

### Ringkasan Riwayat Commit (`d099f8f..HEAD`)
1. `ff9f5f0`: `chore: init estateD10 isolated dev port 51866`
2. `1f53116`: `feat(d10-w1): fix D.glb sleeve rig, female hands, folklore models and co trang props` (Gelombang 1: `MB-D10-01`, `MB-D10-08`, `MB-D10-09`)
3. `43b8014`: `feat(d10-w2): fix H05 water, z-fighting, missing NPCs, departure walk, spirit atmosphere and tour` (Gelombang 2: `MB-D10-02`, `MB-D10-04`, `MB-D10-05`, `MB-D10-07`)
4. `d271f83`: `feat(d10-w3): redesign title screen, add wallet HUD, recipe book, task panel, capture hook and fix UI overlaps` (Gelombang 3: `MB-D10-03`, `MB-D10-10`, `MB-D10-13`, `?capture=1` + `window.__step(1/30)` + WebGL `RENDERER`)
5. `54c06af`: `feat(d10-w4): clean BGM audio, cap stay +3d, spiritual recipes, visual deduction and 4-lang co trang rewrite` (Gelombang 4: `MB-D10-06`, `MB-D10-11`, `MB-D10-12`, `MB-D10-14`)
6. `258672b`: `fix(d10-gates): resolve proplaces syntax, A07 envoy, departure walk, cover spoon, corner slabs, decor text, and 4-lang coverage`
7. `200079a`: `test(d10-w5): finalize D10 Gate 2 fixes, verification suite and STATUS.md`
8. `3aa0355`: `fix(d10-audit): resolve REG-01..03 and VIS-01..05 without scope creep` (perbaikan bedah pasca-audit independen: gating `Khách & Việc` saat `lesson < 3` / `!s.assistant`, pemisahan `Tâm thanh` dari balon bicara `#bubble` Mạnh Bà, akses Tur 5 Ruangan Mạnh Bà pada alur `Chơi mới` asli, pencahayaan lembut layar judul, papan 3D bebas terpotong tiang/balok & framing `Người Lái Đò`, ganti kerucut roh sian dengan kabut roh halus, perbaikan material/siluet `Ngưu Đầu` + meja `án gỗ` + topi `Bạch Vô Thường`, fondasi paviliun/pohon `H05`, batu lumut & framing penuh `三生石` `H06`, serta kuali perunggu gelap & cincin tipis `Soi Hồn Quang` `H09`).

---

## 2. Ringkasan Implementasi Gelombang 1-4 (`MB-D10-01` s/d `MB-D10-14`)
- **Gelombang 1 (`MB-D10-01`, `MB-D10-08`, `MB-D10-09`)**:
  - `rig.js`, `figure.js`, `traveller.js`, `expression.js`: drape gravitasi khusus `D.glb` agar lengan baju tidak melar menjadi kerucut hitam saat mengaduk kuali; proporsi tangan wanita dirampingkan (~14-16% lebih ramping) dengan manset kain `cuffSleeve`; ekspresi mata/mulut/alis `D.glb` diaktifkan.
  - `proregalia.js`, `proplaces.js`, `inn.js`, `kitchen.js`, `vessel.js`, `proinnProps.js`: kepala kerbau 3D penuh pada `Ngưu Đầu`; `Bạch Vô Thường` dipisah ke `cast.envoy` (`C.glb`) dengan topi tinggi `"一見發財"`, kipas, tongkat & rantai besi; prasasti berlumut berpendar `Tam Sinh Thạch`, meja & stempel giok `Phán Quan Điện`, guci obat keramik *cổ trang*, kuali perunggu `đỉnh đồng`, serta kuah mistis bercahaya.
- **Gelombang 2 (`MB-D10-02`, `MB-D10-04`, `MB-D10-05`, `MB-D10-07`)**:
  - `proplaces.js`, `proview.js`, `proland.js`: perbaikan elevasi air `H05` (`y = -0.18`), tepian batu bertingkat, dan refleksi `waterSoul` terpotong tepat di permukaan air.
  - `wings.js`, `mists.js`, `scene.js`, `first.js`, `estate.js`, `walk.js`, `souls.js`: kehadiran `ông lão` + thẻ tre di `H02`/`H03`, `người lái đò` di dek haluan perahu `Bến Vong Xuyên`, animasi tamu berjalan keluar melewati pintu ke kabut (tidak lenyap instan atau tenggelam ke lantai), ritual `Hồn Quang` di `H09`, eliminasi z-fighting (`near >= 0.08`, pemisahan Z/Y papan & tepian batu), transisi langkah halus antar area, konektivitas tepian batu/kabut/lentera/antrean arwah samar, panah arah 3D, serta tur 5 ruangan bersama Mạnh Bà sebelum Hari 1.
- **Gelombang 3 (`MB-D10-03`, `MB-D10-10`, `MB-D10-13`, `?capture=1`)**:
  - `wings.js`, `mists.js`, `play.js`, `proplay.js`, `procampaign.js`, `silk.css`, `progame.css`, `proinn.css`: papan 3D `"Bến Vong Xuyên"`, `"TAM SINH QUÁN"`, `"望 鄉 臺"`, dan `"Luân hồi"` bebas dari balok atap; `occupied()` & `placePin()` memarkir pill aksi di luar siluet karakter tengah; zero overlap DOM across `1280x800`, `1440x900`, `390x844`.
  - `day.js`, `tasks.js`, `play.js`, `scene.js`, `dictionary.js`, `khach.js`: HUD permanen `#wallet` (`Tiền âm phủ`, `Công Đức`, `Linh Thạch`), modal `Sổ nấu ăn` yang terhubung ke progres pembukaan area (kompatibel penuh dengan save D8/D9), panel `Khách & Việc`, kompas `#navArrow`, redesign layar judul utama (Mạnh Bà + vạc đồng tanpa menutupi `三生客棧`), penghapusan semua label draft `"Chưa duyệt"`, serta hook `?capture=1` (`window.__step(1/30)`) + log WebGL `RENDERER` anti-SwiftShader.
- **Gelombang 4 (`MB-D10-06`, `MB-D10-11`, `MB-D10-12`, `MB-D10-14`)**:
  - `first.js`, `laws.js`, `files.js`, `souls.js`, `dictionary.js`, `ui.js`, `projourney.js`, `prowords.js`, `proinnWords.js`, `volume1..6.js`: penulisan ulang dialog Vietnam bergaya *cổ trang* (`"Lão thân"`/`"Ta"` - `"Con"`, zero `"nhé"`/`"bạn"`/`"hòng tiếp"`), monolog batin `Tâm thanh`, sinkronisasi penuh 4 bahasa (`vi`, `id`, `en`, `zh-CN`; `468` key di `dictionary.js`), dan konsistensi lore `Câu Hồn Điệp` vs `Sổ Sinh Tử`.
  - `day.js`, `hearth.js`, `roomMeal.js`, `first.js`, `laws.js`, `hearings.js`, `memoirs.js`, `proshift.js`, `proinnSave.js`: ramuan spiritual (`Canh Liên Tâm Vong Xuyên`, `Canh Khương Hồn Huyết`, `Trà Nấm Dạ Quang`, `Canh Thảo Dẫn Mộng`), pengurangan klik memasak (1 putaran dengan kompatibilitas save lama), lukisan gulungan thủy mặc `Hứa Túc` (`scrollArt`), dan mekanik `Phỏng đoán` interaktif.
  - `proaudio.js`, `audio.js`: penghilangan white-noise hiss/ombak LFO (`-69.07 dB` pada pita `1.5-8 kHz`).
  - `property.js`, `decor.js`, `laws.js`: batas perpanjangan inap maksimal `+3` hari (`a.nights <= 4`), tetap kompatibel membaca save lama.

---

## 3. Hasil Verifikasi Nyata di Apple M1 (8 GB RAM)
Seluruh hasil uji dijalankan headless (`headless: true`) oleh `estateD10/tools/d10_verify.cjs` dan diaudit langsung oleh Final Visual Gatekeeper (`Gemini Carbon High`):

| Suite Audit | Status | Hasil Terukur |
|---|---|---|
| `server-check.json` | **PASS** | `http://127.0.0.1:51866/` -> `200`; `Host: evil.local` -> `404`; `B.glb` SHA-256 cocok |
| `unit-checks.json` | **PASS** | Cap inap `+3` hari (`nights=4`, blokir `extend` >= 4), 4-bahasa lengkap (`468` key `dictionary.js`, `82` `proinnWords.js`, `29` misi/`80` beat `projourney.js`), `0` string terlarang, `0` error sintaks ESM di 92 file `.js`, kompatibilitas save D8/D9 (`day.js`, `projourney.replay`, `proinnSave` `stir` + `swirl`) |
| `audio-check.json` | **PASS** | `road.html` live Web Audio FFT: pita desis `1.5-8 kHz` turun `-69.07 dB` (`-76.92 dB` di D9 -> `-145.99 dB` di D10), puncak `0.0983`, `0` clipping |
| `benchmark-m1.json` | **PASS** | `ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)`, `isSwiftShader: false`, `effectivePixelRatio: 2.0`, `0` console/page error. `1280x720@2x`: `4.21 ms` avg / `5.4 ms` p95 GPU render (`237.6` max FPS); `1440x900@2x`: `4.1 ms` avg / `5.1 ms` p95 GPU render (`243.7` max FPS). *(Catatan: rAF live tertahan 30 Hz saat baterai MacBook < 15%, tercatat `60.03 FPS` / `16.8 ms p95` saat baterai normal.)* |
| `layout-audit.json` | **PASS** | `33` skenario di `1280x800`, `1440x900`, `390x844`: `0` overlap DOM, `0` pill di siluet tengah |
| `flicker-audit.json` | **PASS** | `12` zona (`H01..H09` + `quay`/`hall`/`bridge`): maks fluktuasi piksel `0.1373%` (`< 0.35%`), `0` error |
| `run_regression.cjs` (`T01-T20` independen tanpa `?capture=1`) | **20/20 PASS** | `0` console error, `0` pageerror, `0` regresi (`REG-01..03` & `VIS-01..05` terverifikasi penuh; `60/60` cabang cerita + `60/60` sidang `Phỏng đoán` + kompatibilitas save D8/D9 lulus) |

## 4. Lokasi Bukti & Langkah Promote Gate
- **Galeri HTML Before/After `D9 vs D10` & 7 Klip MP4 1.0x**: `/Users/mac/Downloads/ManhBa_TamSinhQuan_Playable/evidence/D10_PlaytestFixes/index.html`
- **Bukti Pasca-Perbaikan Audit (`after_fixes/` & `regression-results.json`)**: `/Users/mac/.gemini/antigravity/brain/0dc5e897-2291-4259-b7fb-b80ccd0fcd60/scratch/d10_regression_audit/after_fixes/`
- **Task Board HQ**: `/Users/mac/Downloads/ManhBa_TamSinhQuan_Playable/TASKS-D10-HQ.md` (`14/14 VERIFIED + 20/20 ANTI-REGRESSION PASS`, **`READY FOR BRYAN & MIA PLAYTEST`**; Promote Gate akhir tetap menunggu persetujuan Bryan & Mia sebelum sinkronisasi ke Windows Studio HQ).
