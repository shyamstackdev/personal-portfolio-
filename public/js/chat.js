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
  let isSending = false;
  let targetConversationForAction = null;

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
  const chatMessages = document.getElementById('chatMessages');
  const welcomeState = document.getElementById('welcomeState');
  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const btnSendMessage = document.getElementById('btnSendMessage');
  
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

  // --- Init ---
  document.addEventListener('DOMContentLoaded', () => {
    // Force close all modals on initial boot
    closeAllModals();
    initAuth();
    initEventListeners();
    initAutoResize();
  });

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
      
      // Load conversations for authenticated user
      await loadConversations();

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

    // Guest conversation sidebar note
    if (conversationList) {
      conversationList.innerHTML = `
        <div class="p-6 text-center text-xs text-slate-500 space-y-3">
          <div class="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20 shadow-md shadow-indigo-500/10">
            <i class="fa-solid fa-lock text-sm"></i>
          </div>
          <div>
            <h4 class="font-bold text-slate-200 text-xs">Chat History</h4>
            <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Sign in to save and sync your conversations with Ghanashyam's AI.
            </p>
          </div>
          <a href="/auth?next=/chat" class="inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition-all">
            Sign In / Register
          </a>
        </div>
      `;
    }

    showEmptyState();

    // If there was a pending prompt typed, restore it in textarea
    const pendingPrompt = sessionStorage.getItem('pending_chat_prompt');
    if (pendingPrompt && messageInput) {
      messageInput.value = pendingPrompt;
      btnSendMessage.disabled = false;
    }
  }

  function renderUserProfile(user) {
    if (!user) return;
    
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
      return;
    }

    conversationList.innerHTML = list.map(c => `
      <div class="conversation-item ${c.id === currentConversationId ? 'active' : ''}" data-id="${c.id}" role="listitem">
        <i class="fa-regular fa-message mr-2 text-xs flex-shrink-0 opacity-70"></i>
        <span class="conversation-title-text" title="${escapeHtml(c.title)}">${escapeHtml(c.title)}</span>
        <div class="conversation-actions">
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

    conversationList.querySelectorAll('.btn-delete-conv').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDeleteModal(btn.dataset.id);
      });
    });
  }

  async function createNewConversation(initialMessage = null) {
    if (!currentUser) {
      if (initialMessage) {
        sessionStorage.setItem('pending_chat_prompt', initialMessage);
      }
      openAuthPromptModal();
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
    const current = conversations.find(c => c.id === id);
    if (current && currentConversationTitle) {
      currentConversationTitle.textContent = current.title;
      if (btnRenameHeader) btnRenameHeader.classList.remove('hidden');
    }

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
  }

  function renderMessages(messages) {
    if (!chatMessages) return;
    chatMessages.innerHTML = '';

    messages.forEach(msg => {
      appendMessageToDOM(msg.role, msg.content, msg.created_at);
    });

    scrollToBottom();
  }

  function appendMessageToDOM(role, content, timestamp) {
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

  // --- Sending Message (Streaming SSE) ---
  async function sendMessage(text) {
    const message = (text || messageInput.value || '').trim();
    if (!message || isSending) return;

    // IF NOT AUTHENTICATED: prompt user to sign in / register!
    if (!currentUser) {
      sessionStorage.setItem('pending_chat_prompt', message);
      openAuthPromptModal();
      return;
    }

    // Reset input
    if (messageInput) {
      messageInput.value = '';
      messageInput.style.height = 'auto';
      btnSendMessage.disabled = true;
    }

    // Hide welcome state if visible
    if (welcomeState && welcomeState.parentNode === chatMessages) {
      chatMessages.removeChild(welcomeState);
    }

    // If no active conversation, create one first
    if (!currentConversationId) {
      try {
        const token = localStorage.getItem('user_token');
        const res = await fetch('/api/user/conversations', {
          method: 'POST',
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({ title: message.slice(0, 40) })
        });
        const data = await res.json();
        const newConv = data.conversation || data.data;
        currentConversationId = newConv.id;
        conversations.unshift(newConv);
        renderConversationList(conversations);
      } catch (e) {
        console.error('Error initiating conversation:', e);
      }
    }

    // Render user message immediately
    appendMessageToDOM('user', message, new Date().toISOString());
    scrollToBottom();

    isSending = true;

    // Create AI bubble immediately (empty) — user sees it right away
    const streamRow = document.createElement('div');
    streamRow.className = 'message-row assistant';
    streamRow.id = 'streamingRow';
    streamRow.innerHTML = `
      <div class="message-avatar bot"><i class="fa-solid fa-robot text-xs"></i></div>
      <div class="message-content-wrapper">
        <div class="message-bubble" id="streamingBubble">
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
        <span class="message-time" id="streamingTime"></span>
      </div>
    `;
    chatMessages.appendChild(streamRow);
    scrollToBottom();

    const token = localStorage.getItem('user_token');
    const bubbleEl = document.getElementById('streamingBubble');
    let accumulated = '';
    let firstChunk = true;

    try {
      const response = await fetch(`/api/user/conversations/${currentConversationId}/messages/stream`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ message })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to get AI response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep incomplete last line

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const raw = trimmed.slice(5).trim();
          if (!raw) continue;

          try {
            const parsed = JSON.parse(raw);

            // event: chunk — new token arrived
            if (parsed.delta !== undefined) {
              if (firstChunk) {
                firstChunk = false;
                if (bubbleEl) bubbleEl.innerHTML = ''; // clear typing dots
              }
              accumulated += parsed.delta;
              // Live render markdown as chunks arrive
              if (bubbleEl) {
                bubbleEl.innerHTML = parseMarkdown(accumulated);
                attachCopyCodeListeners(streamRow);
              }
              scrollToBottom();
            }

            // event: done — final metadata
            if (parsed.aiMessage) {
              const finalBubble = document.getElementById('streamingBubble');
              const timeEl = document.getElementById('streamingTime');
              if (finalBubble) {
                finalBubble.innerHTML = parseMarkdown(parsed.aiMessage.content || accumulated);
                attachCopyCodeListeners(streamRow);
              }
              if (timeEl) timeEl.textContent = formatTime(parsed.aiMessage.created_at || new Date().toISOString());
              streamRow.id = '';

              // Update conversation title if changed
              if (parsed.conversation?.title) {
                if (currentConversationTitle) currentConversationTitle.textContent = parsed.conversation.title;
                const convInList = conversations.find(c => c.id === currentConversationId);
                if (convInList) {
                  convInList.title = parsed.conversation.title;
                  renderConversationList(conversations);
                }
              }
              scrollToBottom();
            }

            // event: error
            if (parsed.message && !parsed.aiMessage && !parsed.delta) {
              throw new Error(parsed.message);
            }

          } catch (parseErr) {
            // Ignore JSON parse errors on partial chunks
          }
        }
      }

    } catch (err) {
      console.error('Stream send message error:', err);
      // Remove the streaming bubble and show error
      document.getElementById('streamingRow')?.remove();

      const errRow = document.createElement('div');
      errRow.className = 'message-row assistant';
      errRow.innerHTML = `
        <div class="message-avatar bot" style="background:#ef4444;"><i class="fa-solid fa-triangle-exclamation text-xs"></i></div>
        <div class="message-content-wrapper">
          <div class="message-bubble" style="border-color: rgba(239, 68, 68, 0.4); color: #fca5a5;">
            <p>Sorry, I encountered an issue: <strong>${escapeHtml(err.message)}</strong></p>
            <button class="mt-2 text-xs px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-semibold border border-rose-500/30 transition-colors btn-retry-msg">Retry</button>
          </div>
        </div>
      `;
      chatMessages.appendChild(errRow);
      errRow.querySelector('.btn-retry-msg').addEventListener('click', () => {
        errRow.remove();
        sendMessage(message);
      });
      scrollToBottom();
    } finally {
      isSending = false;
      if (messageInput) messageInput.focus();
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

      if (btnSendMessage) {
        btnSendMessage.disabled = messageInput.value.trim().length === 0;
      }
    });

    messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  function initEventListeners() {
    // New Chat buttons
    btnNewChatSidebar?.addEventListener('click', () => createNewConversation());
    btnNewChatHeader?.addEventListener('click', () => createNewConversation());

    // Rename current header button
    btnRenameHeader?.addEventListener('click', () => {
      if (currentConversationId) openRenameModal(currentConversationId);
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

    // Prompt Chips in Welcome State
    document.querySelectorAll('.prompt-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const prompt = chip.dataset.prompt;
        if (prompt) {
          if (!currentUser) {
            sessionStorage.setItem('pending_chat_prompt', prompt);
            openAuthPromptModal();
          } else {
            sendMessage(prompt);
          }
        }
      });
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

  function scrollToBottom() {
    if (chatMessages) {
      chatMessages.scrollTo({
        top: chatMessages.scrollHeight,
        behavior: 'smooth'
      });
    }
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
