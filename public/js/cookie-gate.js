/**
 * Dynamic Cookie Consent & Human CAPTCHA Verification Gateway
 * Author: Ghanashyam Budhathoki Portfolio
 * 
 * Rules:
 * 1. When a new user arrives, they must solve the CAPTCHA ("I am not a robot") and accept cookies.
 * 2. Only users who accept cookies and pass verification can view the portfolio.
 * 3. If a user declines/exits, access to the portfolio is restricted.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'portfolio_cookie_consent';
  const COOKIE_NAME = 'portfolio_cookie_consent';

  // State
  let isCaptchaSolved = false;
  let currentCaptchaText = '';
  let activeChallengeType = 'visual'; // 'visual' | 'math'
  let mathAnswer = 0;
  let gateSettings = {
    cookie_gate_enabled: true,
    cookie_gate_title: 'Human Verification & Cookies',
    cookie_gate_message: 'To access this portfolio, please complete the human verification and accept our cookie policy.'
  };

  // Check existing consent
  function getStoredConsent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.status === 'accepted' && parsed.captchaSolved) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Error reading cookie consent from localStorage:', e);
    }

    // Check cookie fallback
    const match = document.cookie.match(new RegExp('(^|;\\s*)' + COOKIE_NAME + '=([^;]+)'));
    if (match && match[2] === 'accepted') {
      return { status: 'accepted', captchaSolved: true };
    }

    return null;
  }

  function setConsent(preferences = { essential: true, functional: true, analytics: true }) {
    const data = {
      status: 'accepted',
      captchaSolved: true,
      timestamp: Date.now(),
      preferences
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Could not save consent to localStorage:', e);
    }

    // Set cookie valid for 1 year
    const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `${COOKIE_NAME}=accepted; path=/; expires=${expires}; SameSite=Lax`;
    window.dispatchEvent(new Event('portfolio:consent-updated'));
  }

  function clearConsent() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    document.cookie = `${COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
    window.dispatchEvent(new Event('portfolio:consent-updated'));
  }

  // Generate random 5-char alphanumeric string excluding confusing chars
  function generateCaptchaText() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let text = '';
    for (let i = 0; i < 5; i++) {
      text += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return text;
  }

  // Render text on HTML5 Canvas with security noise, lines & wavy distortion
  function drawCaptchaCanvas(canvas, text) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(1, '#111827');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Random noise dots
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = `rgba(${Math.floor(Math.random() * 200 + 55)}, ${Math.floor(Math.random() * 200 + 55)}, 255, ${Math.random() * 0.4 + 0.1})`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 2 + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Random distorted lines
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(${Math.floor(Math.random() * 150 + 100)}, ${Math.floor(Math.random() * 150 + 100)}, 255, 0.4)`;
      ctx.lineWidth = Math.random() * 1.5 + 1;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width * 0.2, Math.random() * height);
      ctx.bezierCurveTo(
        Math.random() * width, Math.random() * height,
        Math.random() * width, Math.random() * height,
        width, Math.random() * height
      );
      ctx.stroke();
    }

    // Draw characters with distinct rotations & colors
    const charList = text.split('');
    const charSpacing = width / (charList.length + 1);

    charList.forEach((char, index) => {
      ctx.save();
      const x = charSpacing * (index + 1);
      const y = height / 2 + (Math.random() * 6 - 3);
      const angle = (Math.random() * 30 - 15) * (Math.PI / 180);

      ctx.translate(x, y);
      ctx.rotate(angle);

      // Color variation
      const colors = ['#818cf8', '#38bdf8', '#34d399', '#a78bfa', '#f472b6', '#38bdf8'];
      ctx.fillStyle = colors[index % colors.length];
      ctx.font = 'bold 24px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;

      ctx.fillText(char, 0, 0);
      ctx.restore();
    });
  }

  // Dynamic Math Question Generator
  function generateMathChallenge() {
    const num1 = Math.floor(Math.random() * 15) + 3;
    const num2 = Math.floor(Math.random() * 12) + 2;
    mathAnswer = num1 + num2;
    return `${num1} + ${num2} = ?`;
  }

  // Audio Speech Reader
  function speakCaptcha(text) {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const spoken = text.split('').join(' ');
    const utterance = new SpeechSynthesisUtterance(`Verification code: ${spoken}`);
    utterance.rate = 0.85;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  // Mount the Barrier UI
  function showBarrierModal(isManageMode = false) {
    // If modal already exists, remove it
    const existing = document.getElementById('cookieGateOverlay');
    if (existing) existing.remove();

    if (!isManageMode) {
      document.body.classList.add('cookie-gate-locked');
    }

    const overlay = document.createElement('div');
    overlay.id = 'cookieGateOverlay';
    overlay.className = 'cookie-gate-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'gateTitle');

    overlay.innerHTML = `
      <div class="cookie-gate-glow-1"></div>
      <div class="cookie-gate-glow-2"></div>
      
      <div class="cookie-gate-card" id="gateCard">
        <!-- Header -->
        <div class="cookie-gate-header">
          <div class="cookie-gate-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span>Security &amp; Privacy Gateway</span>
          </div>
          <span class="cookie-gate-drag-hint" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01"/></svg>
            <span>Drag to move</span>
          </span>
          ${isManageMode ? `<button id="btnCloseGate" type="button" class="cookie-gate-close" aria-label="Close preferences" title="Close preferences">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>` : ''}
        </div>

        <!-- Scrollable Body -->
        <div class="cookie-gate-body">
          <div class="cookie-gate-intro">
            <h2 class="cookie-gate-title" id="gateTitle">
              ${isManageMode ? 'Cookie &amp; Security Preferences' : escapeGateText(gateSettings.cookie_gate_title)}
            </h2>
            <p class="cookie-gate-subtitle">
              ${isManageMode
                ? 'Review and customize your active consent settings or revoke access at any time.'
                : escapeGateText(gateSettings.cookie_gate_message)}
            </p>
          </div>

          <!-- Section 1: CAPTCHA (Required for new visitors) -->
          <div id="captchaSection">
            <div class="gate-section-title">
              <span class="gate-step-number">1</span>
              <span>Human Verification (I am not a robot)</span>
            </div>

            <div class="captcha-box-wrapper ${isCaptchaSolved ? 'verified' : ''}" id="captchaBoxWrapper">
              
              <!-- Checkbox Card -->
              <div class="robot-checkbox-card ${isCaptchaSolved ? 'is-active' : ''}" id="robotCheckboxCard">
                <div class="robot-check-left">
                  <div class="robot-checkbox ${isCaptchaSolved ? 'checked' : ''}" id="robotCheckbox" tabindex="0" role="checkbox" aria-checked="${isCaptchaSolved}">
                    ${isCaptchaSolved ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
                  </div>
                  <span class="robot-check-label" id="robotCheckLabel">
                    ${isCaptchaSolved ? 'Verification passed: I am human' : 'I am not a robot'}
                  </span>
                </div>
                <div class="robot-badge-right">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <circle cx="12" cy="11" r="3"/>
                  </svg>
                  <span>Secured</span>
                </div>
              </div>

              <!-- Interactive Challenge Panel -->
              <div class="captcha-challenge-panel" id="captchaChallengePanel" style="${isCaptchaSolved ? 'display: none;' : 'display: block;'}">
                <div class="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span id="challengeInstructions">Enter the code shown in the security box below:</span>
                  <div class="flex gap-2">
                    <button type="button" id="btnToggleChallengeType" class="text-indigo-400 hover:text-indigo-300 underline text-[11px] font-medium transition-colors">
                      Switch to Math Challenge
                    </button>
                  </div>
                </div>

                <div class="captcha-canvas-row">
                  <div class="captcha-canvas-container" id="captchaCanvasContainer">
                    <canvas id="captchaCanvas" class="captcha-canvas" width="200" height="48"></canvas>
                    <div id="captchaMathDisplay" style="display: none;" class="font-mono text-xl font-bold text-indigo-400 tracking-wider py-1"></div>
                  </div>
                  <div class="captcha-actions-group">
                    <button type="button" id="btnRefreshCaptcha" class="captcha-icon-btn" title="Generate new code" aria-label="Refresh code">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                    </button>
                    <button type="button" id="btnAudioCaptcha" class="captcha-icon-btn" title="Read code aloud" aria-label="Audio captcha">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                    </button>
                  </div>
                </div>

                <div class="captcha-input-row">
                  <input type="text" id="captchaInput" class="captcha-text-input" placeholder="TYPE CODE HERE" maxlength="6" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
                  <button type="button" id="btnVerifyCaptcha" class="captcha-verify-btn">
                    <span>Verify</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </button>
                </div>

                <div id="captchaStatusMsg" class="captcha-status-msg"></div>
              </div>

            </div>
          </div>

          <!-- Section 2: Cookie Preferences -->
          <div id="cookieSection">
            <div class="gate-section-title">
              <span class="gate-step-number">2</span>
              <span>Accept Cookies Policy</span>
            </div>

            <div class="cookie-types-list">
              <!-- Essential Cookies (Always Active) -->
              <div class="cookie-type-item">
                <div class="cookie-type-header">
                  <div class="cookie-type-label-wrap">
                    <span class="cookie-type-name">Essential &amp; Security Cookies</span>
                    <span class="cookie-badge-req">Required</span>
                  </div>
                  <label class="cookie-toggle">
                    <input type="checkbox" id="chkCookieEssential" checked disabled>
                    <span class="cookie-toggle-slider"></span>
                  </label>
                </div>
                <p class="cookie-type-desc">
                  Required for user authentication sessions, human verification state, theme persistence, and CSRF protection.
                </p>
              </div>

              <!-- Functional / AI Assistant Cookies -->
              <div class="cookie-type-item">
                <div class="cookie-type-header">
                  <div class="cookie-type-label-wrap">
                    <span class="cookie-type-name">AI Assistant &amp; Chat History</span>
                  </div>
                  <label class="cookie-toggle">
                    <input type="checkbox" id="chkCookieFunctional" checked>
                    <span class="cookie-toggle-slider"></span>
                  </label>
                </div>
                <p class="cookie-type-desc">
                  Preserves persistent chat conversations, prompt memory, and drawer preferences when conversing with Ghanashyam's AI.
                </p>
              </div>

              <!-- Analytics Cookies -->
              <div class="cookie-type-item">
                <div class="cookie-type-header">
                  <div class="cookie-type-label-wrap">
                    <span class="cookie-type-name">Performance &amp; Analytics</span>
                  </div>
                  <label class="cookie-toggle">
                    <input type="checkbox" id="chkCookieAnalytics" checked>
                    <span class="cookie-toggle-slider"></span>
                  </label>
                </div>
                <p class="cookie-type-desc">
                  Provides anonymous visit counts, approximate visitor countries, and API latency metrics to improve the portfolio. Country analytics are recorded only while enabled.
                </p>
              </div>
            </div>
          </div>

        </div>

        <!-- Footer / Action Buttons -->
        <div class="cookie-gate-footer">
          <div class="cookie-gate-actions">
            <button type="button" id="btnGateAccept" class="btn-gate-accept" ${(!isManageMode && !isCaptchaSolved) ? 'disabled' : ''}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <span>${isManageMode ? 'Save Preferences' : 'Accept Cookies &amp; Enter Portfolio'}</span>
            </button>
            <button type="button" id="btnGateExit" class="btn-gate-exit">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>
              <span>${isManageMode ? 'Revoke &amp; Exit' : 'Decline &amp; Exit'}</span>
            </button>
          </div>
          <div class="gate-legal-notice">
            By proceeding, you agree to our 
            <a href="/privacy" id="linkGatePrivacy">Privacy Policy</a> and 
            <a href="/terms" id="linkGateTerms">Terms of Usage</a>.
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    enableGateCardDragging(overlay);

    // Initialize CAPTCHA components
    initCaptchaLogic(overlay, isManageMode);

    // Bind Cookie Accept & Exit Buttons
    bindActions(overlay, isManageMode);
  }

  function enableGateCardDragging(overlay) {
    const card = overlay.querySelector('#gateCard');
    const header = card?.querySelector('.cookie-gate-header');
    if (!card || !header) return;

    header.setAttribute('aria-label', 'Drag this panel to move it');
    header.setAttribute('title', 'Drag to move');
    let position = { x: 0, y: 0 };
    let drag = null;

    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button, a, input, select, textarea')) return;
      const rect = card.getBoundingClientRect();
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        baseLeft: rect.left - position.x,
        baseTop: rect.top - position.y,
        width: rect.width,
        height: rect.height
      };
      header.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    header.addEventListener('pointermove', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const maxX = Math.max(0, overlay.clientWidth - drag.width - drag.baseLeft);
      const maxY = Math.max(0, overlay.clientHeight - drag.height - drag.baseTop);
      position = {
        x: Math.max(-drag.baseLeft, Math.min(maxX, position.x + event.clientX - drag.startX)),
        y: Math.max(-drag.baseTop, Math.min(maxY, position.y + event.clientY - drag.startY))
      };
      drag.startX = event.clientX;
      drag.startY = event.clientY;
      card.style.translate = `${position.x}px ${position.y}px`;
    });

    const stopDragging = event => {
      if (drag?.pointerId === event.pointerId) drag = null;
    };
    header.addEventListener('pointerup', stopDragging);
    header.addEventListener('pointercancel', stopDragging);
  }

  // Captcha Logic setup
  function initCaptchaLogic(overlay, isManageMode) {
    const canvas = overlay.querySelector('#captchaCanvas');
    const mathDisplay = overlay.querySelector('#captchaMathDisplay');
    const input = overlay.querySelector('#captchaInput');
    const verifyBtn = overlay.querySelector('#btnVerifyCaptcha');
    const refreshBtn = overlay.querySelector('#btnRefreshCaptcha');
    const audioBtn = overlay.querySelector('#btnAudioCaptcha');
    const toggleTypeBtn = overlay.querySelector('#btnToggleChallengeType');
    const statusMsg = overlay.querySelector('#captchaStatusMsg');
    const robotCard = overlay.querySelector('#robotCheckboxCard');
    const robotBox = overlay.querySelector('#robotCheckbox');
    const robotLabel = overlay.querySelector('#robotCheckLabel');
    const acceptBtn = overlay.querySelector('#btnGateAccept');
    const wrapper = overlay.querySelector('#captchaBoxWrapper');
    const challengePanel = overlay.querySelector('#captchaChallengePanel');
    const instructions = overlay.querySelector('#challengeInstructions');

    // Fresh captcha generation
    function refreshCaptcha(shouldFocus = false) {
      if (activeChallengeType === 'visual') {
        currentCaptchaText = generateCaptchaText();
        canvas.style.display = 'block';
        mathDisplay.style.display = 'none';
        drawCaptchaCanvas(canvas, currentCaptchaText);
        instructions.textContent = 'Enter the 5-character code shown above:';
        input.placeholder = 'CODE (E.G. 7K2M)';
        input.value = '';
      } else {
        const mathText = generateMathChallenge();
        currentCaptchaText = String(mathAnswer);
        canvas.style.display = 'none';
        mathDisplay.style.display = 'block';
        mathDisplay.textContent = mathText;
        instructions.textContent = 'Solve the math problem and enter answer:';
        input.placeholder = 'ANSWER (E.G. 15)';
        input.value = '';
      }
      statusMsg.className = 'captcha-status-msg';
      statusMsg.style.display = 'none';
      if (shouldFocus) {
        input.focus();
      }
    }

    refreshCaptcha(false);

    // Refresh button
    refreshBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      refreshCaptcha(true);
    });

    // Audio button
    audioBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeChallengeType === 'visual') {
        speakCaptcha(currentCaptchaText);
      } else {
        speakCaptcha(`What is ${mathDisplay.textContent.replace('=', '').replace('?', '')}`);
      }
    });

    // Toggle challenge type
    toggleTypeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      activeChallengeType = activeChallengeType === 'visual' ? 'math' : 'visual';
      toggleTypeBtn.textContent = activeChallengeType === 'visual' ? 'Switch to Math Challenge' : 'Switch to Visual Code';
      refreshCaptcha(true);
    });

    // Verify submission
    function checkSolution() {
      const userVal = input.value.trim().toUpperCase();
      if (!userVal) {
        statusMsg.textContent = 'Please enter the verification code.';
        statusMsg.className = 'captcha-status-msg error';
        return;
      }

      if (userVal === currentCaptchaText) {
        // Solved successfully
        isCaptchaSolved = true;
        statusMsg.textContent = 'Verification successful! Human verified.';
        statusMsg.className = 'captcha-status-msg success';

        // Visually confirm verification state
        robotBox.classList.remove('spinning');
        robotBox.classList.add('checked');
        robotBox.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>';
        robotCard.classList.add('is-active');
        robotLabel.innerHTML = 'Verification passed: <strong style="color: #34d399;">I am human</strong>';
        wrapper.classList.add('verified');

        // Confirm step 1 visually
        const step1Badge = overlay.querySelector('#captchaSection .gate-step-number');
        if (step1Badge) {
          step1Badge.classList.add('checked');
          step1Badge.textContent = '✓';
        }

        // Smoothly collapse challenge panel without layout break
        challengePanel.classList.add('is-collapsed');
        setTimeout(() => {
          challengePanel.style.display = 'none';
        }, 400);

        // Enable Accept Cookies Button with gentle ready pulse
        acceptBtn.disabled = false;
        acceptBtn.classList.add('pulse-ready');
        acceptBtn.focus();
      } else {
        // Incorrect
        statusMsg.textContent = 'Incorrect verification code. Please try again.';
        statusMsg.className = 'captcha-status-msg error';
        input.value = '';
        input.classList.add('shake');
        setTimeout(() => input.classList.remove('shake'), 400);
        refreshCaptcha();
      }
    }

    verifyBtn.addEventListener('click', checkSolution);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        checkSolution();
      }
    });

    // Clicking Robot Checkbox Card
    robotCard.addEventListener('click', () => {
      if (!isCaptchaSolved) {
        challengePanel.classList.remove('is-collapsed');
        challengePanel.style.display = 'block';
        input.focus();
      }
    });
  }

  // Bind Actions (Accept & Exit)
  function bindActions(overlay, isManageMode) {
    const acceptBtn = overlay.querySelector('#btnGateAccept');
    const exitBtn = overlay.querySelector('#btnGateExit');
    const closeBtn = overlay.querySelector('#btnCloseGate');
    const privacyLink = overlay.querySelector('#linkGatePrivacy');
    const termsLink = overlay.querySelector('#linkGateTerms');

    // Accept Cookies and Enter
    acceptBtn.addEventListener('click', () => {
      if (!isCaptchaSolved && !isManageMode) {
        alert('Please complete the human verification (CAPTCHA) first.');
        return;
      }

      acceptBtn.classList.remove('pulse-ready');

      const functional = overlay.querySelector('#chkCookieFunctional')?.checked ?? true;
      const analytics = overlay.querySelector('#chkCookieAnalytics')?.checked ?? true;

      setConsent({
        essential: true,
        functional,
        analytics
      });

      // Smooth Close Animation
      overlay.classList.add('gate-closing');
      setTimeout(() => {
        overlay.remove();
        document.body.classList.remove('cookie-gate-locked');
        showPreferencesTrigger();
        if (!isManageMode) {
          showWelcomeGreeting();
        } else {
          showToast('✓ Preferences saved');
        }
      }, 350);
    });

    // Decline / Exit Portfolio
    exitBtn.addEventListener('click', () => {
      renderExitScreen(overlay);
    });

    closeBtn?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeGateOverlay(overlay);
    });

    // Modal quick preview for Privacy and Terms so user doesn't lose verification state
    if (privacyLink) {
      privacyLink.addEventListener('click', (e) => {
        e.preventDefault();
        openLegalPreview(overlay, 'privacy');
      });
    }

    if (termsLink) {
      termsLink.addEventListener('click', (e) => {
        e.preventDefault();
        openLegalPreview(overlay, 'terms');
      });
    }
  }

  function closeGateOverlay(overlay) {
    overlay.classList.add('gate-closing');
    document.body.classList.remove('cookie-gate-locked');
    window.setTimeout(() => overlay.remove(), 150);
  }

  // Render Exit Screen when user declines / exits
  function renderExitScreen(overlay) {
    clearConsent();
    const card = overlay.querySelector('#gateCard');
    if (!card) return;

    card.innerHTML = `
      <div class="cookie-gate-header">
        <div class="cookie-gate-badge">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>Security &amp; Privacy Gateway</span>
        </div>
      </div>
      <div class="cookie-gate-exit-screen">
        <div class="exit-icon-wrap">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        </div>
        <h2 class="exit-title">You Have Exited the Portfolio</h2>
        <p class="exit-desc">
          Ghanashyam Budhathoki’s portfolio platform requires accepting essential cookies and passing human verification to prevent automated scraping and safeguard our interactive AI services.
          <br><br>
          Since consent was declined, access to this website remains restricted.
        </p>
        <div class="exit-actions">
          <button type="button" id="btnReverify" class="btn-gate-accept" style="flex: initial; padding: 0.75rem 1.5rem;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            <span>Re-verify &amp; Enter Portfolio</span>
          </button>
          <a href="https://www.google.com" class="btn-gate-exit" style="flex: initial; padding: 0.75rem 1.5rem; text-decoration: none;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            <span>Leave Website</span>
          </a>
        </div>
      </div>
    `;

    const reverifyBtn = card.querySelector('#btnReverify');
    if (reverifyBtn) {
      reverifyBtn.addEventListener('click', () => {
        isCaptchaSolved = false;
        showBarrierModal(false);
      });
    }
  }

  // Legal Preview Modal inside the Gate
  async function openLegalPreview(overlay, slug) {
    const existing = document.querySelector('.gate-legal-modal-backdrop');
    if (existing) existing.remove();

    const isPrivacy = slug.includes('privacy');
    const title = isPrivacy ? 'Privacy Policy' : 'Terms of Usage';
    const preview = document.createElement('div');
    preview.className = 'gate-legal-modal-backdrop';
    preview.innerHTML = `
      <div class="gate-legal-modal-card">
        <div class="gate-legal-modal-header">
          <h3 class="font-bold text-white text-base flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            ${title}
          </h3>
          <button type="button" id="btnCloseLegalPreview" class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors" aria-label="Close document">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="gate-legal-modal-body" id="legalPreviewBody">
          <div class="text-center py-8 text-slate-500">Loading document...</div>
        </div>
      </div>
    `;

    document.body.appendChild(preview);

    preview.querySelector('#btnCloseLegalPreview').addEventListener('click', () => {
      preview.remove();
    });

    try {
      const pagePath = isPrivacy ? '/privacy' : '/terms';
      const response = await fetch(pagePath, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`The legal page could not be loaded (${response.status}).`);

      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const content = page.querySelector('#legal-content');
      if (!content || !content.querySelector('h2')) {
        throw new Error('The full legal document content is unavailable.');
      }
      preview.querySelector('#legalPreviewBody').innerHTML = content.innerHTML;
    } catch (error) {
      console.error('Could not load full legal document:', error);
      preview.querySelector('#legalPreviewBody').innerHTML = `
        <p>Could not load the full document. Please open the <a href="/${isPrivacy ? 'privacy' : 'terms'}" target="_blank" rel="noopener noreferrer" class="text-indigo-400 underline">complete ${title}</a>.</p>
      `;
    }
  }

  // Persistent Floating "Cookie Settings" Button
  function showPreferencesTrigger() {
    if (document.getElementById('btnCookiePreferences')) return;

    const chatPrivacyControl = document.getElementById('chatPrivacyControl');
    const trigger = document.createElement('button');
    trigger.id = 'btnCookiePreferences';
    trigger.className = chatPrivacyControl
      ? 'cookie-preferences-btn chat-cookie-preferences-btn'
      : 'cookie-preferences-btn';
    trigger.type = 'button';
    trigger.setAttribute('aria-label', 'Open cookie preferences');
    trigger.title = 'Cookie & Security Preferences';

    trigger.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 0 0 20"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="12" cy="15.5" r="2" fill="currentColor"/></svg>
      <span>Cookie Settings</span>
    `;

    trigger.addEventListener('click', () => {
      showBarrierModal(true);
    });

    (chatPrivacyControl || document.body).appendChild(trigger);
    if (chatPrivacyControl && !chatPrivacyControl.querySelector('a[href="/help"]')) {
      const helpLink = document.createElement('a');
      helpLink.href = '/help';
      helpLink.className = 'chat-website-help-link';
      helpLink.textContent = 'Website Help';
      chatPrivacyControl.appendChild(helpLink);
    }
  }

  const GREETING_SHOWN_KEY = 'portfolio_greeting_shown';

  // Display friendly welcome greeting for exactly 10 seconds
  function showWelcomeGreeting() {
    // Guard: only show once per session
    if (sessionStorage.getItem(GREETING_SHOWN_KEY)) {
      return;
    }

    // Remove any previous instance if exists
    const existing = document.getElementById('portfolioWelcomeGreeting');
    if (existing) existing.remove();

    const greeting = document.createElement('aside');
    greeting.id = 'portfolioWelcomeGreeting';
    greeting.className = 'portfolio-welcome-greeting';
    greeting.setAttribute('role', 'status');
    greeting.setAttribute('aria-live', 'polite');

    // Start invisible, animation will make it appear
    greeting.style.opacity = '0';

    greeting.innerHTML = `
      <div class="welcome-greeting-inner">
        <div class="welcome-greeting-icon" aria-hidden="true">👋</div>
        <div class="welcome-greeting-content">
          <div class="welcome-greeting-header">
            <h4 class="welcome-greeting-title">Welcome! 👋</h4>
            <button type="button" id="btnCloseWelcomeGreeting" class="welcome-greeting-close" aria-label="Dismiss greeting">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <p class="welcome-greeting-body">
            Glad to have you here. Thanks for stopping by and taking a moment to explore. Feel free to look around, discover what's available, and make yourself at home. I hope you enjoy the experience!
          </p>
        </div>
      </div>
      <div class="welcome-greeting-countdown" aria-hidden="true">
        <div class="welcome-greeting-progress"></div>
      </div>
    `;

    document.body.appendChild(greeting);

    // Mark as shown AFTER appending so the guard is only set once it actually displayed
    sessionStorage.setItem(GREETING_SHOWN_KEY, 'true');

    // Force browser paint then trigger animation
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        greeting.style.opacity = '';
        greeting.classList.add('greeting-visible');
      });
    });

    let isDismissed = false;
    let dismissTimer = null;
    let removeTimer = null;

    function dismissGreeting() {
      if (isDismissed) return;
      isDismissed = true;
      if (dismissTimer) clearTimeout(dismissTimer);
      if (removeTimer) clearTimeout(removeTimer);

      greeting.classList.add('greeting-dismissing');
      greeting.classList.remove('greeting-visible');
      setTimeout(() => {
        if (greeting.parentNode) greeting.remove();
      }, 450);
    }

    const closeBtn = greeting.querySelector('#btnCloseWelcomeGreeting');
    if (closeBtn) {
      closeBtn.addEventListener('click', dismissGreeting);
    }

    // Auto dismiss: fade-out starts at 9,200ms, fully gone by 9,650ms
    dismissTimer = setTimeout(() => {
      dismissGreeting();
    }, 9200);

    removeTimer = setTimeout(() => {
      if (greeting.parentNode) greeting.remove();
    }, 9700);
  }

  // Toast Notification
  function showToast(message) {
    const existing = document.getElementById('cookieToast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'cookieToast';
    toast.style.cssText = `
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      z-index: 99999;
      background: #0f172a;
      border: 1px solid #10b981;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.5), 0 0 15px rgba(16, 185, 129, 0.2);
      color: #f8fafc;
      padding: 0.65rem 1rem;
      border-radius: 0.75rem;
      font-size: 0.825rem;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s ease;
      font-family: inherit;
    `;
    toast.innerHTML = `<span>${message}</span>`;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // Ensure CSS is loaded even if link tag was missed
  function ensureStylesLoaded() {
    if (!document.querySelector('link[href*="cookie-gate.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/css/cookie-gate.css';
      document.head.appendChild(link);
    }
  }

  function ensureInstallPromptLoaded() {
    if (document.querySelector('script[src*="pwa-install.js"]')) return;
    const script = document.createElement('script');
    script.src = '/js/pwa-install.js';
    document.body.appendChild(script);
  }

  function escapeGateText(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Main Initialization
  async function init() {
    ensureStylesLoaded();
    ensureInstallPromptLoaded();

    try {
      const response = await fetch('/api/settings', { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Site banner settings could not be loaded (${response.status}).`);
      const result = await response.json();
      if (result.success && result.data) {
        gateSettings = { ...gateSettings, ...result.data };
      }
    } catch (error) {
      console.error('Could not load visitor banner settings:', error);
    }

    if (gateSettings.cookie_gate_enabled === false || gateSettings.cookie_gate_enabled === 0) {
      return;
    }
    const consent = getStoredConsent();
    const isLegalPage = window.location.pathname.includes('/privacy') || window.location.pathname.includes('/terms');

    if (consent) {
      isCaptchaSolved = true;
      showPreferencesTrigger();
    } else {
      if (isLegalPage) {
        // Do NOT lock the screen or block reading of the privacy policy and terms!
        // User is directly reading the policy without obstruction.
        showPreferencesTrigger();
        return;
      }
      // New user or unverified: display the barrier and block access immediately
      showBarrierModal(false);
    }

    // Expose global helper for footer button or admin/debug
    window.openCookiePreferences = () => showBarrierModal(true);
    window.resetCookieConsent = () => {
      clearConsent();
      isCaptchaSolved = false;
      showBarrierModal(false);
    };
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
