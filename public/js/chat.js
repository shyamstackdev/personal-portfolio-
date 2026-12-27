/**
 * AI Chat Client - ChatGPT-style conversation manager
 * Supports authenticated sessions & guest mode with frictionless auth prompt.
 * Robust modal visibility control, Markdown parsing, and code copy.
 */

(function () {
  'use strict';

  // --- State ---
  let currentUser = null;
  let conversations = [];
  let currentConversationId = null;
  let chatState = 'idle';
  let shouldAutoScroll = true;
  let targetConversationForAction = null;
  const CHAT_LANGUAGE_KEY = 'portfolio_chat_language';
  const CHAT_MODE_KEY = 'portfolio_chat_mode';
  const CHAT_SEARCH_KEY = 'portfolio_chat_web_search';
  const CHAT_ACTIONS = {
    summarize: 'Summarize the following clearly, preserving the key facts:',
    explain: 'Explain the following in plain language and include a simple example:',
    translate: 'Translate the following text. If it is English, translate it into Nepali; if it is Nepali, translate it into English. Preserve its meaning and formatting:',
    improve: 'Improve the clarity, grammar, and flow of the following text while keeping its meaning:',
    code: 'Find bugs in this code, explain them briefly, and return the complete corrected code:',
    enhance: 'Rewrite the following as a clear, specific, professional prompt. Return only the enhanced prompt:'
  };
  const SPEECH_LOCALES = {
    auto: () => navigator.language || 'en-US',
    en: 'en-US',
    ne: 'ne-NP',
    hi: 'hi-IN',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    ja: 'ja-JP',
    zh: 'zh-CN'
  };
  let currentLanguage = 'auto';
  let currentMode = 'portfolio';
  let webSearchEnabled = true;
  let selectedQuickAction = null;
  let selectedAttachment = null;
  let activeSpeechButton = null;

  // Guest session tracking
  // Key stored in localStorage — persists across refreshes, same tab or new tab
  const GUEST_COUNT_KEY = 'gst_ai_cnt';
  const GUEST_LIMIT = 3;

  function getGuestCount() {
    try { return parseInt(localStorage.getItem(GUEST_COUNT_KEY) || '0', 10) || 0; } catch { return 0; }
  }

  function incrementGuestCount() {
    try {
      const next = getGuestCount() + 1;
      localStorage.setItem(GUEST_COUNT_KEY, String(next));
      return next;
    } catch { return getGuestCount() + 1; }
  }

  function isGuestLimitReached() {
    return !currentUser && getGuestCount() >= GUEST_LIMIT;
  }

  // --- DOM Elements ---
  const mobileOverlay = document.getElementById('mobileOverlay');
  const chatSidebar = document.getElementById('chatSidebar');
  const btnToggleSidebar = document.getElementById('btnToggleSidebar');
  const btnNewChatSidebar = document.getElementById('btnNewChatSidebar');
  const btnNewChatHeader = document.getElementById('btnNewChatHeader');
  const conversationSearchInput = document.getElementById('conversationSearchInput');
  const conversationList = document.getElementById('conversationList');
  
  // User Profile
  const userProfileBadge = document.getElementById('userProfileBadge');
  const userActions = document.getElementById('userActions');
  const guestProfileBadge = document.getElementById('guestProfileBadge');
  const btnHeaderSignIn = document.getElementById('btnHeaderSignIn');
  const userAvatar = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  const userEmail = document.getElementById('userEmail');
  const btnLogout = document.getElementById('btnLogout');
  
  // Chat Area
  const currentConversationTitle = document.getElementById('currentConversationTitle');
  const btnRenameHeader = document.getElementById('btnRenameHeader');
  const btnPinHeader = document.getElementById('btnPinHeader');
  const chatMessages = document.getElementById('chatMessages');
  const welcomeState = document.getElementById('welcomeState');
  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const btnSendMessage = document.getElementById('btnSendMessage');
  const composerMenuToggle = document.getElementById('composerMenuToggle');
  const composerMenu = document.getElementById('composerMenu');
  const composerMenuClose = document.getElementById('composerMenuClose');
  const composerQuickActionsToggle = document.getElementById('composerQuickActionsToggle');
  const composerQuickActions = document.getElementById('composerQuickActions');
  const webSearchState = document.getElementById('webSearchState');
  const assistantMode = document.getElementById('assistantMode');
  const assistantModeHint = document.getElementById('assistantModeHint');
  const responseLanguage = document.getElementById('responseLanguage');
  const btnWebSearch = document.getElementById('btnWebSearch');
  const btnKnowledgeToggle = document.getElementById('btnKnowledgeToggle');
  const knowledgePanel = document.getElementById('knowledgePanel');
  const knowledgeDocumentList = document.getElementById('knowledgeDocumentList');
  const knowledgeFileInput = document.getElementById('knowledgeFileInput');
  const chatFileInput = document.getElementById('chatFileInput');
  const attachmentChip = document.getElementById('attachmentChip');
  const attachmentName = document.getElementById('attachmentName');
  const btnRemoveAttachment = document.getElementById('btnRemoveAttachment');
  
  // Modals
  const renameModal = document.getElementById('renameModal');
  const renameInput = document.getElementById('renameInput');
  const btnCancelRename = document.getElementById('btnCancelRename');
  const btnSaveRename = document.getElementById('btnSaveRename');
  
  const deleteModal = document.getElementById('deleteModal');
  const btnCancelDelete = document.getElementById('btnCancelDelete');
  const btnConfirmDelete = document.getElementById('btnConfirmDelete');

  const authPromptModal = document.getElementById('authPromptModal');
  const btnCancelAuthPrompt = document.getElementById('btnCancelAuthPrompt');

  const logoutModal = document.getElementById('logoutModal');
  const btnCancelLogout = document.getElementById('btnCancelLogout');
  const btnConfirmLogout = document.getElementById('btnConfirmLogout');

  const guestLimitModal = document.getElementById('guestLimitModal');
  const btnDismissGuestLimit = document.getElementById('btnDismissGuestLimit');

  // --- Init ---
  document.addEventListener('DOMContentLoaded', () => {
    // Force close all modals on initial boot
    closeAllModals();
    initAuth();
    initEventListeners();
    initComposerMenu();
    initAutoResize();
    initChatPreferences();
    initAssistantTools();
    initKnowledgeTools();
    initViewportSizing();
    updateChatControls();
    // Update guest counter indicator if applicable
    updateGuestCounter();
  });

  function updateChatControls() {
    if (!btnSendMessage) return;
    const busy = chatState === 'sending' || chatState === 'ai_typing';
    const empty = !messageInput || !messageInput.value.trim();
    btnSendMessage.disabled = busy || empty || isGuestLimitReached();
    btnSendMessage.setAttribute('aria-busy', String(busy));
    if (btnWebSearch) btnWebSearch.disabled = busy;
  }

  let composerMenuCloseTimer = null;

  function positionComposerMenu() {
    if (!composerMenu || composerMenu.hidden || !composerMenuToggle) return;

    const trigger = composerMenuToggle.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const menuWidth = Math.min(420, viewportWidth - 24);
    const left = Math.max(12, Math.min(trigger.left, viewportWidth - menuWidth - 12));
    const spaceAbove = Math.max(0, trigger.top - 20);
    const spaceBelow = Math.max(0, viewportHeight - trigger.bottom - 20);
    const placeAbove = spaceAbove >= 300 || spaceAbove >= spaceBelow;
    const availableHeight = placeAbove ? spaceAbove : spaceBelow;

    composerMenu.dataset.placement = placeAbove ? 'top' : 'bottom';
    composerMenu.style.left = `${left}px`;
    composerMenu.style.top = placeAbove ? 'auto' : `${trigger.bottom + 10}px`;
    composerMenu.style.bottom = placeAbove ? `${viewportHeight - trigger.top + 10}px` : 'auto';
    composerMenu.style.setProperty('--composer-menu-max-height', `${Math.max(0, Math.min(availableHeight, viewportHeight - 24))}px`);
  }

  function openComposerMenu() {
    if (!composerMenu || !composerMenuToggle) return;
    window.clearTimeout(composerMenuCloseTimer);
    composerMenu.hidden = false;
    composerMenuToggle.setAttribute('aria-expanded', 'true');
    positionComposerMenu();
    window.requestAnimationFrame(() => {
      if (!composerMenu.hidden && composerMenuToggle.getAttribute('aria-expanded') === 'true') {
        composerMenu.classList.add('is-open');
      }
    });
  }

  function closeComposerMenu() {
    if (!composerMenu || !composerMenuToggle || composerMenu.hidden) return;
    composerMenu.classList.remove('is-open');
    composerMenuToggle.setAttribute('aria-expanded', 'false');
    window.clearTimeout(composerMenuCloseTimer);
    composerMenuCloseTimer = window.setTimeout(() => {
      composerMenu.hidden = true;
    }, 180);
  }

  function initComposerMenu() {
    composerMenuToggle?.addEventListener('click', () => {
      if (composerMenu?.hidden) openComposerMenu();
      else closeComposerMenu();
    });
    composerMenuClose?.addEventListener('click', closeComposerMenu);
    composerQuickActionsToggle?.addEventListener('click', () => {
      const expanded = composerQuickActionsToggle.getAttribute('aria-expanded') !== 'true';
      composerQuickActionsToggle.setAttribute('aria-expanded', String(expanded));
      if (composerQuickActions) composerQuickActions.hidden = !expanded;
    });
    document.addEventListener('pointerdown', event => {
      if (!composerMenu || composerMenu.hidden) return;
      const target = event.target;
      if (target instanceof Node && !composerMenu.contains(target) && !composerMenuToggle?.contains(target)) {
        closeComposerMenu();
      }
    });
    document.addEventListener('keydown', event => {
      if (!composerMenu || event.key !== 'Escape' || composerMenu.hidden) return;
      closeComposerMenu();
      composerMenuToggle?.focus();
    });
    window.addEventListener('resize', positionComposerMenu);
    window.addEventListener('scroll', positionComposerMenu, true);
  }

  function setChatState(state) {
    chatState = state;
    updateChatControls();
  }

  function initViewportSizing() {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const updateHeight = () => {
      document.documentElement.style.setProperty('--chat-viewport-height', `${viewport.height}px`);
    };
    updateHeight();
    viewport.addEventListener('resize', updateHeight);
    viewport.addEventListener('scroll', updateHeight);
  }

  function updateGuestCounter() {
    // If user is authenticated, no counter needed
    if (currentUser) return;
    const count = getGuestCount();
    const remaining = Math.max(0, GUEST_LIMIT - count);
    // Update placeholder to hint at limit
    if (messageInput && remaining <= 2) {
      messageInput.placeholder = remaining === 0
        ? 'Ask AI...'
        : `Ask AI... (${remaining} free message${remaining === 1 ? '' : 's'} remaining)`;
    }
  }

  // --- Authentication ---
  async function initAuth() {
    const token = localStorage.getItem('user_token');
    
    if (!token) {
      setGuestMode();
      return;
    }

    try {
      const res = await fetch('/api/user/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!res.ok) {
        localStorage.removeItem('user_token');
        localStorage.removeItem('user_info');
        setGuestMode();
        return;
      }

      const data = await res.json();
      if (!data.user) {
        setGuestMode();
        return;
      }

      currentUser = data.user;
      renderUserProfile(currentUser);
      await loadUserPreferences();
      
      // Load conversations for authenticated user
      await loadConversations();
      await loadKnowledgeDocuments();

      // Check URL parameters for conversation ID
      const params = new URLSearchParams(window.location.search);
      const convParam = params.get('c');
      if (convParam && conversations.some(c => c.id === convParam)) {
        selectConversation(convParam);
      } else if (conversations.length > 0) {
        selectConversation(conversations[0].id);
      } else {
        showEmptyState();
      }

      // Check if there was a pending prompt typed before signing in
      const pendingPrompt = sessionStorage.getItem('pending_chat_prompt');
      if (pendingPrompt) {
        sessionStorage.removeItem('pending_chat_prompt');
        setTimeout(() => sendMessage(pendingPrompt), 300);
      }

    } catch (err) {
      console.warn('Auth verification failed, continuing in guest mode:', err.message);
      setGuestMode();
    }
  }

  function setGuestMode() {
    currentUser = null;
    
    // Toggle sidebar elements
    userProfileBadge?.classList.add('hidden');
    userActions?.classList.add('hidden');
    guestProfileBadge?.classList.remove('hidden');
    guestProfileBadge?.classList.add('flex');
    btnHeaderSignIn?.classList.remove('hidden');

    const count = getGuestCount();
    const remaining = Math.max(0, GUEST_LIMIT - count);

    // Guest conversation sidebar
    if (conversationList) {
      conversationList.innerHTML = `
        <div class="p-5 text-center text-xs text-slate-500 space-y-3">
          <div class="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
            <i class="fa-solid fa-robot text-sm"></i>
          </div>
          <div>
            <h4 class="font-bold text-slate-200 text-xs">Guest Mode</h4>
            <p class="text-[11px] text-slate-400 mt-1 leading-relaxed guest-remaining-count">
              ${remaining > 0
                ? `You have <strong class="text-indigo-300">${remaining} free message${remaining === 1 ? '' : 's'}</strong> remaining.<br>Sign in to unlock unlimited access.`
                : 'You have used all 3 free messages.<br>Sign in for unlimited access.'}
            </p>
          </div>
          <a href="/auth?next=/chat" class="inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition-all">
            Sign In / Register
          </a>
        </div>
      `;
    }

    showEmptyState();
    updateGuestCounter();
    updateChatControls();

    // If the limit was already reached when entering guest mode, show the modal
    if (count >= GUEST_LIMIT) {
      // Small delay to let the UI render first
      setTimeout(() => openModal(guestLimitModal), 400);
    }

    // If there was a pending prompt typed, restore it in textarea
    const pendingPrompt = sessionStorage.getItem('pending_chat_prompt');
    if (pendingPrompt && messageInput) {
      sessionStorage.removeItem('pending_chat_prompt');
      messageInput.value = pendingPrompt;
      if (btnSendMessage) btnSendMessage.disabled = false;
    }
  }

  function renderUserProfile(user) {
    if (!user) return;
    updateChatControls();
    
    userProfileBadge?.classList.remove('hidden');
    userActions?.classList.remove('hidden');
    guestProfileBadge?.classList.add('hidden');
    btnHeaderSignIn?.classList.add('hidden');

    const initials = (user.name || user.email || 'U')
      .split(' ')
      .map(n => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    if (userAvatar) userAvatar.textContent = initials;
    if (userName) userName.textContent = user.name || 'User';
    if (userEmail) userEmail.textContent = user.email || '';
  }

  function handleLogout() {
    // Show confirmation/reminder modal instead of immediately logging out
    openModal(logoutModal);
  }

  async function performLogout() {
    closeModal(logoutModal);
    try {
      await fetch('/api/user/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) {
      console.error('Logout error:', e);
    }
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_info');
    currentConversationId = null;
    conversations = [];
    setGuestMode();
  }

  // --- Conversations Management ---
  async function loadConversations(query = '') {
    if (!currentUser) return;

    try {
      const token = localStorage.getItem('user_token');
      const url = query ? `/api/user/conversations?q=${encodeURIComponent(query)}` : '/api/user/conversations';
      const res = await fetch(url, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to fetch conversations');
      const data = await res.json();
      conversations = data.conversations || (data.data && data.data.conversations) || [];
      renderConversationList(conversations);
    } catch (err) {
      console.error('Error loading conversations:', err);
      if (conversationList) {
        conversationList.innerHTML = `<div class="p-4 text-center text-xs text-rose-400">Failed to load history</div>`;
      }
    }
  }

  function renderConversationList(list) {
    if (!conversationList) return;
    
    if (list.length === 0) {
      conversationList.innerHTML = `
        <div class="p-6 text-center text-xs text-slate-500">
          <i class="fa-regular fa-message mb-2 text-base block text-slate-600"></i>
          No conversations yet. Start a new chat below!
        </div>
      `;
      updatePinHeaderButton();
      return;
    }

    conversationList.innerHTML = list.map(c => `
      <div class="conversation-item ${c.id === currentConversationId ? 'active' : ''} ${c.is_pinned ? 'pinned' : ''}" data-id="${c.id}" role="listitem">
        <i class="fa-regular fa-message mr-2 text-xs flex-shrink-0 opacity-70"></i>
        <span class="conversation-title-text" title="${escapeHtml(c.title)}">${escapeHtml(c.title)}</span>
        <div class="conversation-actions">
          <button class="conv-action-btn btn-pin-conv ${c.is_pinned ? 'is-pinned' : ''}" data-id="${c.id}" aria-pressed="${Boolean(c.is_pinned)}" title="${c.is_pinned ? 'Unpin conversation' : 'Pin important conversation'}" type="button">
            <i class="fa-solid fa-thumbtack"></i>
          </button>
          <button class="conv-action-btn btn-rename-conv" data-id="${c.id}" title="Rename conversation" type="button">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="conv-action-btn delete btn-delete-conv" data-id="${c.id}" title="Delete conversation" type="button">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>
    `).join('');

    // Attach click events
    conversationList.querySelectorAll('.conversation-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.conv-action-btn')) return;
        const id = item.dataset.id;
        selectConversation(id);
      });
    });

    conversationList.querySelectorAll('.btn-rename-conv').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openRenameModal(btn.dataset.id);
      });
    });

    conversationList.querySelectorAll('.btn-pin-conv').forEach(btn => {
      btn.addEventListener('click', event => {
        event.stopPropagation();
        togglePinnedConversation(btn.dataset.id);
      });
    });

    conversationList.querySelectorAll('.btn-delete-conv').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDeleteModal(btn.dataset.id);
      });
    });
    updatePinHeaderButton();
  }

  function updatePinHeaderButton() {
    if (!btnPinHeader) return;
    const conversation = conversations.find(item => String(item.id) === String(currentConversationId));
    btnPinHeader.classList.toggle('hidden', !currentUser || !conversation);
    const pinned = Boolean(conversation?.is_pinned);
    btnPinHeader.setAttribute('aria-pressed', String(pinned));
    btnPinHeader.setAttribute('aria-label', pinned ? 'Unpin conversation' : 'Pin conversation');
    btnPinHeader.title = pinned ? 'Unpin conversation' : 'Pin important conversation';
    btnPinHeader.classList.toggle('is-pinned', pinned);
  }

  async function togglePinnedConversation(id) {
    const conversation = conversations.find(item => String(item.id) === String(id));
    if (!conversation) return;
    const pinned = !Boolean(conversation.is_pinned);
    try {
      const token = localStorage.getItem('user_token');
      const response = await fetch(`/api/user/conversations/${id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ is_pinned: pinned })
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || `Conversation could not be updated (${response.status}).`);
      conversation.is_pinned = pinned;
      conversations.sort((left, right) =>
        Number(Boolean(right.is_pinned)) - Number(Boolean(left.is_pinned)) ||
        new Date(right.last_message_at || 0) - new Date(left.last_message_at || 0)
      );
      renderConversationList(conversations);
      updatePinHeaderButton();
    } catch (error) {
      console.error('Conversation pin could not be updated:', error);
      showAssistantNotice(error.message, true);
    }
  }

  async function createNewConversation(initialMessage = null) {
    if (!currentUser) {
      // Guests can start a new chat (without saving it)
      showEmptyState();
      if (initialMessage) sendMessage(initialMessage);
      return;
    }

    try {
      const token = localStorage.getItem('user_token');
      const res = await fetch('/api/user/conversations', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ title: 'New Conversation' })
      });

      if (!res.ok) throw new Error('Failed to create conversation');
      const data = await res.json();
      const newConv = data.conversation || data.data;

      conversations.unshift(newConv);
      renderConversationList(conversations);
      selectConversation(newConv.id);

      if (initialMessage) {
        sendMessage(initialMessage);
      }
    } catch (err) {
      console.error('Error creating conversation:', err);
      alert('Could not start a new conversation. Please try again.');
    }
  }

  async function selectConversation(id) {
    if (!id) return;
    currentConversationId = id;

    // Update active class in list
    if (conversationList) {
      conversationList.querySelectorAll('.conversation-item').forEach(el => {
        el.classList.toggle('active', el.dataset.id === id);
      });
    }

    // Update URL param without page reload
    const url = new URL(window.location);
    url.searchParams.set('c', id);
    window.history.replaceState({}, '', url);

    // Update header title
    const current = conversations.find(c => String(c.id) === String(id));
    if (current && currentConversationTitle) {
      currentConversationTitle.textContent = current.title;
      if (btnRenameHeader) btnRenameHeader.classList.remove('hidden');
    }
    updatePinHeaderButton();

    // Close mobile sidebar if open
    closeMobileSidebar();

    // Fetch and display messages
    await loadConversationMessages(id);
  }

  async function loadConversationMessages(id) {
    if (!chatMessages) return;

    chatMessages.innerHTML = `
      <div class="flex items-center justify-center h-full text-slate-500 text-sm">
        <i class="fa-solid fa-circle-notch fa-spin mr-2 text-indigo-400"></i> Loading messages...
      </div>
    `;

    try {
      const token = localStorage.getItem('user_token');
      const res = await fetch(`/api/user/conversations/${id}`, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to load conversation details');
      const data = await res.json();
      const messages = data.messages || (data.data && data.data.messages) || [];

      if (messages.length === 0) {
        showEmptyState();
      } else {
        renderMessages(messages);
      }

    } catch (err) {
      console.error('Error fetching messages:', err);
      chatMessages.innerHTML = `
        <div class="p-6 text-center text-sm text-rose-400">
          <p>Failed to load messages for this conversation.</p>
          <button id="btnRetryLoad" class="mt-3 px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-white hover:bg-slate-700">Retry</button>
        </div>
      `;
      document.getElementById('btnRetryLoad')?.addEventListener('click', () => loadConversationMessages(id));
    }
  }

  function showEmptyState() {
    if (!chatMessages) return;
    chatMessages.innerHTML = '';
    if (welcomeState) {
      chatMessages.appendChild(welcomeState);
      welcomeState.style.display = 'flex';
    }
    if (currentConversationTitle && !currentConversationId) {
      currentConversationTitle.textContent = 'New Conversation';
      if (btnRenameHeader) btnRenameHeader.classList.add('hidden');
    }
    updatePinHeaderButton();
  }

  function renderMessages(messages) {
    if (!chatMessages) return;
    chatMessages.innerHTML = '';

    messages.forEach(msg => {
      appendMessageToDOM(msg.role, msg.content, msg.created_at);
    });

    scrollToBottomSmooth();
  }

  function appendMessageToDOM(role, content, timestamp, options = {}) {
    const isUser = role === 'user';
    const row = document.createElement('div');
    row.className = `message-row ${isUser ? 'user' : 'assistant'}`;

    const formattedTime = formatTime(timestamp);
    const userInitials = currentUser ? (currentUser.name || 'U').charAt(0).toUpperCase() : 'U';

    if (isUser) {
      row.innerHTML = `
        <div class="message-content-wrapper">
          <div class="message-bubble">${escapeHtml(content).replace(/\n/g, '<br>')}</div>
          <span class="message-time">${formattedTime}</span>
        </div>
        <div class="message-avatar user-av">${userInitials}</div>
      `;
    } else {
      const parsedMarkdown = parseMarkdown(content);
      row.innerHTML = `
        <div class="message-avatar bot"><i class="fa-solid fa-robot"></i></div>
        <div class="message-content-wrapper">
          <div class="message-bubble">${parsedMarkdown}</div>
          <span class="message-time">${formattedTime}</span>
        </div>
      `;
      const wrapper = row.querySelector('.message-content-wrapper');
      const time = row.querySelector('.message-time');
      if (wrapper && time) {
        appendAssistantTools(wrapper, time, {
          sources: options.sources || [],
          question: options.question || '',
          showFollowUps: Boolean(options.showFollowUps),
          answer: content
        });
      }
    }

    chatMessages.appendChild(row);
    attachCopyCodeListeners(row);
  }

  function showTypingIndicator() {
    const row = document.createElement('div');
    row.id = 'typingIndicatorRow';
    row.className = 'message-row assistant';
    row.innerHTML = `
      <div class="message-avatar bot"><i class="fa-solid fa-robot"></i></div>
      <div class="message-content-wrapper">
        <div class="message-bubble">
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>
    `;
    chatMessages.appendChild(row);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicatorRow');
    if (indicator) indicator.remove();
  }

  function createStreamingMessage() {
    const row = document.createElement('div');
    row.className = 'message-row assistant';
    row.innerHTML = `
      <div class="message-avatar bot"><i class="fa-solid fa-robot text-xs"></i></div>
      <div class="message-content-wrapper">
        <div class="message-bubble stream-bubble" role="status" aria-live="polite">
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
        <span class="message-time stream-time"></span>
      </div>
    `;
    chatMessages.appendChild(row);
    return {
      row,
      wrapper: row.querySelector('.message-content-wrapper'),
      bubble: row.querySelector('.stream-bubble'),
      time: row.querySelector('.stream-time')
    };
  }

  function safeHttpUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, window.location.origin);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }

  function createAssistantLink(label, href, icon, className) {
    const safeUrl = safeHttpUrl(href);
    if (!safeUrl) return null;
    const link = document.createElement('a');
    link.className = className;
    link.href = safeUrl;
    link.textContent = label;
    if (icon) {
      const iconElement = document.createElement('i');
      iconElement.className = icon;
      iconElement.setAttribute('aria-hidden', 'true');
      link.prepend(iconElement);
    }
    if (new URL(safeUrl).origin !== window.location.origin) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    return link;
  }

  function followUpQuestions(question, sources) {
    const categories = new Set((sources || []).map(source => source.category));
    const normalizedQuestion = (question || '').toLowerCase();
    if (categories.has('projects') || /\b(project|app|application|built)\b/.test(normalizedQuestion)) {
      return [
        'What technologies were used?',
        'What problem does this project solve?',
        'Show me another project'
      ];
    }
    if (categories.has('services') || /\b(service|hire|work|price|cost)\b/.test(normalizedQuestion)) {
      return [
        'How can I discuss a project?',
        'What services are available?',
        'Show me related projects'
      ];
    }
    if (categories.has('skills') || /\b(skill|technology|tech stack|experience)\b/.test(normalizedQuestion)) {
      return [
        'Which projects use these skills?',
        'What services can these skills help with?',
        'How can I get in touch?'
      ];
    }
    return [
      'Tell me about a related project',
      'What services are available?',
      'How can I get in touch?'
    ];
  }

  function appendAssistantTools(wrapper, time, { sources = [], question = '', showFollowUps = false, answer = '' } = {}) {
    const tools = document.createElement('div');
    tools.className = 'assistant-tools';
    tools.setAttribute('aria-label', 'Assistant actions');

    if (!answer.startsWith('![') && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
      const speakButton = document.createElement('button');
      speakButton.className = 'assistant-tool-button';
      speakButton.type = 'button';
      speakButton.setAttribute('aria-label', 'Listen to this answer');
      speakButton.innerHTML = '<i class="fa-solid fa-volume-high" aria-hidden="true"></i><span>Listen</span>';
      speakButton.addEventListener('click', () => speakAnswer(answer, speakButton));
      tools.appendChild(speakButton);
    }

    const displayedSources = (Array.isArray(sources) ? sources : []).slice(0, 4);
    if (displayedSources.length) {
      const sourceContainer = document.createElement('div');
      sourceContainer.className = 'assistant-sources';
      const label = document.createElement('span');
      label.className = 'assistant-sources-label';
      label.textContent = 'Sources';
      sourceContainer.appendChild(label);
      displayedSources.forEach(source => {
        const safeUrl = safeHttpUrl(source?.url);
        if (safeUrl) {
          const link = createAssistantLink(
            source.title || 'Open source',
            safeUrl,
            'fa-solid fa-arrow-up-right-from-square',
            'assistant-tool-link'
          );
          if (link) sourceContainer.appendChild(link);
        } else if (source?.title) {
          const name = document.createElement('span');
          name.className = 'assistant-source-name';
          name.textContent = source.title;
          sourceContainer.appendChild(name);
        }
      });
      if (sourceContainer.childElementCount > 1) wrapper.insertBefore(sourceContainer, time);
    }

    const projectsLink = createAssistantLink(
      'Explore projects',
      '/projects.html',
      'fa-solid fa-code-branch',
      'assistant-tool-link'
    );
    const contactLink = createAssistantLink(
      'Contact Ghanashyam',
      '/contact.html',
      'fa-regular fa-paper-plane',
      'assistant-tool-link'
    );
    if (projectsLink) tools.appendChild(projectsLink);
    if (contactLink) tools.appendChild(contactLink);
    if (question && answer) {
      const improveButton = document.createElement('button');
      improveButton.className = 'assistant-tool-button';
      improveButton.type = 'button';
      improveButton.setAttribute('aria-label', 'Regenerate a better answer');
      improveButton.innerHTML = '<i class="fa-solid fa-arrows-rotate" aria-hidden="true"></i><span>Regenerate better</span>';
      improveButton.addEventListener('click', () => {
        setQuickAction(null);
        sendMessage(
          `Review your previous answer to my question and produce a more accurate, clear, and complete version. ` +
          `Original question: ${question.slice(0, 900)}\nPrevious answer: ${answer.slice(0, 2000)}`
        );
      });
      tools.appendChild(improveButton);
    }
    wrapper.insertBefore(tools, time);

    if (showFollowUps) {
      const followUps = document.createElement('div');
      followUps.className = 'assistant-follow-ups';
      followUps.setAttribute('aria-label', 'Suggested follow-up questions');
      followUpQuestions(question, sources).forEach(prompt => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'assistant-follow-up';
        button.textContent = prompt;
        button.addEventListener('click', () => sendMessage(prompt));
        followUps.appendChild(button);
      });
      wrapper.insertBefore(followUps, time);
    }
  }

  function currentSpeechLocale() {
    const locale = SPEECH_LOCALES[currentLanguage] || SPEECH_LOCALES.auto;
    return typeof locale === 'function' ? locale() : locale;
  }

  function speakAnswer(answer, button) {
    if (!answer || !('speechSynthesis' in window)) return;
    if (window.speechSynthesis.speaking && activeSpeechButton === button) {
      window.speechSynthesis.cancel();
      activeSpeechButton = null;
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('span').textContent = 'Listen';
      return;
    }

    window.speechSynthesis.cancel();
    if (activeSpeechButton) {
      activeSpeechButton.setAttribute('aria-pressed', 'false');
      activeSpeechButton.querySelector('span').textContent = 'Listen';
    }
    const utterance = new window.SpeechSynthesisUtterance(answer);
    utterance.lang = currentSpeechLocale();
    activeSpeechButton = button;
    button.setAttribute('aria-pressed', 'true');
    button.querySelector('span').textContent = 'Stop';
    utterance.onend = utterance.onerror = () => {
      if (activeSpeechButton !== button) return;
      activeSpeechButton = null;
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('span').textContent = 'Listen';
    };
    window.speechSynthesis.speak(utterance);
  }

  function initChatPreferences() {
    const storedLanguage = (() => {
      try { return localStorage.getItem(CHAT_LANGUAGE_KEY); } catch { return null; }
    })();
    if (storedLanguage && Object.hasOwn(SPEECH_LOCALES, storedLanguage)) {
      currentLanguage = storedLanguage;
    }
    if (responseLanguage) responseLanguage.value = currentLanguage;

    const storedMode = (() => {
      try { return localStorage.getItem(CHAT_MODE_KEY); } catch { return null; }
    })();
    if (['portfolio', 'recruiter', 'study'].includes(storedMode)) currentMode = storedMode;
    const storedWebSearch = (() => {
      try { return localStorage.getItem(CHAT_SEARCH_KEY); } catch { return null; }
    })();
    webSearchEnabled = storedWebSearch !== 'false';
    if (assistantMode) assistantMode.value = currentMode;
    updateAssistantModeHint();
    updateWebSearchButton();

    responseLanguage?.addEventListener('change', () => {
      currentLanguage = responseLanguage.value;
      try { localStorage.setItem(CHAT_LANGUAGE_KEY, currentLanguage); } catch { /* preference is optional */ }
      persistAssistantPreferences();
    });

    assistantMode?.addEventListener('change', () => {
      currentMode = ['portfolio', 'recruiter', 'study'].includes(assistantMode.value) ? assistantMode.value : 'portfolio';
      try { localStorage.setItem(CHAT_MODE_KEY, currentMode); } catch { /* preference is optional */ }
      updateAssistantModeHint();
      persistAssistantPreferences();
    });
  }

  async function loadUserPreferences() {
    try {
      const token = localStorage.getItem('user_token');
      const response = await fetch('/api/user/assistant/preferences', {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' },
        credentials: 'include'
      });
      if (!response.ok) throw new Error(`Preferences could not be loaded (${response.status}).`);
      const result = await response.json();
      const preferences = result.data || {};
      if (Object.hasOwn(SPEECH_LOCALES, preferences.response_language)) {
        currentLanguage = preferences.response_language;
        if (responseLanguage) responseLanguage.value = currentLanguage;
      }
      if (['portfolio', 'recruiter', 'study'].includes(preferences.assistant_mode)) {
        currentMode = preferences.assistant_mode;
        if (assistantMode) assistantMode.value = currentMode;
      }
      if (typeof preferences.web_search_enabled === 'boolean' || preferences.web_search_enabled === 0 || preferences.web_search_enabled === 1) {
        webSearchEnabled = Boolean(preferences.web_search_enabled);
      }
      try {
        localStorage.setItem(CHAT_LANGUAGE_KEY, currentLanguage);
        localStorage.setItem(CHAT_MODE_KEY, currentMode);
        localStorage.setItem(CHAT_SEARCH_KEY, String(webSearchEnabled));
      } catch { /* Local preferences are a fallback when offline. */ }
      updateAssistantModeHint();
      updateWebSearchButton();
    } catch (error) {
      console.error('Could not sync assistant preferences:', error);
    }
  }

  async function persistAssistantPreferences() {
    if (!currentUser) return;
    try {
      const token = localStorage.getItem('user_token');
      const response = await fetch('/api/user/assistant/preferences', {
        method: 'PUT',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          response_language: currentLanguage,
          assistant_mode: currentMode,
          web_search_enabled: webSearchEnabled
        })
      });
      if (!response.ok) throw new Error(`Preferences could not be saved (${response.status}).`);
    } catch (error) {
      console.error('Could not save assistant preferences:', error);
      if (assistantModeHint) assistantModeHint.textContent = 'Your preference could not be saved to your account. It is still saved on this device.';
    }
  }

  function updateWebSearchButton() {
    if (!btnWebSearch) return;
    btnWebSearch.setAttribute('aria-pressed', String(webSearchEnabled));
    btnWebSearch.setAttribute('aria-label', `Web search is ${webSearchEnabled ? 'on' : 'off'}`);
    btnWebSearch.title = `Web search ${webSearchEnabled ? 'on' : 'off'}`;
    btnWebSearch.classList.toggle('is-active', webSearchEnabled);
    if (webSearchState) webSearchState.textContent = webSearchEnabled ? 'On' : 'Off';
  }

  function updateAssistantModeHint() {
    if (!assistantModeHint) return;
    assistantModeHint.textContent = currentMode === 'recruiter'
      ? 'Recruiter Copilot: evidence-based CVs, cover letters, and interview preparation.'
      : currentMode === 'study'
        ? 'Study Mode: clear explanations, worked examples, and optional self-check quizzes.'
        : 'Ask about the portfolio, search the web, or use a quick action to transform text.';
  }

  function setQuickAction(action) {
    selectedQuickAction = Object.hasOwn(CHAT_ACTIONS, action) ? action : null;
    document.querySelectorAll('.quick-action').forEach(button => {
      const selected = button.dataset.action === selectedQuickAction;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    if (messageInput && selectedQuickAction) {
      messageInput.placeholder = `${selectedQuickAction === 'code' ? 'Paste code to fix…' : `Type text to ${selectedQuickAction}…`}`;
    } else {
      updateComposerPlaceholder();
    }
  }

  function updateComposerPlaceholder() {
    if (messageInput) messageInput.placeholder = 'Ask AI...';
  }

  function applyQuickAction(message) {
    if (!selectedQuickAction) return message;
    const transformed = `${CHAT_ACTIONS[selectedQuickAction]}\n\n${message}`;
    setQuickAction(null);
    return transformed.slice(0, 4000);
  }

  function showAssistantNotice(message, isError = false) {
    if (!assistantModeHint) return;
    assistantModeHint.textContent = message;
    assistantModeHint.classList.toggle('notice-error', isError);
  }

  function initAssistantTools() {
    document.querySelectorAll('.quick-action').forEach(button => {
      button.addEventListener('click', () => {
        const action = button.dataset.action;
        if (selectedQuickAction === action) {
          setQuickAction(null);
          closeComposerMenu();
          return;
        }
        setQuickAction(action);
        closeComposerMenu();
        if (messageInput?.value.trim()) sendMessage();
        else messageInput?.focus();
      });
    });
    btnWebSearch?.addEventListener('click', () => {
      webSearchEnabled = !webSearchEnabled;
      try { localStorage.setItem(CHAT_SEARCH_KEY, String(webSearchEnabled)); } catch { /* Account preference still syncs. */ }
      updateWebSearchButton();
      persistAssistantPreferences();
    });
    chatFileInput?.addEventListener('change', () => {
      const file = chatFileInput.files?.[0];
      if (file) uploadChatFile(file);
      chatFileInput.value = '';
      closeComposerMenu();
    });
    btnRemoveAttachment?.addEventListener('click', clearSelectedAttachment);
    btnKnowledgeToggle?.addEventListener('click', () => {
      closeComposerMenu();
      const open = knowledgePanel?.classList.toggle('hidden') === false;
      btnKnowledgeToggle.setAttribute('aria-expanded', String(open));
      if (open) loadKnowledgeDocuments();
    });
  }

  function initKnowledgeTools() {
    knowledgeFileInput?.addEventListener('change', () => {
      const file = knowledgeFileInput.files?.[0];
      if (file) uploadKnowledgeDocument(file);
      knowledgeFileInput.value = '';
    });
  }

  async function uploadUserFile(file, endpoint) {
    const token = localStorage.getItem('user_token');
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Authorization': token ? `Bearer ${token}` : '' },
      credentials: 'include',
      body: formData
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.message || `Upload failed (${response.status}).`);
    return result;
  }

  async function deleteUploadedImage(imageId) {
    const token = localStorage.getItem('user_token');
    const response = await fetch(`/api/user/assistant/images/${encodeURIComponent(imageId)}`, {
      method: 'DELETE',
      headers: { Authorization: token ? 'B' + 'earer ' + token : '' },
      credentials: 'include'
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.message || `Image removal failed (${response.status}).`);
  }

  async function clearSelectedAttachment() {
    const attachment = selectedAttachment;
    selectedAttachment = null;
    attachmentChip?.classList.add('hidden');
    if (attachmentName) attachmentName.textContent = '';
    if (attachment?.imageId) {
      try {
        await deleteUploadedImage(attachment.imageId);
      } catch (error) {
        console.error('Private image removal failed:', error);
        showAssistantNotice(error.message, true);
      }
    }
  }

  async function uploadChatFile(file) {
    if (!currentUser) {
      openAuthPromptModal();
      return;
    }
    const isImage = file.type.startsWith('image/');
    showAssistantNotice(`Uploading ${file.name}…`);
    try {
      const result = await uploadUserFile(
        file,
        isImage ? '/api/user/assistant/images' : '/api/user/assistant/documents'
      );
      const previousAttachment = selectedAttachment;
      let cleanupError = null;
      selectedAttachment = isImage
        ? { imageId: result.imageId, name: result.fileName }
        : { documentId: result.document?.id, name: result.document?.file_name };
      if (!selectedAttachment.imageId && !selectedAttachment.documentId) throw new Error('The upload did not return a usable attachment.');
      if (previousAttachment?.imageId) {
        try {
          await deleteUploadedImage(previousAttachment.imageId);
        } catch (error) {
          console.error('Previous private image cleanup failed:', error);
          cleanupError = error;
        }
      }
      if (attachmentName) attachmentName.textContent = selectedAttachment.name;
      attachmentChip?.classList.remove('hidden');
      const uploadNotice = isImage
        ? 'Image attached. Ask a question to understand what is in it.'
        : 'Document attached and added to your private Personal Knowledge.';
      showAssistantNotice(cleanupError
        ? `${uploadNotice} Previous image cleanup failed: ${cleanupError.message}`
        : uploadNotice, Boolean(cleanupError));
      if (!isImage) loadKnowledgeDocuments();
    } catch (error) {
      console.error('Chat attachment upload failed:', error);
      showAssistantNotice(error.message, true);
    }
  }

  async function uploadKnowledgeDocument(file) {
    if (!currentUser) {
      openAuthPromptModal();
      return;
    }
    showAssistantNotice(`Adding ${file.name} to Personal Knowledge…`);
    try {
      await uploadUserFile(file, '/api/user/assistant/documents');
      await loadKnowledgeDocuments();
      showAssistantNotice(`${file.name} is now available in your private Personal Knowledge.`);
    } catch (error) {
      console.error('Personal knowledge upload failed:', error);
      showAssistantNotice(error.message, true);
    }
  }

  async function loadKnowledgeDocuments() {
    if (!currentUser || !knowledgeDocumentList) {
      if (knowledgeDocumentList) knowledgeDocumentList.textContent = 'Sign in to manage your personal documents.';
      return;
    }
    try {
      const token = localStorage.getItem('user_token');
      const response = await fetch('/api/user/assistant/documents', {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' },
        credentials: 'include'
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || `Knowledge could not be loaded (${response.status}).`);
      knowledgeDocumentList.replaceChildren();
      if (!result.documents?.length) {
        knowledgeDocumentList.textContent = 'No documents yet. Add a PDF, DOCX, or XLSX to give the assistant personal context.';
        return;
      }
      result.documents.forEach(item => {
        const row = window.document.createElement('div');
        row.className = 'knowledge-document';
        const name = window.document.createElement('span');
        name.textContent = item.file_name;
        const remove = window.document.createElement('button');
        remove.type = 'button';
        remove.className = 'knowledge-remove-button';
        remove.title = 'Remove document';
        remove.setAttribute('aria-label', `Remove ${item.file_name}`);
        remove.innerHTML = '<i class="fa-solid fa-trash-can" aria-hidden="true"></i>';
        remove.addEventListener('click', () => deleteKnowledgeDocument(item.id));
        row.append(name, remove);
        knowledgeDocumentList.appendChild(row);
      });
    } catch (error) {
      console.error('Personal knowledge could not be loaded:', error);
      knowledgeDocumentList.textContent = error.message;
    }
  }

  async function deleteKnowledgeDocument(id) {
    try {
      const token = localStorage.getItem('user_token');
      const response = await fetch(`/api/user/assistant/documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': token ? `Bearer ${token}` : '' },
        credentials: 'include'
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || `Document could not be deleted (${response.status}).`);
      if (selectedAttachment?.documentId === id) {
        await clearSelectedAttachment();
      }
      await loadKnowledgeDocuments();
      showAssistantNotice('Document removed from your Personal Knowledge.');
    } catch (error) {
      console.error('Personal knowledge document could not be deleted:', error);
      showAssistantNotice(error.message, true);
    }
  }

  function recordGuestSuccess() {
    const newCount = incrementGuestCount();
    updateGuestCounter();
    const remaining = Math.max(0, GUEST_LIMIT - newCount);
    const countEl = conversationList?.querySelector('.guest-remaining-count');
    if (countEl) {
      countEl.innerHTML = remaining > 0
        ? `You have <strong class="text-indigo-300">${remaining} free message${remaining === 1 ? '' : 's'}</strong> remaining.<br>Sign in to unlock unlimited access.`
        : 'You have used all 3 free messages.<br>Sign in for unlimited access.';
    }
    if (newCount >= GUEST_LIMIT) setTimeout(() => openModal(guestLimitModal), 800);
  }

  async function ensureConversation(controller, title) {
    if (currentConversationId) return;
    const token = localStorage.getItem('user_token');
    const response = await fetch('/api/user/conversations', {
      method: 'POST',
      headers: { 'Authorization': token ? 'Bearer ' + token : '', 'Content-Type': 'application/json' },
      credentials: 'include',
      signal: controller.signal,
      body: JSON.stringify({ title: title.slice(0, 40) })
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.message || `Could not create a conversation (${response.status}).`);
    }
    const data = await response.json();
    const conversation = data.conversation || data.data;
    if (!conversation?.id) throw new Error('The conversation could not be created. Please try again.');
    currentConversationId = conversation.id;
    conversations.unshift(conversation);
    renderConversationList(conversations);
  }

  function showStreamError(bubble, time, error) {
    const message = error?.name === 'AbortError'
      ? 'The request timed out or was interrupted. Please try again.'
      : error?.message || 'The AI could not respond. Please try again.';
    if (bubble) {
      bubble.classList.add('message-error');
      bubble.innerHTML = `<p>${escapeHtml(message)}</p>`;
      bubble.removeAttribute('aria-live');
      bubble.setAttribute('role', 'alert');
    }
    if (time) time.textContent = formatTime(new Date().toISOString());
    scrollToBottom();
  }

  async function consumeEventStream(response, onDelta, onComplete, onStatus = () => {}) {
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.message || `The request failed (${response.status}).`);
    }
    if (!response.body?.getReader) {
      throw new Error('The server did not provide a readable response stream.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let completed = false;

    const processFrame = frame => {
      const lines = frame.split(/\r?\n/);
      const eventType = lines.find(line => line.startsWith('event:'))?.slice(6).trim();
      const data = lines
        .filter(line => line.startsWith('data:'))
        .map(line => line.slice(5).trim())
        .filter(Boolean);
      for (const raw of data) {
        let event;
        try {
          event = JSON.parse(raw);
        } catch {
          continue;
        }
        if (eventType === 'error' || event.error) {
          throw new Error(event.message || 'The AI request failed.');
        }
        if (eventType === 'status' && typeof event.message === 'string') onStatus(event.message);
        if (typeof event.delta === 'string' && event.delta) onDelta(event.delta);
        if (event.aiMessage || event.done) {
          onComplete(event);
          completed = true;
          return;
        }
      }
    };

    while (!completed) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() || '';
      for (const frame of frames) {
        processFrame(frame);
        if (completed) break;
      }
    }

    buffer += decoder.decode();
    if (!completed && buffer.trim()) processFrame(buffer);
    if (!completed) throw new Error('The response stream ended before the AI finished replying.');
  }

  function prepareMessage(message) {
    setChatState('sending');
    if (messageInput) {
      messageInput.value = '';
      messageInput.style.height = 'auto';
    }
    if (welcomeState && welcomeState.parentNode === chatMessages) {
      chatMessages.removeChild(welcomeState);
    }
    appendMessageToDOM('user', message, new Date().toISOString());
    scrollToBottom(true);
    const stream = createStreamingMessage();
    scrollToBottom(true);
    return stream;
  }

  function createRequestController(timeoutMs = 60000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    return { controller, timeout };
  }

  async function sendMessage(text) {
    const rawMessage = (text || (messageInput ? messageInput.value : '') || '').trim();
    if (!rawMessage || chatState === 'sending' || chatState === 'ai_typing') return;
    const message = applyQuickAction(rawMessage);
    const attachment = selectedAttachment ? { ...selectedAttachment } : null;

    if (!currentUser) {
      if (attachment) {
        openAuthPromptModal();
        return;
      }
      if (isGuestLimitReached()) {
        openModal(guestLimitModal);
        return;
      }
      await sendGuestMessage(message);
      return;
    }

    const stream = prepareMessage(message);
    const { controller, timeout } = createRequestController();
    let accumulated = '';

    try {
      await ensureConversation(controller, message);

      setChatState('ai_typing');
      const token = localStorage.getItem('user_token');
      const response = await fetch(`/api/user/conversations/${currentConversationId}/messages/stream`, {
        method: 'POST',
        headers: { 'Authorization': token ? `Bearer ${token}` : '', 'Content-Type': 'application/json' },
        credentials: 'include',
        signal: controller.signal,
        body: JSON.stringify({
          message,
          language: currentLanguage,
          mode: currentMode,
          web_search_enabled: webSearchEnabled,
          documentId: attachment?.documentId,
          imageId: attachment?.imageId
        })
      });

      await consumeEventStream(response, delta => {
        accumulated += delta;
        if (stream.bubble) {
          stream.bubble.innerHTML = parseMarkdown(accumulated);
          attachCopyCodeListeners(stream.row);
        }
        scrollToBottom();
      }, event => {
        const content = event.aiMessage?.content || accumulated;
        if (stream.bubble) {
          stream.bubble.innerHTML = parseMarkdown(content);
          attachCopyCodeListeners(stream.row);
        }
        if (stream.time) {
          stream.time.textContent = formatTime(event.aiMessage?.created_at || new Date().toISOString());
        }
        if (stream.wrapper && stream.time) {
          appendAssistantTools(stream.wrapper, stream.time, {
            sources: event.sources || [],
            question: message,
            showFollowUps: true,
            answer: event.aiMessage?.content || accumulated
          });
        }
        if (event.conversation?.title) {
          if (currentConversationTitle) currentConversationTitle.textContent = event.conversation.title;
          const conversation = conversations.find(item => item.id === currentConversationId);
          if (conversation) {
            conversation.title = event.conversation.title;
            renderConversationList(conversations);
          }
        }
        scrollToBottom();
      });

      selectedAttachment = null;
      attachmentChip?.classList.add('hidden');
      setChatState('success');
    } catch (error) {
      console.error('Authenticated chat request failed:', error);
      setChatState('error');
      showStreamError(stream.bubble, stream.time, error);
    } finally {
      clearTimeout(timeout);
      setChatState('idle');
    }
  }

  let guestHistory = [];

  async function sendGuestMessage(message) {
    if (chatState === 'sending' || chatState === 'ai_typing') return;
    const stream = prepareMessage(message);
    const { controller, timeout } = createRequestController();
    let accumulated = '';
    let finalAnswer = '';
    let succeeded = false;

    try {
      setChatState('ai_typing');
      const response = await fetch('/api/guest/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message,
          history: guestHistory,
          language: currentLanguage,
          mode: currentMode,
          web_search_enabled: webSearchEnabled
        })
      });

      await consumeEventStream(response, delta => {
        accumulated += delta;
        if (stream.bubble) {
          stream.bubble.innerHTML = parseMarkdown(accumulated);
          attachCopyCodeListeners(stream.row);
        }
        scrollToBottom();
      }, event => {
        finalAnswer = event.answer || accumulated;
        if (!finalAnswer.trim()) throw new Error('The AI returned an empty response. Please try again.');
        if (stream.bubble) {
          stream.bubble.innerHTML = parseMarkdown(finalAnswer);
          attachCopyCodeListeners(stream.row);
        }
        if (stream.time) stream.time.textContent = formatTime(new Date().toISOString());
        if (stream.wrapper && stream.time) {
          appendAssistantTools(stream.wrapper, stream.time, {
            sources: event.sources || [],
            question: message,
            showFollowUps: true,
            answer: finalAnswer
          });
        }
        scrollToBottom();
      });

      guestHistory.push({ role: 'user', content: message });
      guestHistory.push({ role: 'assistant', content: finalAnswer });
      if (guestHistory.length > 6) guestHistory = guestHistory.slice(-6);
      succeeded = true;
      setChatState('success');
    } catch (error) {
      console.error('Guest chat request failed:', error);
      setChatState('error');
      showStreamError(stream.bubble, stream.time, error);
    } finally {
      clearTimeout(timeout);
      if (succeeded) {
        recordGuestSuccess();
      }
      setChatState('idle');
    }
  }


  // --- Robust Modal Management ---
  function openModal(modal) {
    if (!modal) return;
    modal.style.display = 'flex';
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.style.display = 'none';
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  }

  function closeAllModals() {
    closeModal(renameModal);
    closeModal(deleteModal);
    closeModal(authPromptModal);
    closeModal(logoutModal);
    closeModal(guestLimitModal);
  }

  function openAuthPromptModal() {
    openModal(authPromptModal);
  }

  function openRenameModal(id) {
    targetConversationForAction = id;
    const conv = conversations.find(c => c.id === id);
    if (!conv) return;
    
    if (renameInput) renameInput.value = conv.title;
    openModal(renameModal);
    if (renameInput) setTimeout(() => renameInput.focus(), 50);
  }

  function closeRenameModal() {
    targetConversationForAction = null;
    closeModal(renameModal);
  }

  async function handleSaveRename() {
    const newTitle = renameInput ? renameInput.value.trim() : '';
    if (!newTitle || !targetConversationForAction) return;

    try {
      const token = localStorage.getItem('user_token');
      const res = await fetch(`/api/user/conversations/${targetConversationForAction}`, {
        method: 'PATCH',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ title: newTitle })
      });

      if (!res.ok) throw new Error('Failed to rename conversation');

      const conv = conversations.find(c => c.id === targetConversationForAction);
      if (conv) conv.title = newTitle;
      
      if (currentConversationId === targetConversationForAction && currentConversationTitle) {
        currentConversationTitle.textContent = newTitle;
      }

      renderConversationList(conversations);
      closeRenameModal();
    } catch (err) {
      console.error('Rename error:', err);
      alert('Could not update conversation title.');
    }
  }

  function openDeleteModal(id) {
    targetConversationForAction = id;
    openModal(deleteModal);
  }

  function closeDeleteModal() {
    targetConversationForAction = null;
    closeModal(deleteModal);
  }

  async function handleConfirmDelete() {
    if (!targetConversationForAction) return;
    const deletingId = targetConversationForAction;

    try {
      const token = localStorage.getItem('user_token');
      const res = await fetch(`/api/user/conversations/${deletingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to delete conversation');

      conversations = conversations.filter(c => c.id !== deletingId);
      renderConversationList(conversations);
      closeDeleteModal();

      if (currentConversationId === deletingId) {
        if (conversations.length > 0) {
          selectConversation(conversations[0].id);
        } else {
          currentConversationId = null;
          showEmptyState();
        }
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('Could not delete conversation.');
    }
  }

  // --- Auto-resize Textarea & Events ---
  function initAutoResize() {
    if (!messageInput) return;

    messageInput.addEventListener('input', () => {
      messageInput.style.height = 'auto';
      const newHeight = Math.min(messageInput.scrollHeight, 180);
      messageInput.style.height = `${newHeight}px`;
      updateChatControls();
    });

    messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    chatMessages?.addEventListener('scroll', () => {
      const distanceFromBottom = chatMessages.scrollHeight - chatMessages.scrollTop - chatMessages.clientHeight;
      shouldAutoScroll = distanceFromBottom <= 120;
    }, { passive: true });
  }

  function initEventListeners() {
    // New Chat buttons
    btnNewChatSidebar?.addEventListener('click', () => createNewConversation());
    btnNewChatHeader?.addEventListener('click', () => createNewConversation());

    // Rename current header button
    btnRenameHeader?.addEventListener('click', () => {
      if (currentConversationId) openRenameModal(currentConversationId);
    });
    btnPinHeader?.addEventListener('click', () => {
      if (currentConversationId) togglePinnedConversation(currentConversationId);
    });

    // Form submit
    chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      sendMessage();
    });

    // Search input (debounced)
    let searchTimeout;
    conversationSearchInput?.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      const query = e.target.value.trim();
      searchTimeout = setTimeout(() => {
        loadConversations(query);
      }, 250);
    });

    // Mobile sidebar toggle
    btnToggleSidebar?.addEventListener('click', toggleMobileSidebar);
    mobileOverlay?.addEventListener('click', closeMobileSidebar);

    // Logout — opens confirmation modal
    btnLogout?.addEventListener('click', handleLogout);

    // Logout Modal events
    btnCancelLogout?.addEventListener('click', () => closeModal(logoutModal));
    btnConfirmLogout?.addEventListener('click', performLogout);
    logoutModal?.addEventListener('click', (e) => {
      if (e.target === logoutModal) closeModal(logoutModal);
    });

    // Prompt Chips in Welcome State — guests CAN use chips (count applies)
    document.querySelectorAll('.prompt-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const prompt = chip.dataset.prompt;
        if (prompt) {
          if (chip.dataset.action === 'study') {
            if (assistantMode) assistantMode.value = 'study';
            currentMode = 'study';
            updateAssistantModeHint();
            persistAssistantPreferences();
          }
          setQuickAction(null);
          sendMessage(prompt); // sendMessage handles guest limit check internally
        }
      });
    });

    // Guest Limit Modal events
    btnDismissGuestLimit?.addEventListener('click', () => closeModal(guestLimitModal));
    guestLimitModal?.addEventListener('click', (e) => {
      if (e.target === guestLimitModal) closeModal(guestLimitModal);
    });

    // Rename Modal events
    btnCancelRename?.addEventListener('click', closeRenameModal);
    btnSaveRename?.addEventListener('click', handleSaveRename);
    renameInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSaveRename();
      if (e.key === 'Escape') closeRenameModal();
    });

    // Delete Modal events
    btnCancelDelete?.addEventListener('click', closeDeleteModal);
    btnConfirmDelete?.addEventListener('click', handleConfirmDelete);

    // Auth Prompt Modal events
    btnCancelAuthPrompt?.addEventListener('click', () => closeModal(authPromptModal));

    // Backdrop clicks to close modals
    [renameModal, deleteModal, authPromptModal].forEach(modal => {
      modal?.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeModal(modal);
        }
      });
    });
    // (logoutModal backdrop handled separately above)
  }

  function toggleMobileSidebar() {
    if (chatSidebar) chatSidebar.classList.toggle('open');
    if (mobileOverlay) mobileOverlay.classList.toggle('active');
  }

  function closeMobileSidebar() {
    if (chatSidebar) chatSidebar.classList.remove('open');
    if (mobileOverlay) mobileOverlay.classList.remove('active');
  }

  function scrollToBottom(force = false) {
    if (!chatMessages) return;
    if (!force && !shouldAutoScroll) return;
    chatMessages.scrollTop = chatMessages.scrollHeight;
    shouldAutoScroll = true;
  }

  function scrollToBottomSmooth() {
    if (!chatMessages) return;
    chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: 'smooth' });
  }

  // --- Copy Code to Clipboard ---
  function attachCopyCodeListeners(container) {
    container.querySelectorAll('.copy-code-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const codeElement = btn.closest('.code-block-wrapper')?.querySelector('code');
        if (!codeElement) return;

        try {
          await navigator.clipboard.writeText(codeElement.textContent);
          btn.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i> Copied!';
          setTimeout(() => {
            btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
          }, 2000);
        } catch (e) {
          console.error('Failed to copy code:', e);
        }
      });
    });
  }

  // --- Utilities & Markdown Parser ---
  function formatTime(isoString) {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Lightweight Markdown Parser tailored for AI conversation bubbles
   */
  function parseMarkdown(rawText) {
    if (!rawText) return '';

    let text = rawText;

    // Code blocks with syntax header
    text = text.replace(/```([a-zA-Z0-9_\-#+.]*)\n([\s\S]*?)```/g, (match, lang, code) => {
      const language = lang.trim() || 'code';
      const escapedCode = escapeHtml(code.trimEnd());
      return `
        <div class="code-block-wrapper">
          <div class="code-header">
            <span>${language}</span>
            <button class="copy-code-btn" type="button"><i class="fa-regular fa-copy"></i> Copy</button>
          </div>
          <pre><code>${escapedCode}</code></pre>
        </div>
      `;
    });

    // Escape anything not already in a code block placeholder
    const parts = text.split(/(<div class="code-block-wrapper">[\s\S]*?<\/div>)/g);
    text = parts.map(part => {
      if (part.startsWith('<div class="code-block-wrapper">')) {
        return part;
      }
      
      let p = escapeHtml(part);

      // Inline code
      p = p.replace(/`([^`]+)`/g, '<code>$1</code>');

      // Headings
      p = p.replace(/^### (.*$)/gim, '<h3>$1</h3>');
      p = p.replace(/^## (.*$)/gim, '<h2>$1</h2>');
      p = p.replace(/^# (.*$)/gim, '<h1>$1</h1>');

      // Bold & Italic
      p = p.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      p = p.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      p = p.replace(/~~([^~]+)~~/g, '<del>$1</del>');

      // Blockquotes
      p = p.replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>');

      // Links
      p = p.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

      // Unordered list items
      p = p.replace(/^\s*[-*]\s+(.*)$/gim, '<li>$1</li>');
      // Wrap consecutive <li> in <ul>
      p = p.replace(/(<li>.*<\/li>(\s*<li>.*<\/li>)*)/gim, '<ul>$1</ul>');

      // Paragraphs & Linebreaks
      p = p.replace(/\n{2,}/g, '</p><p>');
      p = p.replace(/\n/g, '<br>');

      return `<p>${p}</p>`;
    }).join('');

    // Clean up empty paragraphs
    text = text.replace(/<p>\s*<\/p>/g, '');
    return text;
  }

})();
