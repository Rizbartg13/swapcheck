const LIQUIDITY_SURVIVAL_USD = 10000;

export function buildVerdict(token) {
  const warnings = [];
  const liquidity = token.liquidityUsd;
  const age = token.ageDays;
  const change = token.change24hPct;

  if (liquidity === null) {
    warnings.push({ title: "Likuiditas belum tersedia", detail: "Kami tidak bisa memastikan seberapa mudah token ini dijual." });
  } else if (liquidity < 25000) {
    warnings.push({ title: "Kolam likuiditas tipis", detail: `Sekitar $${Math.round(liquidity).toLocaleString("en-US")} tersedia. Pesanan jual dapat menerima harga jauh lebih rendah.` });
  }
  if (age === null) {
    warnings.push({ title: "Umur kolam tidak diketahui", detail: "Data CoinGecko tidak menunjukkan kapan kolam ini dibuat." });
  } else if (age < 7) {
    warnings.push({ title: "Token masih sangat baru", detail: `Kolam ini baru berumur sekitar ${Math.max(0, Math.floor(age))} hari. Belum banyak riwayat untuk dinilai.` });
  }
  if (change === null) {
    warnings.push({ title: "Perubahan harga tidak tersedia", detail: "Pergerakan 24 jam belum dapat diperiksa." });
  } else if (Math.abs(change) >= 40) {
    warnings.push({ title: "Harga bergerak tajam", detail: `Harga berubah ${change > 0 ? "+" : ""}${change.toFixed(1)}% dalam 24 jam; pergerakan besar bisa berbalik cepat.` });
  }

  const severeLiquidity = liquidity !== null && liquidity < LIQUIDITY_SURVIVAL_USD;
  const severeAgeAndLiquidity = age !== null && age < 1 && liquidity !== null && liquidity < 50000;
  const severeMove = change !== null && Math.abs(change) >= 80;
  const complete = liquidity !== null && age !== null && change !== null;
  let verdict = "CAUTION";
  let label = "HATI-HATI";
  let explanation = "Ada hal penting yang perlu diperiksa sebelum swap. Data ini bukan jaminan keamanan token.";

  if (severeLiquidity || severeAgeAndLiquidity || severeMove) {
    verdict = "AVOID";
    label = "JANGAN";
    explanation = "Risiko pasar yang terlihat tinggi untuk pengguna baru. Hindari swap kecuali kamu memahami risikonya.";
  } else if (complete && liquidity >= 250000 && age >= 30 && Math.abs(change) < 20) {
    verdict = "SAFE";
    label = "AMAN";
    explanation = "Tidak ada tanda pasar utama yang melewati aturan SwapCheck saat ini. Ini bukan jaminan keamanan atau audit kontrak.";
  }

  return {
    verdict,
    label,
    explanation,
    warnings: warnings.slice(0, 3),
    liquidityThresholdUsd: LIQUIDITY_SURVIVAL_USD,
  };
}
