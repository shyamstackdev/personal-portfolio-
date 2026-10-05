/**
 * AI Chat Client - ChatGPT-style conversation manager
 * Handles auth verification, conversation CRUD, responsive sidebar,
 * real-time messaging, typing indicators, and markdown formatting.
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
  const userAvatar = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  const userEmail = document.getElementById('userEmail');
  const btnLogout = document.getElementById('btnLogout');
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

  // --- Init ---
  document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initEventListeners();
    initAutoResize();
  });

  // --- Authentication ---
  async function initAuth() {
    const token = localStorage.getItem('user_token');
    
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const res = await fetch('/api/user/auth/me', {
        headers,
        credentials: 'include'
      });

      if (!res.ok) {
        redirectToAuth();
        return;
      }

      const data = await res.json();
      if (!data.user) {
        redirectToAuth();
        return;
      }

      currentUser = data.user;
      renderUserProfile(currentUser);
      
      // Load conversations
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

    } catch (err) {
      console.error('Auth verification failed:', err);
      redirectToAuth();
    }
  }

  function redirectToAuth() {
    window.location.href = `/auth?next=${encodeURIComponent('/chat')}`;
  }

  function renderUserProfile(user) {
    if (!user) return;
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

  async function handleLogout() {
    try {
      await fetch('/api/user/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) {
      console.error('Logout error:', e);
    }
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_info');
    window.location.href = '/auth';
  }

  // --- Conversations Management ---
  async function loadConversations(query = '') {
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
      conversations = data.conversations || [];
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
      const newConv = data.conversation;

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
      const messages = data.messages || [];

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
        <div class="message-avatar bot"><i class="fa-solid fa-sparkles text-xs"></i></div>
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
      <div class="message-avatar bot"><i class="fa-solid fa-sparkles text-xs"></i></div>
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

  // --- Sending Message ---
  async function sendMessage(text) {
    const message = (text || messageInput.value || '').trim();
    if (!message || isSending) return;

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
        currentConversationId = data.conversation.id;
        conversations.unshift(data.conversation);
        renderConversationList(conversations);
      } catch (e) {
        console.error('Error initiating conversation:', e);
      }
    }

    // Render user message immediately
    appendMessageToDOM('user', message, new Date().toISOString());
    scrollToBottom();

    // Show AI typing loader
    isSending = true;
    showTypingIndicator();

    try {
      const token = localStorage.getItem('user_token');
      const res = await fetch(`/api/user/conversations/${currentConversationId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ message })
      });

      removeTypingIndicator();

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to get AI response');
      }

      const data = await res.json();
      
      // Render AI answer
      appendMessageToDOM('assistant', data.aiMessage.content, data.aiMessage.created_at || new Date().toISOString());
      scrollToBottom();

      // Check if title updated
      if (data.conversation && data.conversation.title) {
        if (currentConversationTitle) currentConversationTitle.textContent = data.conversation.title;
        const convInList = conversations.find(c => c.id === currentConversationId);
        if (convInList) {
          convInList.title = data.conversation.title;
          renderConversationList(conversations);
        }
      }

    } catch (err) {
      console.error('Send message error:', err);
      removeTypingIndicator();
      
      // Render error message bubble with retry
      const errRow = document.createElement('div');
      errRow.className = 'message-row assistant';
      errRow.innerHTML = `
        <div class="message-avatar bot" style="background:#ef4444;"><i class="fa-solid fa-triangle-exclamation text-xs"></i></div>
        <div class="message-content-wrapper">
          <div class="message-bubble" style="border-color: rgba(239, 68, 68, 0.4); color: #fca5a5;">
            <p>Sorry, I encountered an issue generating a response: <strong>${escapeHtml(err.message)}</strong></p>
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
      if (messageInput) {
        messageInput.focus();
      }
    }
  }

  // --- Modals (Rename & Delete) ---
  function openRenameModal(id) {
    targetConversationForAction = id;
    const conv = conversations.find(c => c.id === id);
    if (!conv) return;
    
    if (renameInput) renameInput.value = conv.title;
    if (renameModal) {
      renameModal.classList.remove('hidden');
      renameModal.setAttribute('aria-hidden', 'false');
      if (renameInput) setTimeout(() => renameInput.focus(), 50);
    }
  }

  function closeRenameModal() {
    targetConversationForAction = null;
    if (renameModal) {
      renameModal.classList.add('hidden');
      renameModal.setAttribute('aria-hidden', 'true');
    }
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
    if (deleteModal) {
      deleteModal.classList.remove('hidden');
      deleteModal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeDeleteModal() {
    targetConversationForAction = null;
    if (deleteModal) {
      deleteModal.classList.add('hidden');
      deleteModal.setAttribute('aria-hidden', 'true');
    }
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

    // Logout
    btnLogout?.addEventListener('click', handleLogout);

    // Prompt Chips in Welcome State
    document.querySelectorAll('.prompt-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const prompt = chip.dataset.prompt;
        if (prompt) sendMessage(prompt);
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
        return part; // keep untouched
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
