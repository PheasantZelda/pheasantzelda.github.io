// キャラランク (ranking.html) のレート帯切り替えレンダラ
document.addEventListener("DOMContentLoaded", async () => {
  const select = document.getElementById("rate-tier-select");
  const container = document.getElementById("overall-list");
  if (!select || !container) return;

  const RATE_LABELS = {
    "1500-2702": "1500 以上",
    "1000-1500": "1000-1500",
    "1500-1700": "1500-1700",
    "1700-2702": "1700 以上",
    "1900-2702": "1900 以上"
  };

  const updateRateInfoLabel = (tier) => {
    const label = RATE_LABELS[tier] || "";
    const isMobile = window.innerWidth <= 840;
    const periodText = isMobile
      ? "対象: 15.5-36期 レート: "
      : "対象期間: 15.5期 (2021.8) - 36期 (2026.11) レート帯: ";

    const tierlistBox = container.closest(".tierlist");
    if (!tierlistBox) return;

    let infoEl = tierlistBox.querySelector(".current-rate-info");
    if (!infoEl) {
      infoEl = document.createElement("p");
      infoEl.className = "current-rate-info";
      tierlistBox.appendChild(infoEl);
    }
    infoEl.textContent = periodText + label;
  };

  const renderTierList = (rankings) => {
    const tierConfig = [
      { label: "S Tier<br>1~10", className: "MU_title_yuuri", range: [1, 10] },
      { label: "A Tier<br>11~30", className: "MU_title_biyuuri", range: [11, 30] },
      { label: "B Tier<br>31~50", className: "MU_title_gobu", range: [31, 50] },
      { label: "C Tier<br>51~70", className: "MU_title_bihuri", range: [51, 70] },
      { label: "D Tier<br>71~82", className: "MU_title_huri", range: [71, 82] }
    ];

    let html = "";
    for (const tier of tierConfig) {
      const chars = rankings.filter(
        (c) => c.rank >= tier.range[0] && c.rank <= tier.range[1]
      );
      const links = chars
        .map(
          (c) =>
            `              <a href="../chara/${c.slug}.html"><img src="../img/fighter/${c.image}" alt="ファイタ画像"></a>`
        )
        .join("\n");

      html += `          <ul class="MU_box">
            <li class="MU_title ${tier.className}">
              <p>${tier.label}</p>
            </li>
            <li class="MU_result">
              <!--ここからデータ挿入-->
${links}
              <!--ここまでデータ挿入-->
            </li>
          </ul>\n`;
    }
    container.innerHTML = html;
  };

  // 初期ラベル表示
  updateRateInfoLabel(select.value || "1500-2702");

  let tierRankingData = null;
  try {
    const res = await fetch("../js/data/tier_rankings.json");
    tierRankingData = await res.json();
    if (tierRankingData && tierRankingData[select.value]) {
      renderTierList(tierRankingData[select.value]);
    }
  } catch (err) {
    console.error("tier_rankings.json の読み込みに失敗しました:", err);
  }

  select.addEventListener("change", (e) => {
    const val = e.target.value;
    updateRateInfoLabel(val);
    if (tierRankingData && tierRankingData[val]) {
      renderTierList(tierRankingData[val]);
    }
  });
});
