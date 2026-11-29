// Logic chính cho Aptis B2 Writing Master
(function () {
  const STORAGE_KEYS = {
    theme: "aptis_b2_theme",
    doneDays: "aptis_b2_done_days",
    history: "aptis_b2_history",
    customNotes: "aptis_b2_custom_notes",
    drillsDone: "aptis_b2_drills_done"
  };

  // --- Helpers ---
  function countWords(text) {
    const cleaned = (text || "").trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => {
      el.style.display = "none";
    }, 2800);
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.history) || "[]");
    } catch {
      return [];
    }
  }

  function saveHistoryItem(item) {
    const list = getHistory();
    list.unshift(item);
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(list.slice(0, 100)));
    renderDashboardStats();
    renderHistory();
  }

  // --- Navigation & Theme ---
  function initNav() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.view;
        switchView(target);
      });
    });

    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.getElementById("themeToggle").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(STORAGE_KEYS.theme, next);
    });
  }

  window.switchView = function (viewId) {
    document.querySelectorAll(".nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewId);
    });
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === "view-" + viewId);
    });
  };

  // --- Countdown & Dashboard ---
  function initDashboard() {
    const examTime = new Date(APTIS_DATA.examDate).getTime();
    const now = Date.now();
    const diffDays = Math.max(0, Math.ceil((examTime - now) / (1000 * 60 * 60 * 24)));
    document.getElementById("countdownPill").textContent =
      diffDays > 0 ? `⏳ Còn ${diffDays} ngày tới kỳ thi 13/12` : `🎯 Hôm nay là ngày thi 13/12! Tự tin đạt B2!`;

    renderRoadmapChecklist();
    renderDashboardStats();
  }

  function renderDashboardStats() {
    const history = getHistory();
    const drillsDone = JSON.parse(localStorage.getItem(STORAGE_KEYS.drillsDone) || "[]");
    document.getElementById("statSubmissions").textContent = history.length;
    document.getElementById("statDrills").textContent = `${drillsDone.length} / ${APTIS_DATA.drills.length}`;
    const doneDays = JSON.parse(localStorage.getItem(STORAGE_KEYS.doneDays) || "[0]");
    document.getElementById("statDays").textContent = `${doneDays.length} / ${APTIS_DATA.roadmap14Days.length}`;
  }

  function renderRoadmapChecklist() {
    const wrap = document.getElementById("roadmapChecklist");
    let doneDays = [];
    try {
      doneDays = JSON.parse(localStorage.getItem(STORAGE_KEYS.doneDays) || "[0]");
    } catch {
      doneDays = [0];
    }

    wrap.innerHTML = "";
    APTIS_DATA.roadmap14Days.forEach((item, idx) => {
      const isDone = doneDays.includes(idx);
      const div = document.createElement("div");
      div.className = "day-box" + (isDone ? " done" : "");
      div.innerHTML = `
        <input type="checkbox" ${isDone ? "checked" : ""} style="margin-top:4px;transform:scale(1.2)" />
        <div>
          <div style="font-weight:700;font-size:0.9rem">${item.day}</div>
          <div class="muted" style="font-size:0.84rem">${item.title}</div>
        </div>
      `;
      div.addEventListener("click", () => {
        const current = JSON.parse(localStorage.getItem(STORAGE_KEYS.doneDays) || "[0]");
        const next = current.includes(idx) ? current.filter((x) => x !== idx) : [...current, idx];
        localStorage.setItem(STORAGE_KEYS.doneDays, JSON.stringify(next));
        renderRoadmapChecklist();
        renderDashboardStats();
      });
      wrap.appendChild(div);
    });
  }

  // --- Knowledge Notebook (Tab 1 - Structured by Part & Cluster) ---
  const LEARN_CHECK_KEY = "aptis_b2_cluster_checks";
  let activePartIdx = 0; // Mặc định Part 2 (index 0 trong structuredKnowledge)
  let activeClusterIdx = 0;

  function getClusterChecks() {
    try {
      return JSON.parse(localStorage.getItem(LEARN_CHECK_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function toggleLearnItem(clusterId, itemIdx) {
    const checks = getClusterChecks();
    const arr = checks[clusterId] || [];
    checks[clusterId] = arr.includes(itemIdx) ? arr.filter((x) => x !== itemIdx) : [...arr, itemIdx];
    localStorage.setItem(LEARN_CHECK_KEY, JSON.stringify(checks));
    renderKnowledgeAll();
  }

  window.speakEnglish = function (text, slow) {
    if (!("speechSynthesis" in window)) {
      showToast("⚠️ Trình duyệt không hỗ trợ đọc giọng nói.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-GB";
    utter.rate = slow ? 0.78 : 0.95;
    const voices = window.speechSynthesis.getVoices();
    const enVoice = voices.find((v) => v.lang.startsWith("en-GB")) || voices.find((v) => v.lang.startsWith("en"));
    if (enVoice) utter.voice = enVoice;
    window.speechSynthesis.speak(utter);
  };

  window.jumpToClusterPractice = function (partVal, clubIdx) {
    switchView("practice");
    const clubSel = document.getElementById("pracClubSelect");
    const partSel = document.getElementById("pracPartSelect");
    clubSel.value = clubIdx;
    partSel.value = partVal;
    clubSel.dispatchEvent(new Event("change"));
    showToast("✍️ Đã mở đúng dạng bài thực hành của Cụm bạn vừa học!");
  };

  function renderKnowledgeAll() {
    const parts = APTIS_DATA.structuredKnowledge;
    const checks = getClusterChecks();

    // 1. Render Part Selector Cards (Part 2, Part 3, Part 4, Part 1)
    const bar = document.getElementById("partSelectorBar");
    bar.innerHTML = "";
    parts.forEach((p, pIdx) => {
      const totalItems = p.clusters.reduce((acc, c) => acc + c.mustLearn.length, 0);
      const doneItems = p.clusters.reduce((acc, c) => acc + (checks[c.id] ? checks[c.id].length : 0), 0);

      const card = document.createElement("button");
      card.className = "part-pill-card" + (pIdx === activePartIdx ? " active" : "");
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <span class="badge">${p.partBadge}</span>
          <span style="font-size:0.8rem;font-weight:700;color:var(--success)">${doneItems}/${totalItems} mục đã nắm</span>
        </div>
        <div style="font-weight:800;font-size:0.98rem;color:var(--text)">${p.clusters.length} Cụm Kiến Thức</div>
        <div class="muted" style="font-size:0.82rem;margin-top:2px">${p.partTitle.split(":")[1] || p.partTitle}</div>
      `;
      card.addEventListener("click", () => {
        activePartIdx = pIdx;
        activeClusterIdx = 0;
        renderKnowledgeAll();
      });
      bar.appendChild(card);
    });

    // 2. Render Active Part Header & Cluster Tabs
    const curPart = parts[activePartIdx];
    document.getElementById("partHeaderArea").innerHTML = `
      <h2>${curPart.partTitle}</h2>
      <p class="muted">${curPart.partGoal}</p>
    `;

    const cTabs = document.getElementById("clusterTabsArea");
    cTabs.innerHTML = "";
    curPart.clusters.forEach((c, cIdx) => {
      const doneCount = (checks[c.id] || []).length;
      const isMastered = doneCount === c.mustLearn.length;
      const btn = document.createElement("button");
      btn.className =
        "cluster-tab-btn" +
        (cIdx === activeClusterIdx ? " active" : "") +
        (isMastered ? " mastered" : "");
      btn.innerHTML = `${isMastered ? "✅" : "📦"} ${c.name.split(":")[0]} <span style="opacity:0.85;font-size:0.8rem">(${doneCount}/${c.mustLearn.length})</span>`;
      btn.addEventListener("click", () => {
        activeClusterIdx = cIdx;
        renderKnowledgeAll();
      });
      cTabs.appendChild(btn);
    });

    // 3. Render Active Cluster Detail (4 Scientific Sections)
    const curCluster = curPart.clusters[activeClusterIdx];
    const doneArr = checks[curCluster.id] || [];

    const mustLearnHtml = curCluster.mustLearn
      .map((txt, idx) => {
        const isChecked = doneArr.includes(idx);
        return `
          <div class="must-learn-item ${isChecked ? "checked" : ""}" data-idx="${idx}">
            <input type="checkbox" ${isChecked ? "checked" : ""} style="margin-top:4px;transform:scale(1.2)" />
            <div style="font-size:0.94rem">${txt}</div>
          </div>`;
      })
      .join("");

    const vocabHtml = curCluster.vocabBank
      .map((v) => {
        const safeEn = v.en.replace(/'/g, "\\'");
        return `
        <tr>
          <td style="width:42%;vertical-align:top">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="code-phrase">${v.en}</span>
              <button class="btn btn-outline" style="padding:3px 8px;font-size:0.78rem" onclick="speakEnglish('${safeEn}', false)" title="Nghe đọc chuẩn">🔊</button>
              <button class="btn btn-outline" style="padding:3px 8px;font-size:0.78rem" onclick="speakEnglish('${safeEn}', true)" title="Nghe đọc chậm rõ từng âm">🐢 Chậm</button>
            </div>
            ${v.ipa ? `<div style="font-family:'Segoe UI',sans-serif;color:var(--accent);font-size:0.86rem;font-weight:700;margin-top:4px">${v.ipa}</div>` : ""}
          </td>
          <td style="vertical-align:top">
            <div style="font-weight:700;color:var(--text)">${v.vi}</div>
            ${v.tip ? `<div style="margin-top:4px;font-size:0.88rem;background:var(--warning-soft);padding:4px 8px;border-radius:6px;display:inline-block">🗣️ <strong>Mẹo đọc:</strong> ${v.tip}</div>` : ""}
          </td>
        </tr>`;
      })
      .join("");

    const stepsHtml = curCluster.formulaSteps
      .map(
        (s) => `
        <div class="step-row">
          <div style="font-weight:800;font-size:0.88rem;color:var(--accent);margin-bottom:4px">${s.step}</div>
          <pre style="white-space:pre-wrap;font-family:'Consolas',monospace;font-size:0.95rem;font-weight:700;color:var(--primary)">${s.pattern}</pre>
        </div>`
      )
      .join("");

    const trapsHtml = curCluster.traps.map((t) => `<li style="margin-bottom:6px">${t}</li>`).join("");

    const detail = document.getElementById("clusterDetailArea");
    detail.innerHTML = `
      <div style="margin-bottom:14px;padding:12px 16px;background:var(--primary-soft);border-radius:10px;border-left:4px solid var(--primary)">
        <div style="font-weight:800;font-size:1.06rem;color:var(--primary)">${curCluster.name}</div>
        <div style="font-size:0.9rem;margin-top:4px"><strong>📌 Khi nào dùng cụm này?</strong> ${curCluster.whenToUse}</div>
      </div>

      <div class="cluster-section-box">
        <div class="cluster-section-title">🎯 1. Trong cụm này bạn CẦN PHẢI HỌC những gì? <span class="muted" style="font-weight:500">(Học xong mục nào bấm tích mục đó)</span></div>
        <div id="mustLearnContainer">${mustLearnHtml}</div>
      </div>

      <div class="cluster-section-box">
        <div class="cluster-section-title">💎 2. Cụm Từ Vựng "Ăn Điểm B2" Bắt Buộc Thuộc</div>
        <table class="vocab-table">${vocabHtml}</table>
      </div>

      <div class="cluster-section-box">
        <div class="cluster-section-title">🧱 3. Khuôn Lắp Ghép Từng Câu & Ví Dụ Mẫu Đạt Chuẩn</div>
        ${stepsHtml}
        <div style="margin-top:12px;padding:12px 14px;background:var(--surface);border:1px dashed var(--success);border-radius:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
            <span class="muted" style="font-weight:700">📖 Ví dụ áp dụng thực tế (${curCluster.example.words} từ):</span>
            <div>
              <button class="btn btn-outline" style="padding:4px 10px;font-size:0.8rem" onclick="speakEnglish(\`${curCluster.example.answer.replace(/`/g, "")}\`, false)">🔊 Nghe cả bài mẫu</button>
              <button class="btn btn-outline" style="padding:4px 10px;font-size:0.8rem" onclick="speakEnglish(\`${curCluster.example.answer.replace(/`/g, "")}\`, true)">🐢 Nghe chậm</button>
            </div>
          </div>
          <div style="font-size:0.9rem;font-style:italic;margin-bottom:6px">Đề: "${curCluster.example.prompt}"</div>
          <pre style="white-space:pre-wrap;font-family:inherit;font-weight:600">${curCluster.example.answer}</pre>
        </div>
      </div>

      <div class="cluster-section-box" style="border-color:rgba(217,119,6,0.35);background:var(--warning-soft)">
        <div class="cluster-section-title" style="color:var(--warning)">⚠️ 4. Bẫy Ngữ Pháp & Chính Tả Tuyệt Đối Tránh</div>
        <ul style="padding-left:20px;font-size:0.93rem">${trapsHtml}</ul>
      </div>

      <div class="btn-row">
        <button class="btn btn-success" onclick="jumpToClusterPractice('${curCluster.practiceTarget.part}', ${curCluster.practiceTarget.clubIdx})">
          ✍️ Thực Hành Viết Ngay Đúng Dạng Của Cụm Này
        </button>
        <button class="btn btn-accent" onclick="switchView('drills')">
          🎯 Qua Trạm Gõ Nhớ Chính Tả Cụm Này
        </button>
      </div>
    `;

    detail.querySelectorAll(".must-learn-item").forEach((el) => {
      el.addEventListener("click", () => {
        toggleLearnItem(curCluster.id, parseInt(el.dataset.idx, 10));
      });
    });

    // 4. Render Right Sidebar Progress across all clusters
    const summaryEl = document.getElementById("clusterProgressSummary");
    let sumHtml = "";
    parts.forEach((p) => {
      p.clusters.forEach((c) => {
        const d = (checks[c.id] || []).length;
        const tot = c.mustLearn.length;
        const pct = Math.round((d / tot) * 100);
        sumHtml += `
          <div style="margin-bottom:10px">
            <div style="display:flex;justify-content:space-between;font-size:0.88rem;font-weight:700;margin-bottom:3px">
              <span>${pct === 100 ? "✅" : "⏳"} ${c.name}</span>
              <span style="color:${pct === 100 ? "var(--success)" : "var(--primary)"}">${d}/${tot}</span>
            </div>
            <div style="height:7px;background:var(--surface-alt);border-radius:99px;overflow:hidden;border:1px solid var(--border)">
              <div style="height:100%;width:${pct}%;background:${pct === 100 ? "var(--success)" : "var(--primary)"};transition:width 0.3s"></div>
            </div>
          </div>`;
      });
    });
    summaryEl.innerHTML = sumHtml;
  }

  function initKnowledge() {
    renderKnowledgeAll();

    const noteArea = document.getElementById("customNotesInput");
    noteArea.value =
      localStorage.getItem(STORAGE_KEYS.customNotes) ||
      "- Nhớ: memorable (không có chữ i), experience (3 chữ e).\n- Nhớ: I cook / I travel (không có s); which makes / which helps (có s).\n- Nhớ: relieve stress (xả stress), recharge my batteries (nạp năng lượng).";
    document.getElementById("saveNotesBtn").addEventListener("click", () => {
      localStorage.setItem(STORAGE_KEYS.customNotes, noteArea.value);
      showToast("✅ Đã lưu sổ tay ghi chú riêng của bạn!");
    });
  }

  // --- Flashcards & Rewrite Test (Tab 1.5) ---
  const FC_MASTERED_KEY = "aptis_b2_fc_mastered";
  let fcCards = [];
  let fcIndex = 0;
  let fcFlipped = false;
  let quizCorrectCount = 0;
  let quizAttemptCount = 0;

  function getMasteredSet() {
    try {
      return new Set(JSON.parse(localStorage.getItem(FC_MASTERED_KEY) || "[]"));
    } catch {
      return new Set();
    }
  }

  function saveMasteredSet(setObj) {
    localStorage.setItem(FC_MASTERED_KEY, JSON.stringify([...setObj]));
  }

  function extractAllFlashcards(filterMode) {
    const all = [];
    APTIS_DATA.structuredKnowledge.forEach((part) => {
      part.clusters.forEach((cl) => {
        cl.vocabBank.forEach((v) => {
          let tag = cl.name.split(":")[0];
          if (cl.id === "ib_pros") tag = "🟢 LỢI ÍCH (BENEFIT)";
          else if (cl.id === "ib_cons") tag = "🔴 TÁC HẠI (DRAWBACK)";
          all.push({
            key: v.en.toLowerCase().trim(),
            en: v.en,
            ipa: v.ipa || "",
            tip: v.tip || "",
            vi: v.vi,
            clusterId: cl.id,
            tag
          });
        });
      });
    });

    const mastered = getMasteredSet();
    if (filterMode === "pros") return all.filter((c) => c.clusterId === "ib_pros");
    if (filterMode === "cons") return all.filter((c) => c.clusterId === "ib_cons");
    if (filterMode === "pros_cons") return all.filter((c) => c.clusterId === "ib_pros" || c.clusterId === "ib_cons");
    if (filterMode === "unmastered") {
      const rem = all.filter((c) => !mastered.has(c.key));
      return rem.length > 0 ? rem : all;
    }
    return all;
  }

  function makeMaskedFromPhrase(phrase) {
    return phrase
      .split(" ")
      .map((w) => {
        if (w.length <= 2) return w[0] + "_";
        return w[0] + "_".repeat(w.length - 1);
      })
      .join(" ");
  }

  function initFlashcards() {
    const deckSel = document.getElementById("fcDeckSelect");
    const modeStudyBtn = document.getElementById("fcModeStudyBtn");
    const modeTestBtn = document.getElementById("fcModeTestBtn");
    const studyArea = document.getElementById("fcStudyArea");
    const testArea = document.getElementById("fcTestArea");

    function reloadDeck(shuffle) {
      fcCards = extractAllFlashcards(deckSel.value);
      if (shuffle) {
        fcCards.sort(() => Math.random() - 0.5);
      }
      fcIndex = 0;
      fcFlipped = false;
      renderFlashcard();
      renderQuizItem();
    }

    deckSel.addEventListener("change", () => reloadDeck(false));
    document.getElementById("fcShuffleBtn").addEventListener("click", () => {
      reloadDeck(true);
      showToast("🔀 Đã trộn ngẫu nhiên thứ tự thẻ!");
    });

    modeStudyBtn.addEventListener("click", () => {
      modeStudyBtn.classList.add("active");
      modeTestBtn.classList.remove("active");
      studyArea.style.display = "block";
      testArea.style.display = "none";
      renderFlashcard();
    });

    modeTestBtn.addEventListener("click", () => {
      modeTestBtn.classList.add("active");
      modeStudyBtn.classList.remove("active");
      studyArea.style.display = "none";
      testArea.style.display = "block";
      renderQuizItem();
    });

    // Flip & Controls
    document.getElementById("fcCardBox").addEventListener("click", () => {
      fcFlipped = !fcFlipped;
      renderFlashcard();
    });

    document.getElementById("fcPrevBtn").addEventListener("click", () => {
      fcIndex = (fcIndex - 1 + fcCards.length) % fcCards.length;
      fcFlipped = false;
      renderFlashcard();
    });

    document.getElementById("fcNextBtn").addEventListener("click", () => {
      fcIndex = (fcIndex + 1) % fcCards.length;
      fcFlipped = false;
      renderFlashcard();
    });

    document.getElementById("fcSpeakNormalBtn").addEventListener("click", () => {
      if (fcCards[fcIndex]) speakEnglish(fcCards[fcIndex].en, false);
    });

    document.getElementById("fcSpeakSlowBtn").addEventListener("click", () => {
      if (fcCards[fcIndex]) speakEnglish(fcCards[fcIndex].en, true);
    });

    document.getElementById("fcMarkMasteredBtn").addEventListener("click", () => {
      if (!fcCards[fcIndex]) return;
      const m = getMasteredSet();
      m.add(fcCards[fcIndex].key);
      saveMasteredSet(m);
      showToast("✅ Tuyệt vời! Đã đánh dấu Đã Thuộc Lòng.");
      fcIndex = (fcIndex + 1) % fcCards.length;
      fcFlipped = false;
      renderFlashcard();
    });

    document.getElementById("fcMarkReviewBtn").addEventListener("click", () => {
      if (!fcCards[fcIndex]) return;
      const m = getMasteredSet();
      m.delete(fcCards[fcIndex].key);
      saveMasteredSet(m);
      showToast("🔁 Đã đưa vào danh sách Cần Ôn Lại!");
      fcIndex = (fcIndex + 1) % fcCards.length;
      fcFlipped = false;
      renderFlashcard();
    });

    // Quiz Rewrite Controls
    document.getElementById("quizHintBtn").addEventListener("click", () => {
      const box = document.getElementById("quizMaskedHint");
      box.style.display = box.style.display === "none" ? "block" : "none";
    });

    document.getElementById("quizListenBtn").addEventListener("click", () => {
      if (fcCards[fcIndex]) speakEnglish(fcCards[fcIndex].en, true);
    });

    document.getElementById("quizCheckBtn").addEventListener("click", checkQuizRewrite);
    document.getElementById("quizInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        checkQuizRewrite();
      }
    });

    document.getElementById("quizShowAnsBtn").addEventListener("click", () => {
      const card = fcCards[fcIndex];
      if (!card) return;
      document.getElementById("quizFeedback").innerHTML = `
        <div class="feedback-item tip">
          👀 <strong>Đáp án chuẩn:</strong> <span class="code-phrase">${card.en}</span><br/>
          <span style="font-size:0.9rem">IPA: ${card.ipa} | 🗣️ Mẹo đọc: ${card.tip}</span><br/>
          <em>👉 Hãy tự gõ lại cụm trên vào ô nhập rồi bấm Kiểm Tra để tay nhớ mặt chữ nhé!</em>
        </div>`;
    });

    document.getElementById("quizNextBtn").addEventListener("click", () => {
      fcIndex = (fcIndex + 1) % fcCards.length;
      renderQuizItem();
    });

    reloadDeck(false);
  }

  function updateFcStatsBar() {
    const mastered = getMasteredSet();
    const mCount = fcCards.filter((c) => mastered.has(c.key)).length;
    document.getElementById("fcStatsBar").textContent =
      `📊 Tiến độ bộ thẻ đang mở: Đã thuộc ${mCount} / ${fcCards.length} cụm (${fcCards.length - mCount} cụm cần ôn thêm)`;
  }

  function renderFlashcard() {
    updateFcStatsBar();
    const box = document.getElementById("fcCardBox");
    const inner = document.getElementById("fcCardInner");
    const card = fcCards[fcIndex];
    if (!card) return;

    const mastered = getMasteredSet().has(card.key);
    document.getElementById("fcTagTop").textContent = card.tag + (mastered ? " • ✅ ĐÃ THUỘC" : "");
    document.getElementById("fcCounterTop").textContent = `Thẻ ${fcIndex + 1} / ${fcCards.length}`;
    box.classList.toggle("flipped", fcFlipped);

    if (!fcFlipped) {
      inner.innerHTML = `
        <div class="fc-en-main">${card.en}</div>
        ${card.ipa ? `<div class="fc-ipa">${card.ipa}</div>` : ""}
        ${card.tip ? `<div class="fc-tip-pill">🗣️ <strong>Mẹo đọc:</strong> ${card.tip}</div>` : ""}
      `;
    } else {
      inner.innerHTML = `
        <div class="muted" style="font-weight:700">Nghĩa Tiếng Việt:</div>
        <div class="fc-vi-main">${card.vi}</div>
        <div style="margin-top:8px;font-weight:700;color:var(--primary)">${card.en}</div>
        ${card.ipa ? `<div class="muted" style="font-size:0.9rem">${card.ipa}</div>` : ""}
      `;
    }
  }

  function renderQuizItem() {
    updateFcStatsBar();
    const card = fcCards[fcIndex];
    if (!card) return;
    document.getElementById("quizCategoryBadge").textContent = `${card.tag} (${fcIndex + 1}/${fcCards.length})`;
    document.getElementById("quizViPrompt").textContent = `🇻🇳 "${card.vi}"`;
    const maskBox = document.getElementById("quizMaskedHint");
    maskBox.style.display = "none";
    maskBox.innerHTML = `🔤 Chữ đầu: <strong>${makeMaskedFromPhrase(card.en)}</strong><br/><span style="font-family:'Segoe UI',sans-serif;font-size:0.9rem">🗣️ Mẹo đọc: ${card.tip || card.ipa}</span>`;

    const inp = document.getElementById("quizInput");
    inp.value = "";
    document.getElementById("quizFeedback").innerHTML = "";
    inp.focus();
  }

  function cleanForQuizCompare(str) {
    return (str || "")
      .trim()
      .toLowerCase()
      .replace(/[.,!?]+$/g, "")
      .replace(/\s+/g, " ");
  }

  function checkQuizRewrite() {
    const card = fcCards[fcIndex];
    if (!card) return;
    const rawUser = document.getElementById("quizInput").value;
    if (!rawUser.trim()) {
      document.getElementById("quizFeedback").innerHTML = `<div class="feedback-item err">Bạn hãy gõ cụm tiếng Anh vào ô trước nhé!</div>`;
      return;
    }

    quizAttemptCount++;
    const userClean = cleanForQuizCompare(rawUser);
    // Cho phép trường hợp thẻ có "+ V-ing" trong ghi chú nếu có
    const targetClean = cleanForQuizCompare(card.en.replace(/\+\s*v-ing/gi, ""));

    const fb = document.getElementById("quizFeedback");
    if (userClean === targetClean || userClean === cleanForQuizCompare(card.en)) {
      quizCorrectCount++;
      const m = getMasteredSet();
      m.add(card.key);
      saveMasteredSet(m);
      updateFcStatsBar();
      speakEnglish(card.en, false);
      fb.innerHTML = `
        <div class="feedback-item ok">
          🎉 <strong>TUYỆT ĐỐI CHÍNH XÁC!</strong> <span class="code-phrase">${card.en}</span> (${card.ipa})<br/>
          <span>Hệ thống vừa phát âm lại 1 lần và tự động đánh dấu <strong>✅ Đã Thuộc Lòng</strong> cho bạn!</span>
        </div>`;
    } else {
      const m = getMasteredSet();
      m.delete(card.key);
      saveMasteredSet(m);
      updateFcStatsBar();

      const uWords = userClean.split(" ");
      const tWords = targetClean.split(" ");
      const diffs = [];
      for (let i = 0; i < Math.max(uWords.length, tWords.length); i++) {
        if (uWords[i] !== tWords[i]) {
          diffs.push(`Chữ thứ ${i + 1}: bạn gõ <code>${uWords[i] || "(thiếu)"}</code> ➡️ chuẩn là <strong><code>${tWords[i] || "(dư)"}</code></strong>`);
        }
      }
      fb.innerHTML = `
        <div class="feedback-item err">
          ❌ <strong>Lệch nhẹ chính tả rồi! Soi kỹ để sửa lại ngay nhé:</strong>
          <ul style="margin-top:6px;padding-left:20px">${diffs.map((d) => `<li>${d}</li>`).join("")}</ul>
          <div style="margin-top:6px;font-size:0.9rem">🗣️ Mẹo đọc nhớ chữ: <strong>${card.tip}</strong></div>
        </div>`;
    }
    document.getElementById("quizScoreText").textContent = `Điểm đúng: ${quizCorrectCount} / ${quizAttemptCount}`;
  }

  // --- Memory & Spelling Drill (Tab 2) ---
  let currentDrillIdx = 0;
  function initDrills() {
    const sel = document.getElementById("drillSelect");
    APTIS_DATA.drills.forEach((d, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      opt.textContent = `${idx + 1}. ${d.title}`;
      sel.appendChild(opt);
    });

    sel.addEventListener("change", () => {
      currentDrillIdx = parseInt(sel.value, 10);
      loadDrill();
    });

    document.getElementById("checkDrillBtn").addEventListener("click", checkDrill);
    document.getElementById("peekDrillBtn").addEventListener("click", () => {
      const d = APTIS_DATA.drills[currentDrillIdx];
      document.getElementById("drillFeedback").innerHTML =
        `<div class="feedback-item tip">👀 <strong>Đáp án chuẩn (Nhìn kỹ rồi tự gõ lại, đừng copy nhé!):</strong><br/>${d.answer}</div>`;
    });
    document.getElementById("nextDrillBtn").addEventListener("click", () => {
      currentDrillIdx = (currentDrillIdx + 1) % APTIS_DATA.drills.length;
      sel.value = currentDrillIdx;
      loadDrill();
    });

    // Render personal error bank
    const errList = document.getElementById("errorBankList");
    errList.innerHTML = APTIS_DATA.personalErrorRules
      .map(
        (r) => `
      <div class="feedback-item err" style="margin-bottom:10px">
        <strong>Đúng: <span class="code-phrase">${r.right}</span></strong><br/>
        <span style="font-size:0.88rem">${r.reason}</span>
      </div>`
      )
      .join("");

    loadDrill();
  }

  function loadDrill() {
    const d = APTIS_DATA.drills[currentDrillIdx];
    document.getElementById("drillHint").textContent = "🇻🇳 Nghĩa: " + d.hint;
    document.getElementById("drillMasked").textContent = d.masked;
    const inp = document.getElementById("drillInput");
    inp.value = "";
    document.getElementById("drillFeedback").innerHTML = "";
    inp.focus();
  }

  function normalizeCompare(s) {
    return (s || "").trim().replace(/\s+/g, " ");
  }

  function checkDrill() {
    const d = APTIS_DATA.drills[currentDrillIdx];
    const userVal = normalizeCompare(document.getElementById("drillInput").value);
    const targetVal = normalizeCompare(d.answer);
    const fb = document.getElementById("drillFeedback");

    if (!userVal) {
      fb.innerHTML = `<div class="feedback-item err">Bạn hãy gõ câu tiếng Anh vào ô bên trên trước nhé!</div>`;
      return;
    }

    if (userVal === targetVal) {
      fb.innerHTML = `<div class="feedback-item ok">🎉 <strong>CHÍNH XÁC 100% TỪNG CHỮ CÁI & DẤU CÂU!</strong> Bạn đã thuộc nằm lòng câu B2 này rồi!</div>`;
      const done = JSON.parse(localStorage.getItem(STORAGE_KEYS.drillsDone) || "[]");
      if (!done.includes(d.id)) {
        done.push(d.id);
        localStorage.setItem(STORAGE_KEYS.drillsDone, JSON.stringify(done));
        renderDashboardStats();
      }
      return;
    }

    // So sánh từng từ để chỉ ra chính xác từ gõ sai
    const uWords = userVal.split(" ");
    const tWords = targetVal.split(" ");
    let diffs = [];
    const maxLen = Math.max(uWords.length, tWords.length);
    for (let i = 0; i < maxLen; i++) {
      if (uWords[i] !== tWords[i]) {
        diffs.push(`Từ thứ ${i + 1}: bạn gõ <code>${uWords[i] || "(thiếu)"}</code> ➡️ chuẩn là <strong><code>${tWords[i] || "(dư từ)"}</code></strong>`);
      }
    }
    fb.innerHTML = `
      <div class="feedback-item err">
        <strong>Gần chuẩn rồi! Soi kỹ mấy chữ lệch sau đây nhé:</strong>
        <ul style="margin-top:6px;padding-left:20px">${diffs.slice(0, 5).map((x) => `<li>${x}</li>`).join("")}</ul>
      </div>
    `;
  }

  // --- Instant B2 Checker Engine ---
  function evaluateB2Text(text, minWords, maxWords, mode) {
    const wc = countWords(text);
    const issues = [];
    constgoods = [];

    if (wc === 0) {
      return { wc, issues: ["Bạn chưa nhập nội dung câu trả lời."], goods: [] };
    }

    // 1. Word count check
    if (wc < minWords) {
      issues.push(`⚠️ Hơi ngắn (${wc} từ): Nên viết từ ${minWords}–${maxWords} từ để đạt đủ độ sâu ý B2.`);
    } else if (wc > maxWords + 12) {
      issues.push(`⚠️ Hơi dài (${wc} từ, khuyến nghị ${minWords}–${maxWords} từ): Coi chừng tốn thời gian của phần khác và dễ phát sinh lỗi.`);
    } else {
      theGoodsPush(theGoodsRef(), `✅ Độ dài chuẩn đẹp: ${wc} từ (nằm gọn trong khung vàng ${minWords}–${maxWords} từ).`);
    }

    function theGoodsRef() { return goods; }
    function theGoodsPush(arr, msg) { arr.push(msg); }

    const goods = [];
    if (wc >= minWords && wc <= maxWords + 12) {
      goods.push(`✅ Độ dài chuẩn đẹp: ${wc} từ (mục tiêu ${minWords}–${maxWords} từ).`);
    }

    // 2. Capitalization & ending punctuation
    const trimmed = text.trim();
    if (!/^[A-Z]/.test(trimmed)) {
      issues.push("❌ Quên viết hoa chữ cái đầu tiên của đoạn văn!");
    }
    if (!/[.!?]$/.test(trimmed) && mode !== "email") {
      issues.push("❌ Quên dấu chấm kết thúc câu (.) ở cuối bài!");
    }
    if (/\bi\b/.test(trimmed)) {
      issues.push("❌ Đại từ nhân xưng 'I' (tôi) bắt buộc phải viết HOA chữ 'I' ở mọi vị trí!");
    }

    // 3. Personal Error Bank scan
    APTIS_DATA.personalErrorRules.forEach((rule) => {
      rule.wrong.lastIndex = 0;
      const m = trimmed.match(rule.wrong);
      if (m) {
        issues.push(`❌ Phát hiện lỗi quen thuộc <code>${m[0]}</code> ➡️ Sửa thành: <strong>${rule.right}</strong> (${rule.reason})`);
      }
    });

    // 4. Register check for Part 4 Formal vs Informal
    const hasContraction = /\b(I'm|don't|doesn't|can't|won't|isn't|aren't|haven't|How's|it's|that's|we're|you're|I've|I'll)\b/i.test(trimmed);
    if (mode === "formal") {
      if (hasContraction) {
        issues.push("❌ CẢNH BÁO B2 (Sai văn phong trang trọng): Email gửi Quản lý/Chủ tịch CLB TUYỆT ĐỐI KHÔNG viết tắt (I'm, don't, can't...). Hãy viết đầy đủ: I am, do not, cannot!");
      } else {
        goods.push("✅ Đúng văn phong Trang trọng (Formal): Không dùng từ viết tắt.");
      }
      if (!/^Dear\s+(Sir|Madam|Mr|Ms|Manager|President)/i.test(trimmed)) {
        issues.push("💡 Mẹo Email Trang trọng: Nên mở đầu bằng 'Dear Sir or Madam,' hoặc 'Dear Mr./Ms. [Tên],'.");
      }
    } else if (mode === "informal") {
      if (hasContraction) {
        goods.push("✅ Đúng văn phong Thân mật (Informal): Có dùng dạng rút gọn tự nhiên (I'm, How's, don't...).");
      } else {
        issues.push("💡 Mẹo lên B2 ở Email bạn bè: Hãy dùng 1–2 chỗ viết tắt như 'How's it going?', 'I'm really excited!' để giám khảo thấy rõ sự đối lập với Email trang trọng!");
      }
    }

    // 5. B2 Connectors & Complex Grammar check (for Part 2, 3, 4 Formal)
    if (mode !== "part1" && mode !== "informal") {
      const connectors = trimmed.match(/\b(Moreover|Furthermore|In addition|However|Therefore|Firstly|Secondly|Although|Honestly)\b/gi);
      const complex = trimmed.match(/\b(which|who|where|because|if|so that|when|while)\b/gi);
      const b2Vocab = trimmed.match(/\b(keen on|passionate about|relieve stress|memorable experience|recharge my batteries|broaden my horizons|like-minded|constructive suggestions|taken into consideration|beneficial|recommend|enthusiastic)\b/gi);

      if (connectors && connectors.length > 0) {
        goods.push(`✅ Có từ nối mạch lạc chuẩn B2: ${[...new Set(connectors)].join(", ")}.`);
      } else {
        issues.push("💡 Gợi ý nâng B2: Thêm ít nhất 1 từ nối chuyển ý (như 'Moreover,', 'However,', 'Therefore,', 'In addition,').");
      }

      if (complex && complex.length > 0) {
        goods.push(`✅ Có cấu trúc câu ghép/phức B2: ${[...new Set(complex)].join(", ")}.`);
      } else {
        issues.push("💡 Gợi ý nâng B2: Nối câu bằng 'because', ', which...', 'so that...' hoặc 'if...' thay vì toàn câu đơn ngắn.");
      }

      if (b2Vocab && b2Vocab.length > 0) {
        goods.push(`🌟 Từ vựng ăn điểm B2 đã dùng: ${[...new Set(b2Vocab)].join(", ")}.`);
      }
    }

    return { wc, issues, goods };
  }

  // --- Step-by-Step Practice (Tab 3) ---
  function initPractice() {
    const clubSel = document.getElementById("pracClubSelect");
    const partSel = document.getElementById("pracPartSelect");

    APTIS_DATA.clubs.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      opt.textContent = c.name;
      clubSel.appendChild(opt);
    });

    clubSel.addEventListener("change", renderPracticePrompt);
    partSel.addEventListener("change", renderPracticePrompt);

    document.getElementById("toggleHintBtn").addEventListener("click", () => {
      const box = document.getElementById("pracLegoHint");
      box.style.display = box.style.display === "none" ? "block" : "none";
    });

    document.getElementById("toggleSampleBtn").addEventListener("click", () => {
      const box = document.getElementById("pracSampleBox");
      box.style.display = box.style.display === "none" ? "block" : "none";
    });

    document.getElementById("checkPracBtn").addEventListener("click", checkPracticeSubmission);
    document.getElementById("copyForTutorBtn").addEventListener("click", copyPracticeForTutor);

    renderPracticePrompt();
  }

  function getPracticeSpec() {
    const club = APTIS_DATA.clubs[parseInt(document.getElementById("pracClubSelect").value, 10)];
    const part = document.getElementById("pracPartSelect").value;
    if (part === "part2") {
      return {
        clubName: club.name,
        partLabel: "Part 2 (20–30 từ)",
        promptHtml: `<span class="badge">${club.part2.type}</span><p style="margin-top:8px;font-weight:600;font-size:1.05rem">${club.part2.prompt}</p>`,
        rawPrompt: club.part2.prompt,
        min: 20,
        max: 35,
        mode: "part2",
        hint: "Khối 1: I am really keen on [...] because it helps me relieve stress after a busy day at work. (Hoặc Quá khứ: The last time I [V2/ed] was...)\nKhối 2: Moreover, I usually [...], which makes me feel relaxed and happy. (Hoặc: It was truly a memorable experience because it helped me recharge my batteries.)",
        sample: club.part2.sample
      };
    }
    if (part === "part3_1" || part === "part3_2" || part === "part3_3") {
      const idx = parseInt(part.split("_")[1], 10) - 1;
      const item = club.part3[idx];
      return {
        clubName: club.name,
        partLabel: `Part 3 - Câu hỏi ${idx + 1}/3 (30–40 từ)`,
        promptHtml: `<span class="badge">Chat với ${item.speaker}</span><p style="margin-top:8px;font-weight:600;font-size:1.05rem">${item.speaker}: "${item.prompt}"</p>`,
        rawPrompt: `${item.speaker}: ${item.prompt}`,
        min: 28,
        max: 45,
        mode: "part3",
        hint: "• Nếu hỏi thói quen: I am really keen on... Moreover, ..., which helps me...\n• Nếu hỏi lời khuyên: In my opinion, it would be a great idea if you could... Moreover, ...\n• Nếu hỏi Do you agree?: I completely/partly agree with your point of view because... However/In addition, ...",
        sample: item.sample
      };
    }
    if (part === "part4_1") {
      return {
        clubName: club.name,
        partLabel: "Part 4 - Email 1 Thân mật cho bạn (40–50 từ)",
        promptHtml: `<div class="lego-block warning" style="margin-top:0"><strong>Thông báo của CLB:</strong><br/>"${club.part4.notice}"</div><p style="font-weight:700">${club.part4.task1}</p>`,
        rawPrompt: `${club.part4.notice} -> ${club.part4.task1}`,
        min: 40,
        max: 58,
        mode: "informal",
        hint: "Hi [Tên bạn],\nHow's it going? Have you heard the news from our [Club] about [...]? Honestly, I'm really [excited / worried] about this! I think we should [...]. What do you reckon? Let me know soon!\nBest,\nTin",
        sample: club.part4.sample1
      };
    }
    return {
      clubName: club.name,
      partLabel: "Part 4 - Email 2 Trang trọng cho Quản lý (120–150 từ)",
      promptHtml: `<div class="lego-block warning" style="margin-top:0"><strong>Thông báo của CLB:</strong><br/>"${club.part4.notice}"</div><p style="font-weight:700">${club.part4.task2}</p>`,
      rawPrompt: `${club.part4.notice} -> ${club.part4.task2}`,
      min: 115,
      max: 160,
      mode: "formal",
      hint: "Dear Sir or Madam,\nI am writing this email to express my thoughts and offer several suggestions regarding... My name is..., and I have been an active member for...\nAccording to the notice, ... Honestly, I feel...\nTherefore, I would like to put forward two constructive suggestions. Firstly, it would be beneficial if the club could..., which would... Secondly, I strongly recommend...\nI hope my suggestions will be taken into consideration. I look forward to hearing from you soon.\nYours faithfully,\n[Họ tên]",
      sample: club.part4.sample2
    };
  }

  function renderPracticePrompt() {
    const spec = getPracticeSpec();
    document.getElementById("pracPromptArea").innerHTML = spec.promptHtml;
    document.getElementById("pracLegoHint").innerHTML = `<pre style="white-space:pre-wrap;font-family:inherit">${spec.hint}</pre>`;
    document.getElementById("pracLegoHint").style.display = "none";
    document.getElementById("pracSampleBox").innerHTML = `<strong>📖 Bài mẫu chuẩn B2 tham khảo (${countWords(spec.sample)} từ):</strong><pre style="white-space:pre-wrap;font-family:inherit;margin-top:6px">${spec.sample}</pre>`;
    document.getElementById("pracSampleBox").style.display = "none";
    document.getElementById("pracFeedback").innerHTML = "";

    const editor = document.getElementById("pracEditor");
    editor.value = "";
    updatePracWordBar();
    editor.oninput = updatePracWordBar;
  }

  function updatePracWordBar() {
    const spec = getPracticeSpec();
    const wc = countWords(document.getElementById("pracEditor").value);
    const bar = document.getElementById("pracWordBar");
    bar.className = "word-bar " + (wc >= spec.min && wc <= spec.max ? "good" : wc === 0 ? "" : "warn");
    bar.innerHTML = `<span>Số từ hiện tại: <strong>${wc} từ</strong></span><span>Mục tiêu B2: ${spec.min} – ${spec.max} từ</span>`;
  }

  function checkPracticeSubmission() {
    const spec = getPracticeSpec();
    const text = document.getElementById("pracEditor").value;
    const res = evaluateB2Text(text, spec.min, spec.max, spec.mode);

    let html = `<h3 style="margin-bottom:8px">🔍 Kết quả Soi Chuẩn B2:</h3>`;
    res.issues.forEach((msg) => {
      html += `<div class="feedback-item err">${msg}</div>`;
    });
    res.goods.forEach((msg) => {
      html += `<div class="feedback-item ok">${msg}</div>`;
    });
    document.getElementById("pracFeedback").innerHTML = html;

    if (res.wc > 0) {
      saveHistoryItem({
        date: new Date().toLocaleString("vi-VN"),
        club: spec.clubName,
        part: spec.partLabel,
        prompt: spec.rawPrompt,
        answer: text,
        words: res.wc,
        issueCount: res.issues.length
      });
      showToast("💾 Đã chấm sơ bộ & lưu vào Nhật ký bài viết!");
    }
  }

  function copyPracticeForTutor() {
    const spec = getPracticeSpec();
    const text = document.getElementById("pracEditor").value.trim();
    if (!text) {
      showToast("⚠️ Bạn hãy gõ câu trả lời trước khi copy gửi Gia sư nhé!");
      return;
    }
    const payload = `[NỘP BÀI CHO GIA SƯ CHẤM B2]\n- Chủ đề: ${spec.clubName} (${spec.partLabel})\n- Đề bài: ${spec.rawPrompt}\n- Bài làm của tôi (${countWords(text)} từ):\n${text}`;
    navigator.clipboard.writeText(payload).then(() => {
      showToast("📋 Đã copy! Giờ bạn chỉ cần dán (Ctrl+V) vào khung chat cho Gia sư chấm!");
    });
  }

  // --- Full 50-Min Mock Exam (Tab 4) ---
  let examInterval = null;
  let examSecondsLeft = 50 * 60;

  function initMockExam() {
    const sel = document.getElementById("examClubSelect");
    APTIS_DATA.clubs.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = idx;
      opt.textContent = c.name;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", loadExamClub);

    document.getElementById("startExamBtn").addEventListener("click", startExamTimer);
    document.getElementById("resetExamBtn").addEventListener("click", resetExamTimer);
    document.getElementById("submitExamBtn").addEventListener("click", gradeFullExam);
    document.getElementById("copyFullExamBtn").addEventListener("click", copyFullExamForTutor);

    loadExamClub();
  }

  function loadExamClub() {
    const club = APTIS_DATA.clubs[parseInt(document.getElementById("examClubSelect").value, 10)];
    const area = document.getElementById("examWorkspace");

    let p1Html = club.part1
      .map(
        (q, i) => `
      <div style="margin-bottom:10px">
        <label style="font-weight:600;display:block;margin-bottom:4px">${i + 1}. ${q} <span class="muted">(1–5 từ)</span></label>
        <input type="text" class="exam-p1" data-idx="${i}" spellcheck="false" autocomplete="off" style="width:100%" placeholder="Nhập 1 - 5 từ..." />
      </div>`
      )
      .join("");

    let p3Html = club.part3
      .map(
        (item, i) => `
      <div style="margin-bottom:16px">
        <p style="font-weight:600;margin-bottom:6px">${item.speaker}: "${item.prompt}"</p>
        <textarea class="editor-textarea exam-p3" data-idx="${i}" style="min-height:95px" spellcheck="false" placeholder="Trả lời ${item.speaker} (30–40 từ)..."></textarea>
        <div class="word-bar" id="examP3Bar_${i}">0 từ (Mục tiêu: 30–40 từ)</div>
      </div>`
      )
      .join("");

    area.innerHTML = `
      <div class="card" style="margin-bottom:18px">
        <h2>Part 1: Điền đơn ngắn (Khuyên dùng: 3 phút)</h2>
        ${p1Html}
      </div>
      <div class="card" style="margin-bottom:18px">
        <h2>Part 2: Đoạn văn ngắn 20–30 từ (Khuyên dùng: 7 phút)</h2>
        <p style="font-weight:600;margin-bottom:8px">${club.part2.prompt}</p>
        <textarea id="examP2" class="editor-textarea" style="min-height:110px" spellcheck="false" placeholder="Nhập câu trả lời 20–30 từ..."></textarea>
        <div class="word-bar" id="examP2Bar">0 từ (Mục tiêu: 20–30 từ)</div>
      </div>
      <div class="card" style="margin-bottom:18px">
        <h2>Part 3: Phòng Chat CLB – 30–40 từ/câu (Khuyên dùng: 12 phút)</h2>
        ${p3Html}
      </div>
      <div class="card" style="margin-bottom:18px">
        <h2>Part 4: Viết 2 Email Phản Hồi Thông Báo (Khuyên dùng: 25 phút)</h2>
        <div class="lego-block warning"><strong>Thông báo từ CLB:</strong><br/>"${club.part4.notice}"</div>
        <h3 style="margin-top:12px">4.1. ${club.part4.task1}</h3>
        <textarea id="examP4_1" class="editor-textarea" style="min-height:130px" spellcheck="false" placeholder="Viết email thân mật cho bạn (~50 từ)..."></textarea>
        <div class="word-bar" id="examP4_1Bar">0 từ (Mục tiêu: 40–55 từ)</div>

        <h3 style="margin-top:16px">4.2. ${club.part4.task2}</h3>
        <textarea id="examP4_2" class="editor-textarea" style="min-height:220px" spellcheck="false" placeholder="Viết email trang trọng cho Quản lý CLB (120–150 từ)..."></textarea>
        <div class="word-bar" id="examP4_2Bar">0 từ (Mục tiêu: 120–155 từ)</div>
      </div>
    `;

    // Bind live word counters
    const bindCounter = (inputEl, barId, min, max) => {
      inputEl.addEventListener("input", () => {
        const wc = countWords(inputEl.value);
        const b = document.getElementById(barId);
        b.textContent = `${wc} từ (Mục tiêu: ${min}–${max} từ)`;
        b.className = "word-bar " + (wc >= min && wc <= max ? "good" : wc === 0 ? "" : "warn");
      });
    };

    bindCounter(document.getElementById("examP2"), "examP2Bar", 20, 35);
    document.querySelectorAll(".exam-p3").forEach((el, i) => bindCounter(el, `examP3Bar_${i}`, 28, 45));
    bindCounter(document.getElementById("examP4_1"), "examP4_1Bar", 40, 58);
    bindCounter(document.getElementById("examP4_2"), "examP4_2Bar", 115, 160);

    document.getElementById("examResultArea").innerHTML = "";
  }

  function renderTimerDisplay() {
    const mins = String(Math.floor(examSecondsLeft / 60)).padStart(2, "0");
    const secs = String(examSecondsLeft % 60).padStart(2, "0");
    const el = document.getElementById("examTimerDigits");
    el.textContent = `${mins}:${secs}`;
    el.classList.toggle("urgent", examSecondsLeft < 300);
  }

  function startExamTimer() {
    if (examInterval) return;
    showToast("⏱️ Đã bắt đầu tính giờ 50 phút làm bài!");
    examInterval = setInterval(() => {
      examSecondsLeft = Math.max(0, examSecondsLeft - 1);
      renderTimerDisplay();
      if (examSecondsLeft === 0) {
        clearInterval(examInterval);
        examInterval = null;
        showToast("⏰ Đã hết 50 phút! Hệ thống tự động chấm bài của bạn.");
        gradeFullExam();
      }
    }, 1000);
  }

  function resetExamTimer() {
    clearInterval(examInterval);
    examInterval = null;
    examSecondsLeft = 50 * 60;
    renderTimerDisplay();
  }

  function gradeFullExam() {
    clearInterval(examInterval);
    examInterval = null;

    const club = APTIS_DATA.clubs[parseInt(document.getElementById("examClubSelect").value, 10)];
    const sections = [];

    // Check Part 1
    document.querySelectorAll(".exam-p1").forEach((inp, i) => {
      const wc = countWords(inp.value);
      if (wc === 0 || wc > 5) {
        sections.push(`<div class="feedback-item err"><strong>Part 1 - Câu ${i + 1}:</strong> Hiện có ${wc} từ (Yêu cầu từ 1 đến tối đa 5 từ!).</div>`);
      }
    });

    const p2Res = evaluateB2Text(document.getElementById("examP2").value, 20, 35, "part2");
    const p4_1Res = evaluateB2Text(document.getElementById("examP4_1").value, 40, 58, "informal");
    const p4_2Res = evaluateB2Text(document.getElementById("examP4_2").value, 115, 160, "formal");

    let html = `<div class="card"><h2>📊 Báo Cáo Chấm Thử Đề: ${club.name}</h2>`;
    const renderSec = (label, res) => {
      html += `<h3>${label} (${res.wc} từ)</h3>`;
      res.issues.forEach((m) => (html += `<div class="feedback-item err">${m}</div>`));
      res.goods.forEach((m) => (html += `<div class="feedback-item ok">${m}</div>`));
    };

    html += sections.join("");
    renderSec("Part 2", p2Res);
    document.querySelectorAll(".exam-p3").forEach((el, i) => {
      renderSec(`Part 3 - Chat ${i + 1}`, evaluateB2Text(el.value, 28, 45, "part3"));
    });
    renderSec("Part 4 - Email 1 (Bạn thân)", p4_1Res);
    renderSec("Part 4 - Email 2 (Quản lý CLB)", p4_2Res);
    html += `</div>`;

    document.getElementById("examResultArea").innerHTML = html;
    saveHistoryItem({
      date: new Date().toLocaleString("vi-VN"),
      club: club.name,
      part: "Thi Thử Full Test 50 Phút",
      prompt: "Full Part 1 -> Part 4",
      answer: `P2: ${document.getElementById("examP2").value}\n\nP4.1: ${document.getElementById("examP4_1").value}\n\nP4.2: ${document.getElementById("examP4_2").value}`,
      words: p2Res.wc + p4_1Res.wc + p4_2Res.wc,
      issueCount: p2Res.issues.length + p4_1Res.issues.length + p4_2Res.issues.length
    });
    showToast("✅ Đã hoàn tất chấm sơ bộ bài Full Test!");
  }

  function copyFullExamForTutor() {
    const club = APTIS_DATA.clubs[parseInt(document.getElementById("examClubSelect").value, 10)];
    const p1 = [...document.querySelectorAll(".exam-p1")].map((x, i) => `${i + 1}. ${x.value}`).join(" | ");
    const p2 = document.getElementById("examP2").value;
    const p3 = [...document.querySelectorAll(".exam-p3")].map((x, i) => `Chat ${i + 1}: ${x.value}`).join("\n");
    const p41 = document.getElementById("examP4_1").value;
    const p42 = document.getElementById("examP4_2").value;

    const text = `[NỘP FULL TEST WRITING CHO GIA SƯ CHẤM B2 - ${club.name}]\n- Part 1: ${p1}\n- Part 2 (${countWords(p2)} từ): ${p2}\n- Part 3:\n${p3}\n- Part 4 Email 1 (${countWords(p41)} từ):\n${p41}\n- Part 4 Email 2 (${countWords(p42)} từ):\n${p42}`;
    navigator.clipboard.writeText(text).then(() => {
      showToast("📋 Đã copy toàn bộ bài thi Full Test! Hãy dán vào khung chat gửi Gia sư!");
    });
  }

  // --- History (Tab 5) ---
  function renderHistory() {
    const list = getHistory();
    const wrap = document.getElementById("historyList");
    if (list.length === 0) {
      wrap.innerHTML = `<p class="muted">Chưa có bài viết nào được lưu. Bạn hãy vào mục "Thực Hành Từng Phần" viết bài đầu tiên nhé!</p>`;
      return;
    }
    wrap.innerHTML = list
      .map(
        (item) => `
      <div class="lego-block" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <strong>${item.club} — ${item.part}</strong>
          <span class="muted">${item.date} | ${item.words} từ</span>
        </div>
        <pre style="white-space:pre-wrap;font-family:inherit;margin-top:8px;background:var(--surface);padding:10px;border-radius:8px">${item.answer}</pre>
      </div>`
      )
      .join("");
  }

  // Boot
  window.addEventListener("DOMContentLoaded", () => {
    initNav();
    initDashboard();
    initKnowledge();
    initFlashcards();
    initDrills();
    initPractice();
    initMockExam();
    renderHistory();

    document.getElementById("clearHistoryBtn").addEventListener("click", () => {
      if (confirm("Bạn có chắc muốn xóa toàn bộ lịch sử bài viết đã lưu không?")) {
        localStorage.removeItem(STORAGE_KEYS.history);
        renderHistory();
        renderDashboardStats();
      }
    });
  });
})();
