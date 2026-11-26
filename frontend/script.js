/**
 * ==============================================================================
 * RAG AI — LUXURY BLACK & GOLD WORKSPACE CONTROLLER
 * Architecture: Vanilla ES6+ Modular Client-Side Engine
 * Features:
 *   - Dark/Light Luxury Obsidian Theme Controller
 *   - Collapsible Sidebar & Mobile Navigation Drawer
 *   - Conversation State Machine (LocalStorage Persistence)
 *   - Real-time Markdown Parsing (Marked.js) & DOMPurify Sanitization
 *   - Interactive Citations with Expandable Excerpt Previews
 *   - Action Bar (Clipboard Copy, Thumbs Up/Down Feedback)
 *   - Drag-and-Drop Document Verification (15MB Limit, PDF/TXT/DOCX)
 *   - Knowledge Base & Settings Modals with Escape/Backdrop dismissal
 *   - Toast Notification Manager
 *   - Lucide SVG Icon Lifecycle Synchronizer
 * ==============================================================================
 */

'use strict';

(function () {
  // ============================================================================
  // 1. APPLICATION STATE & CONFIGURATION
  // ============================================================================
  const CONFIG = {
    API_BASE: window.RAG_API_BASE_URL || window.location.origin || '',
    STORAGE_THEME_KEY: 'rag_theme',
    STORAGE_SIDEBAR_KEY: 'rag_sidebar_collapsed',
    STORAGE_CONVERSATIONS_KEY: 'rag_conversations',
    STORAGE_ACTIVE_CONV_KEY: 'rag_active_conv_id',
    MAX_FILE_SIZE_BYTES: 15 * 1024 * 1024, // 15MB
    ALLOWED_EXTENSIONS: ['.pdf', '.txt', '.docx'],
    MAX_TEXTAREA_HEIGHT_PX: 180,
    DEFAULT_ACTIVE_MODEL: 'gpt-4o-mini',
    DEFAULT_EMBEDDING_MODEL: 'all-MiniLM-L6-v2'
  };

  const AppState = {
    theme: localStorage.getItem(CONFIG.STORAGE_THEME_KEY) || 'dark',
    sidebarCollapsed: localStorage.getItem(CONFIG.STORAGE_SIDEBAR_KEY) === 'true',
    conversations: [],
    activeConversationId: null,
    isGenerating: false,
    documents: [
      { name: 'sample.txt', format: 'TXT', chunks: 4, status: 'Indexed' }
    ]
  };

  // ============================================================================
  // 2. DOM CACHE
  // ============================================================================
  const DOM = {};

  function initDomCache() {
    // Layout & Navigation
    DOM.sidebar = document.getElementById('sidebar');
    DOM.sidebarCollapseBtn = document.getElementById('sidebarCollapseBtn');
    DOM.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    DOM.mobileBackdrop = document.getElementById('mobileBackdrop');
    DOM.newChatBtn = document.getElementById('newChatBtn');
    DOM.conversationSearchInput = document.getElementById('conversationSearchInput');
    DOM.todayConversationsList = document.getElementById('todayConversationsList');
    DOM.previousConversationsList = document.getElementById('previousConversationsList');

    // Header & Workspace
    DOM.currentChatTitle = document.getElementById('currentChatTitle');
    DOM.vectorDbStatusBadge = document.getElementById('vectorDbStatusBadge');
    DOM.themeToggleBtn = document.getElementById('themeToggleBtn');
    DOM.quickKbBtn = document.getElementById('quickKbBtn');
    DOM.quickSettingsBtn = document.getElementById('quickSettingsBtn');
    DOM.openKbBtn = document.getElementById('openKbBtn');
    DOM.openSettingsBtn = document.getElementById('openSettingsBtn');

    // Chat Thread & Canvas
    DOM.chatContainer = document.getElementById('chatContainer');
    DOM.chatThread = document.getElementById('chatThread');
    DOM.welcomeHero = document.getElementById('welcomeHero');
    DOM.messageList = document.getElementById('messageList');

    // Composer
    DOM.composerBox = document.getElementById('composerBox');
    DOM.composerInput = document.getElementById('composerInput');
    DOM.sendBtn = document.getElementById('sendBtn');
    DOM.composerAttachBtn = document.getElementById('composerAttachBtn');

    // Knowledge Base Modal
    DOM.kbModal = document.getElementById('kbModal');
    DOM.closeKbModalBtn = document.getElementById('closeKbModalBtn');
    DOM.uploadDropzone = document.getElementById('uploadDropzone');
    DOM.hiddenFileInput = document.getElementById('hiddenFileInput');
    DOM.browseFilesBtn = document.getElementById('browseFilesBtn');
    DOM.documentTableBody = document.getElementById('documentTableBody');
    DOM.kbDocCount = document.getElementById('kbDocCount');
    DOM.kbChunkCount = document.getElementById('kbChunkCount');

    // Settings Modal
    DOM.settingsModal = document.getElementById('settingsModal');
    DOM.closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');
    DOM.themeDarkBtn = document.getElementById('themeDarkBtn');
    DOM.themeLightBtn = document.getElementById('themeLightBtn');
    DOM.clearChatHistoryBtn = document.getElementById('clearChatHistoryBtn');

    // Toasts
    DOM.toastContainer = document.getElementById('toastContainer');
  }

  // ============================================================================
  // 3. UTILITIES & SANITIZATION
  // ============================================================================
  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderMarkdown(rawText) {
    if (!rawText) return '';
    try {
      if (window.marked && window.DOMPurify) {
        marked.setOptions({
          gfm: true,
          breaks: true
        });
        const parsed = marked.parse(rawText);
        return DOMPurify.sanitize(parsed, {
          ADD_ATTR: ['target', 'rel']
        });
      }
    } catch (e) {
      console.warn('Marked.js or DOMPurify encountered an issue. Falling back to safe text formatting.', e);
    }
    // Fallback simple formatting
    return escapeHtml(rawText)
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>');
  }

  function safeLucideRefresh() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try {
        window.lucide.createIcons();
      } catch (err) {
        console.warn('Lucide icon refresh notice:', err);
      }
    }
  }

  function generateUniqueId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  }

  function scrollChatToBottom(smooth = true) {
    if (!DOM.chatContainer) return;
    requestAnimationFrame(() => {
      DOM.chatContainer.scrollTo({
        top: DOM.chatContainer.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    });
  }

  // ============================================================================
  // 4. TOAST NOTIFICATION SYSTEM
  // ============================================================================
  function showToast(message, type = 'info', durationMs = 3500) {
    if (!DOM.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';
    if (type === 'warning') iconName = 'alert-circle';

    toast.innerHTML = `
      <i data-lucide="${iconName}" style="width: 18px; height: 18px; flex-shrink: 0;"></i>
      <span style="flex: 1;">${escapeHtml(message)}</span>
      <button style="background: none; border: none; color: inherit; cursor: pointer; padding: 2px; display: flex; opacity: 0.7;" aria-label="Dismiss">
        <i data-lucide="x" style="width: 14px; height: 14px;"></i>
      </button>
    `;

    const closeBtn = toast.querySelector('button');
    let dismissTimer = null;

    const removeToast = () => {
      if (dismissTimer) clearTimeout(dismissTimer);
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 200ms ease';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 200);
    };

    closeBtn.addEventListener('click', removeToast);
    toast.addEventListener('mouseenter', () => {
      if (dismissTimer) clearTimeout(dismissTimer);
    });
    toast.addEventListener('mouseleave', () => {
      dismissTimer = setTimeout(removeToast, 1500);
    });

    DOM.toastContainer.appendChild(toast);
    safeLucideRefresh();

    dismissTimer = setTimeout(removeToast, durationMs);
  }

  // ============================================================================
  // 5. THEME MANAGER
  // ============================================================================
  function applyTheme(themeName, persist = true) {
    AppState.theme = themeName;
    document.documentElement.setAttribute('data-theme', themeName);

    if (persist) {
      try {
        localStorage.setItem(CONFIG.STORAGE_THEME_KEY, themeName);
      } catch (e) {
        console.warn('Unable to persist theme to localStorage', e);
      }
    }

    // Update settings buttons active states
    if (DOM.themeDarkBtn && DOM.themeLightBtn) {
      if (themeName === 'dark') {
        DOM.themeDarkBtn.classList.add('active');
        DOM.themeLightBtn.classList.remove('active');
      } else {
        DOM.themeLightBtn.classList.add('active');
        DOM.themeDarkBtn.classList.remove('active');
      }
    }

    // Update header toggle button icon
    if (DOM.themeToggleBtn) {
      const nextIcon = themeName === 'dark' ? 'sun' : 'moon';
      DOM.themeToggleBtn.setAttribute('title', themeName === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme');
      DOM.themeToggleBtn.innerHTML = `<i data-lucide="${nextIcon}"></i>`;
      safeLucideRefresh();
    }
  }

  function toggleTheme() {
    const nextTheme = AppState.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
    showToast(`Switched to ${nextTheme === 'dark' ? 'Obsidian Dark' : 'Champagne Light'} theme`, 'info', 2000);
  }

  // ============================================================================
  // 6. SIDEBAR & NAVIGATION CONTROLLER
  // ============================================================================
  function setSidebarCollapsed(collapsed, persist = true) {
    AppState.sidebarCollapsed = collapsed;
    if (DOM.sidebar) {
      if (collapsed) {
        DOM.sidebar.classList.add('collapsed');
      } else {
        DOM.sidebar.classList.remove('collapsed');
      }
    }

    if (DOM.sidebarCollapseBtn) {
      const icon = collapsed ? 'panel-left-open' : 'panel-left-close';
      DOM.sidebarCollapseBtn.innerHTML = `<i data-lucide="${icon}"></i>`;
      DOM.sidebarCollapseBtn.setAttribute('title', collapsed ? 'Expand Sidebar (Ctrl + /)' : 'Collapse Sidebar (Ctrl + /)');
      safeLucideRefresh();
    }

    if (persist) {
      try {
        localStorage.setItem(CONFIG.STORAGE_SIDEBAR_KEY, collapsed ? 'true' : 'false');
      } catch (e) {
        console.warn('Unable to persist sidebar state', e);
      }
    }
  }

  function toggleSidebarCollapse() {
    setSidebarCollapsed(!AppState.sidebarCollapsed, true);
  }

  function toggleMobileSidebar(force) {
    if (!DOM.sidebar || !DOM.mobileBackdrop) return;
    const shouldOpen = typeof force === 'boolean' ? force : !DOM.sidebar.classList.contains('mobile-open');

    if (shouldOpen) {
      DOM.sidebar.classList.add('mobile-open');
      DOM.mobileBackdrop.classList.add('active');
    } else {
      DOM.sidebar.classList.remove('mobile-open');
      DOM.mobileBackdrop.classList.remove('active');
    }
  }

  // ============================================================================
  // 7. CONVERSATION STATE MACHINE (STORAGE & CRUD)
  // ============================================================================
  function loadConversationsFromStorage() {
    try {
      const stored = localStorage.getItem(CONFIG.STORAGE_CONVERSATIONS_KEY);
      if (stored) {
        AppState.conversations = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Could not read conversations from localStorage. Initializing empty list.', e);
      AppState.conversations = [];
    }

    if (!Array.isArray(AppState.conversations)) {
      AppState.conversations = [];
    }

    const savedActiveId = localStorage.getItem(CONFIG.STORAGE_ACTIVE_CONV_KEY);
    const existing = AppState.conversations.find(c => c.id === savedActiveId);
    if (existing) {
      AppState.activeConversationId = existing.id;
    } else if (AppState.conversations.length > 0) {
      AppState.activeConversationId = AppState.conversations[0].id;
    } else {
      createConversation('New Knowledge Thread', false);
    }
  }

  function saveConversationsToStorage() {
    try {
      localStorage.setItem(CONFIG.STORAGE_CONVERSATIONS_KEY, JSON.stringify(AppState.conversations));
      if (AppState.activeConversationId) {
        localStorage.setItem(CONFIG.STORAGE_ACTIVE_CONV_KEY, AppState.activeConversationId);
      }
    } catch (e) {
      console.warn('Unable to persist conversations to localStorage', e);
    }
  }

  function getActiveConversation() {
    return AppState.conversations.find(c => c.id === AppState.activeConversationId) || null;
  }

  function createConversation(initialTitle = 'New Knowledge Thread', switchToIt = true) {
    const newConv = {
      id: generateUniqueId('conv'),
      title: initialTitle,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: []
    };

    AppState.conversations.unshift(newConv);
    saveConversationsToStorage();

    if (switchToIt) {
      selectConversation(newConv.id);
    } else {
      AppState.activeConversationId = newConv.id;
    }

    renderConversationsList();
    return newConv;
  }

  function selectConversation(id) {
    const target = AppState.conversations.find(c => c.id === id);
    if (!target) return;

    AppState.activeConversationId = target.id;
    saveConversationsToStorage();

    // Update Header Title
    if (DOM.currentChatTitle) {
      DOM.currentChatTitle.textContent = target.title || 'Knowledge Thread';
    }

    // Close mobile drawer if open
    toggleMobileSidebar(false);

    renderConversationsList();
    renderChatThread();

    // Focus composer
    if (DOM.composerInput) {
      DOM.composerInput.focus();
    }
  }

  function deleteConversation(id, event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    const index = AppState.conversations.findIndex(c => c.id === id);
    if (index === -1) return;

    const [deleted] = AppState.conversations.splice(index, 1);
    saveConversationsToStorage();

    showToast(`Deleted "${deleted.title}"`, 'info', 2000);

    if (AppState.conversations.length === 0) {
      createConversation('New Knowledge Thread', true);
    } else if (AppState.activeConversationId === id) {
      selectConversation(AppState.conversations[0].id);
    } else {
      renderConversationsList();
    }
  }

  function clearAllConversations() {
    AppState.conversations = [];
    try {
      localStorage.removeItem(CONFIG.STORAGE_CONVERSATIONS_KEY);
      localStorage.removeItem(CONFIG.STORAGE_ACTIVE_CONV_KEY);
    } catch (e) {
      console.warn(e);
    }

    createConversation('New Knowledge Thread', true);
    closeModal(DOM.settingsModal);
    showToast('All conversation history has been cleared', 'success', 2500);
  }

  // ============================================================================
  // 8. SIDEBAR CONVERSATIONS LIST RENDERING
  // ============================================================================
  function renderConversationsList(filterQuery = '') {
    if (!DOM.todayConversationsList || !DOM.previousConversationsList) return;

    DOM.todayConversationsList.innerHTML = '';
    DOM.previousConversationsList.innerHTML = '';

    const cleanFilter = filterQuery.trim().toLowerCase();
    const filtered = AppState.conversations.filter(c => {
      if (!cleanFilter) return true;
      return (c.title || '').toLowerCase().includes(cleanFilter);
    });

    if (filtered.length === 0) {
      DOM.todayConversationsList.innerHTML = `
        <div class="no-conversations-msg">No matching threads found</div>
      `;
      return;
    }

    const oneDayMs = 24 * 60 * 60 * 1000;
    const now = Date.now();

    const todayItems = [];
    const previousItems = [];

    filtered.forEach(conv => {
      const isToday = (now - conv.updatedAt) < oneDayMs;
      if (isToday) {
        todayItems.push(conv);
      } else {
        previousItems.push(conv);
      }
    });

    const createItemElement = (conv) => {
      const item = document.createElement('div');
      item.className = `conversation-item ${conv.id === AppState.activeConversationId ? 'active' : ''}`;
      item.setAttribute('data-conv-id', conv.id);
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('title', conv.title || 'Untitled Thread');

      item.innerHTML = `
        <div class="conversation-item-left">
          <i data-lucide="message-square" class="conversation-item-icon"></i>
          <span class="conversation-item-title">${escapeHtml(conv.title || 'New Knowledge Thread')}</span>
        </div>
        <div class="conversation-item-actions">
          <button class="conversation-item-btn delete-btn" title="Delete thread" aria-label="Delete conversation">
            <i data-lucide="trash-2" style="width: 13px; height: 13px;"></i>
          </button>
        </div>
      `;

      item.addEventListener('click', () => selectConversation(conv.id));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectConversation(conv.id);
        }
      });

      const delBtn = item.querySelector('.delete-btn');
      delBtn.addEventListener('click', (e) => deleteConversation(conv.id, e));

      return item;
    };

    if (todayItems.length > 0) {
      todayItems.forEach(c => DOM.todayConversationsList.appendChild(createItemElement(c)));
    } else {
      DOM.todayConversationsList.innerHTML = '<div class="no-conversations-msg">No conversations today</div>';
    }

    if (previousItems.length > 0) {
      previousItems.forEach(c => DOM.previousConversationsList.appendChild(createItemElement(c)));
    } else {
      DOM.previousConversationsList.innerHTML = '<div class="no-conversations-msg">No previous conversations</div>';
    }

    safeLucideRefresh();
  }

  // ============================================================================
  // 9. CHAT THREAD & MESSAGE RENDERING
  // ============================================================================
  function renderChatThread() {
    const conv = getActiveConversation();
    if (!conv || !DOM.messageList) return;

    DOM.messageList.innerHTML = '';

    if (!conv.messages || conv.messages.length === 0) {
      if (DOM.welcomeHero) DOM.welcomeHero.style.display = 'flex';
      return;
    }

    if (DOM.welcomeHero) DOM.welcomeHero.style.display = 'none';

    conv.messages.forEach(msg => {
      const msgRow = createMessageElement(msg);
      DOM.messageList.appendChild(msgRow);
    });

    safeLucideRefresh();
    scrollChatToBottom(false);
  }

  function createMessageElement(msg) {
    const isUser = msg.role === 'user';
    const row = document.createElement('div');
    row.className = `message-row ${isUser ? 'user' : 'ai'}`;
    row.setAttribute('data-msg-id', msg.id || '');

    const avatarHtml = isUser
      ? `<div class="message-avatar user" title="You"><i data-lucide="user" style="width: 18px; height: 18px;"></i></div>`
      : `<div class="message-avatar ai" title="RAG AI"><img src="assets/logo.svg" alt="RAG AI" width="20" height="20"></div>`;

    const authorName = isUser ? 'You' : 'RAG AI';
    const bodyHtml = isUser
      ? escapeHtml(msg.text).replace(/\n/g, '<br>')
      : renderMarkdown(msg.text);

    // Citations HTML
    let citationsHtml = '';
    if (!isUser && Array.isArray(msg.citations) && msg.citations.length > 0) {
      citationsHtml = `
        <div class="citations-wrapper">
          <div class="citations-header">
            <i data-lucide="bookmark" style="width: 14px; height: 14px;"></i>
            <span>Retrieved Citations & Knowledge Sources (${msg.citations.length})</span>
          </div>
          <div class="citation-card-list">
            ${msg.citations.map((c, idx) => `
              <div class="citation-pill" data-cite-idx="${idx}" role="button" tabindex="0" aria-expanded="false" title="Click to view extracted chunk excerpt">
                <i data-lucide="file-text" style="width: 12px; height: 12px;"></i>
                <span>${escapeHtml(c.source || 'Document')}</span>
                ${c.score ? `<span class="citation-score">${c.score}</span>` : ''}
              </div>
            `).join('')}
          </div>
          <div class="citation-excerpt-card" id="excerpt_${msg.id || generateUniqueId('ex')}">
            <div class="citation-excerpt-source">
              <i data-lucide="quote" style="width: 13px; height: 13px;"></i>
              <span class="excerpt-source-label">Source Excerpt</span>
            </div>
            <div class="citation-excerpt-text"></div>
          </div>
        </div>
      `;
    }

    // Message Actions Toolbar
    let actionsHtml = '';
    if (!isUser) {
      actionsHtml = `
        <div class="message-actions">
          <button class="action-btn copy-msg-btn" title="Copy response to clipboard" aria-label="Copy response">
            <i data-lucide="copy" style="width: 13px; height: 13px;"></i>
            <span>Copy</span>
          </button>
          <button class="action-btn feedback-thumbs-up" title="Helpful answer" aria-label="Thumbs up">
            <i data-lucide="thumbs-up" style="width: 13px; height: 13px;"></i>
          </button>
          <button class="action-btn feedback-thumbs-down" title="Unhelpful answer" aria-label="Thumbs down">
            <i data-lucide="thumbs-down" style="width: 13px; height: 13px;"></i>
          </button>
        </div>
      `;
    }

    row.innerHTML = `
      ${avatarHtml}
      <div class="message-content-wrapper">
        <span class="message-author">${authorName}</span>
        <div class="message-body">${bodyHtml}</div>
        ${citationsHtml}
        ${actionsHtml}
      </div>
    `;

    // Bind Citations Excerpt Toggling
    if (!isUser && Array.isArray(msg.citations) && msg.citations.length > 0) {
      const pills = row.querySelectorAll('.citation-pill');
      const excerptCard = row.querySelector('.citation-excerpt-card');
      const excerptSourceLabel = row.querySelector('.excerpt-source-label');
      const excerptTextEl = row.querySelector('.citation-excerpt-text');

      pills.forEach(pill => {
        const idx = parseInt(pill.getAttribute('data-cite-idx'), 10);
        const citeData = msg.citations[idx];

        const toggleExcerpt = () => {
          if (!excerptCard || !citeData) return;
          const isCurrentlyVisible = excerptCard.classList.contains('visible') && excerptCard.dataset.currentIdx === String(idx);

          if (isCurrentlyVisible) {
            excerptCard.classList.remove('visible');
            excerptCard.dataset.currentIdx = '';
            pills.forEach(p => p.setAttribute('aria-expanded', 'false'));
          } else {
            excerptSourceLabel.textContent = `${citeData.source || 'Document'} (${citeData.chunk_id || 'Chunk'})`;
            excerptTextEl.textContent = `"${citeData.text || 'No preview text provided for this chunk.'}"`;
            excerptCard.classList.add('visible');
            excerptCard.dataset.currentIdx = String(idx);
            pills.forEach(p => p.setAttribute('aria-expanded', 'false'));
            pill.setAttribute('aria-expanded', 'true');
            safeLucideRefresh();
          }
        };

        pill.addEventListener('click', toggleExcerpt);
        pill.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleExcerpt();
          }
        });
      });
    }

    // Bind Copy Action
    if (!isUser) {
      const copyBtn = row.querySelector('.copy-msg-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(msg.text);
            copyBtn.classList.add('copied');
            copyBtn.innerHTML = `<i data-lucide="check" style="width: 13px; height: 13px;"></i> <span>Copied!</span>`;
            safeLucideRefresh();
            showToast('Message copied to clipboard', 'success', 2000);

            setTimeout(() => {
              copyBtn.classList.remove('copied');
              copyBtn.innerHTML = `<i data-lucide="copy" style="width: 13px; height: 13px;"></i> <span>Copy</span>`;
              safeLucideRefresh();
            }, 2500);
          } catch (err) {
            showToast('Failed to copy to clipboard', 'error', 2000);
          }
        });
      }

      // Bind Feedback Buttons
      const thumbsUp = row.querySelector('.feedback-thumbs-up');
      const thumbsDown = row.querySelector('.feedback-thumbs-down');

      if (thumbsUp && thumbsDown) {
        thumbsUp.addEventListener('click', () => {
          thumbsUp.classList.toggle('active-feedback');
          thumbsDown.classList.remove('active-feedback');
          if (thumbsUp.classList.contains('active-feedback')) {
            showToast('Thank you for your feedback!', 'success', 2000);
          }
        });

        thumbsDown.addEventListener('click', () => {
          thumbsDown.classList.toggle('active-feedback');
          thumbsUp.classList.remove('active-feedback');
          if (thumbsDown.classList.contains('active-feedback')) {
            showToast('Feedback noted. We will refine future retrieval results.', 'info', 2000);
          }
        });
      }
    }

    return row;
  }

  function showTypingIndicator() {
    const existing = document.getElementById('typingIndicatorRow');
    if (existing) return;

    const row = document.createElement('div');
    row.className = 'message-row ai';
    row.id = 'typingIndicatorRow';

    row.innerHTML = `
      <div class="message-avatar ai" title="RAG AI">
        <img src="assets/logo.svg" alt="RAG AI" width="20" height="20">
      </div>
      <div class="message-content-wrapper">
        <span class="message-author">RAG AI</span>
        <div class="typing-indicator">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span style="font-size: 12.5px; color: var(--gold-bright); margin-left: 10px; font-weight: 500;">
            Searching knowledge base & generating response...
          </span>
        </div>
      </div>
    `;

    DOM.messageList.appendChild(row);
    scrollChatToBottom(true);
  }

  function hideTypingIndicator() {
    const el = document.getElementById('typingIndicatorRow');
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }

  // ============================================================================
  // 10. COMPOSER & MESSAGE SUBMISSION
  // ============================================================================
  function updateComposerHeight() {
    if (!DOM.composerInput) return;
    DOM.composerInput.style.height = 'auto';
    const newHeight = Math.min(DOM.composerInput.scrollHeight, CONFIG.MAX_TEXTAREA_HEIGHT_PX);
    DOM.composerInput.style.height = `${newHeight}px`;

    const hasContent = DOM.composerInput.value.trim().length > 0;
    if (DOM.sendBtn) {
      DOM.sendBtn.disabled = !hasContent || AppState.isGenerating;
    }
  }

  async function handleSendMessage(customPrompt = null) {
    if (AppState.isGenerating) return;

    const queryText = (customPrompt || (DOM.composerInput ? DOM.composerInput.value : '')).trim();
    if (!queryText) return;

    const activeConv = getActiveConversation();
    if (!activeConv) return;

    // Reset composer input
    if (DOM.composerInput) {
      DOM.composerInput.value = '';
      updateComposerHeight();
    }

    // Hide welcome hero
    if (DOM.welcomeHero) {
      DOM.welcomeHero.style.display = 'none';
    }

    // Set generation lock
    AppState.isGenerating = true;
    if (DOM.sendBtn) DOM.sendBtn.disabled = true;

    // Append user message
    const userMsg = {
      id: generateUniqueId('msg_user'),
      role: 'user',
      text: queryText,
      timestamp: Date.now(),
      citations: []
    };

    activeConv.messages.push(userMsg);
    activeConv.updatedAt = Date.now();

    // Auto-name conversation on first question
    if (activeConv.messages.length === 1 || activeConv.title === 'New Knowledge Thread') {
      const previewTitle = queryText.length > 32 ? `${queryText.substring(0, 30)}...` : queryText;
      activeConv.title = previewTitle;
      if (DOM.currentChatTitle) {
        DOM.currentChatTitle.textContent = previewTitle;
      }
    }

    saveConversationsToStorage();
    renderConversationsList();

    // Render user message to DOM immediately
    const userRow = createMessageElement(userMsg);
    DOM.messageList.appendChild(userRow);
    safeLucideRefresh();
    scrollChatToBottom(true);

    // Show AI typing indicator
    showTypingIndicator();

    // Attempt retrieval call
    try {
      const response = await fetch(`${CONFIG.API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          query: queryText,
          top_k: 3,
          conversation_id: activeConv.id
        })
      });

      hideTypingIndicator();

      if (response.ok) {
        const data = await response.json();
        const aiMsg = {
          id: generateUniqueId('msg_ai'),
          role: 'assistant',
          text: data.answer || 'No answer generated.',
          timestamp: Date.now(),
          citations: Array.isArray(data.sources) ? data.sources : []
        };

        activeConv.messages.push(aiMsg);
        activeConv.updatedAt = Date.now();
        saveConversationsToStorage();

        DOM.messageList.appendChild(createMessageElement(aiMsg));
        safeLucideRefresh();
        scrollChatToBottom(true);
      } else {
        const errData = await response.json().catch(() => ({}));
        const detail = errData.detail || 'The knowledge retrieval service returned an error.';
        const aiMsg = {
          id: generateUniqueId('msg_ai'),
          role: 'assistant',
          text: `### ⚠️ Retrieval Error\n\n${detail}`,
          timestamp: Date.now(),
          citations: []
        };

        activeConv.messages.push(aiMsg);
        activeConv.updatedAt = Date.now();
        saveConversationsToStorage();

        DOM.messageList.appendChild(createMessageElement(aiMsg));
        safeLucideRefresh();
        scrollChatToBottom(true);
      }
    } catch (networkError) {
      hideTypingIndicator();
      const aiMsg = {
        id: generateUniqueId('msg_ai'),
        role: 'assistant',
        text: `### ⚠️ Connection Notice\n\nUnable to reach the backend server at \`${CONFIG.API_BASE || 'http://127.0.0.1:8000'}\`.\n\nPlease ensure the backend FastAPI service is running.`,
        timestamp: Date.now(),
        citations: []
      };

      activeConv.messages.push(aiMsg);
      activeConv.updatedAt = Date.now();
      saveConversationsToStorage();

      DOM.messageList.appendChild(createMessageElement(aiMsg));
      safeLucideRefresh();
      scrollChatToBottom(true);
    } finally {
      AppState.isGenerating = false;
      updateComposerHeight();
      if (DOM.composerInput) {
        DOM.composerInput.focus();
      }
    }
  }

  // ============================================================================
  // 11. MODAL MANAGEMENT
  // ============================================================================
  let lastFocusedElement = null;
  let activeModalKeydownHandler = null;

  function openModal(modalEl) {
    if (!modalEl) return;
    lastFocusedElement = document.activeElement;
    modalEl.classList.add('active');
    document.body.style.overflow = 'hidden';
    safeLucideRefresh();
    if (modalEl === DOM.kbModal) {
      fetchDocumentInventory();
    }

    const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusableElements = Array.from(modalEl.querySelectorAll(focusableSelectors))
      .filter(el => !el.disabled && el.offsetParent !== null);
    const firstFocusable = focusableElements[0];

    if (firstFocusable) {
      firstFocusable.focus();
    }

    if (activeModalKeydownHandler) {
      modalEl.removeEventListener('keydown', activeModalKeydownHandler);
    }

    activeModalKeydownHandler = (e) => {
      if (e.key === 'Tab') {
        const currentFocusables = Array.from(modalEl.querySelectorAll(focusableSelectors))
          .filter(el => !el.disabled && el.offsetParent !== null);
        if (currentFocusables.length === 0) return;
        const first = currentFocusables[0];
        const last = currentFocusables[currentFocusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !modalEl.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !modalEl.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    modalEl.addEventListener('keydown', activeModalKeydownHandler);
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('active');
    document.body.style.overflow = '';
    if (activeModalKeydownHandler) {
      modalEl.removeEventListener('keydown', activeModalKeydownHandler);
      activeModalKeydownHandler = null;
    }
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function closeAllModals() {
    closeModal(DOM.kbModal);
    closeModal(DOM.settingsModal);
  }

  // ============================================================================
  // 12. BACKEND API INTEGRATION (HEALTH, DOCUMENTS & UPLOAD)
  // ============================================================================
  async function checkBackendHealth() {
    try {
      const res = await fetch(`${CONFIG.API_BASE}/health`);
      if (res.ok) {
        const data = await res.json();
        if (DOM.vectorDbStatusBadge) {
          DOM.vectorDbStatusBadge.innerHTML = `
            <span class="status-dot"></span>
            <span>ChromaDB Active (${data.total_chunks_indexed} chunks)</span>
          `;
          DOM.vectorDbStatusBadge.title = `Collection: ${data.chroma_collection} | Model: ${data.embedding_model} | LLM: ${data.llm_model} | Key: ${data.api_key_configured ? 'Active' : 'Unconfigured'}`;
        }
      }
    } catch (e) {
      if (DOM.vectorDbStatusBadge) {
        DOM.vectorDbStatusBadge.innerHTML = `
          <span class="status-dot" style="background-color: var(--color-warning); box-shadow: 0 0 6px var(--color-warning);"></span>
          <span>Backend Offline</span>
        `;
      }
    }
  }

  async function fetchDocumentInventory() {
    try {
      const res = await fetch(`${CONFIG.API_BASE}/api/documents`);
      if (res.ok) {
        const data = await res.json();
        if (DOM.kbDocCount) DOM.kbDocCount.textContent = data.total_documents || '0';
        if (DOM.kbChunkCount) DOM.kbChunkCount.textContent = data.total_chunks || '0';
        if (DOM.documentTableBody && Array.isArray(data.documents)) {
          DOM.documentTableBody.innerHTML = '';
          if (data.documents.length === 0) {
            DOM.documentTableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 16px;">No documents indexed yet. Upload a document above to begin.</td></tr>';
          } else {
            data.documents.forEach(doc => {
              const tr = document.createElement('tr');
              tr.innerHTML = `
                <td><strong>${escapeHtml(doc.name)}</strong></td>
                <td><span class="badge-gold">${escapeHtml(doc.format)}</span></td>
                <td>${doc.chunks} chunks (${escapeHtml(doc.size_formatted)})</td>
                <td>
                  ${doc.status === 'Indexed'
                    ? '<span style="color: var(--color-success);"><i data-lucide="check-circle" style="width: 14px; height: 14px; vertical-align: text-bottom;"></i> Indexed</span>'
                    : '<span style="color: var(--text-muted);">Unindexed</span>'
                  }
                </td>
              `;
              DOM.documentTableBody.appendChild(tr);
            });
          }
          safeLucideRefresh();
        }
      }
    } catch (err) {
      console.warn('Could not fetch document inventory:', err);
    }
  }

  async function handleSelectedFile(file) {
    if (!file) return;

    // Validate extension
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    if (!CONFIG.ALLOWED_EXTENSIONS.includes(ext)) {
      showToast(`Invalid file type "${ext}". Supported: PDF, TXT, DOCX`, 'error', 4000);
      return;
    }

    // Validate size
    if (file.size > CONFIG.MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      showToast(`File too large (${sizeMb}MB). Maximum allowed is 15MB.`, 'error', 4000);
      return;
    }

    const fileSizeFormatted = (file.size / 1024).toFixed(1) + ' KB';
    showToast(`Uploading and indexing "${file.name}" (${fileSizeFormatted})...`, 'info', 3000);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${CONFIG.API_BASE}/api/documents/upload`, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        showToast(result.message || `Indexed "${file.name}" successfully!`, 'success', 4500);
        await fetchDocumentInventory();
        await checkBackendHealth();
      } else {
        const errData = await response.json().catch(() => ({}));
        const detail = errData.detail || 'Upload failed.';
        showToast(`Upload Error: ${detail}`, 'error', 5000);
      }
    } catch (netErr) {
      showToast(`Network error uploading file: ${netErr.message}`, 'error', 4000);
    }
  }

  // ============================================================================
  // 13. EVENT LISTENERS INITIALIZATION
  // ============================================================================
  function bindEventListeners() {
    // --- Theme Toggling ---
    if (DOM.themeToggleBtn) {
      DOM.themeToggleBtn.addEventListener('click', toggleTheme);
    }
    if (DOM.themeDarkBtn) {
      DOM.themeDarkBtn.addEventListener('click', () => applyTheme('dark', true));
    }
    if (DOM.themeLightBtn) {
      DOM.themeLightBtn.addEventListener('click', () => applyTheme('light', true));
    }

    // --- Sidebar Controls ---
    if (DOM.sidebarCollapseBtn) {
      DOM.sidebarCollapseBtn.addEventListener('click', toggleSidebarCollapse);
    }
    if (DOM.mobileMenuBtn) {
      DOM.mobileMenuBtn.addEventListener('click', () => toggleMobileSidebar(true));
    }
    if (DOM.mobileBackdrop) {
      DOM.mobileBackdrop.addEventListener('click', () => toggleMobileSidebar(false));
    }

    // --- Keyboard Shortcut: Ctrl + / ---
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        toggleSidebarCollapse();
      }
      if (e.key === 'Escape') {
        closeAllModals();
        toggleMobileSidebar(false);
      }
    });

    // --- New Chat & Search ---
    if (DOM.newChatBtn) {
      DOM.newChatBtn.addEventListener('click', () => {
        createConversation('New Knowledge Thread', true);
        showToast('Created new knowledge conversation', 'info', 2000);
      });
    }

    if (DOM.conversationSearchInput) {
      DOM.conversationSearchInput.addEventListener('input', (e) => {
        renderConversationsList(e.target.value);
      });
    }

    // --- Composer Events ---
    if (DOM.composerInput) {
      DOM.composerInput.addEventListener('input', updateComposerHeight);
      DOM.composerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (!DOM.sendBtn.disabled && !AppState.isGenerating) {
            handleSendMessage();
          }
        }
      });
    }

    if (DOM.sendBtn) {
      DOM.sendBtn.addEventListener('click', () => handleSendMessage());
    }

    // --- Suggested Prompt Cards ---
    const promptCards = document.querySelectorAll('.prompt-card');
    promptCards.forEach(card => {
      const activatePrompt = () => {
        const prompt = card.getAttribute('data-prompt');
        if (prompt && !AppState.isGenerating) {
          handleSendMessage(prompt);
        }
      };
      card.addEventListener('click', activatePrompt);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activatePrompt();
        }
      });
    });

    // --- Knowledge Base Modal Events ---
    if (DOM.openKbBtn) {
      DOM.openKbBtn.addEventListener('click', () => openModal(DOM.kbModal));
    }
    if (DOM.quickKbBtn) {
      DOM.quickKbBtn.addEventListener('click', () => openModal(DOM.kbModal));
    }
    if (DOM.closeKbModalBtn) {
      DOM.closeKbModalBtn.addEventListener('click', () => closeModal(DOM.kbModal));
    }
    if (DOM.kbModal) {
      DOM.kbModal.addEventListener('click', (e) => {
        if (e.target === DOM.kbModal) closeModal(DOM.kbModal);
      });
    }

    // --- Settings Modal Events ---
    if (DOM.openSettingsBtn) {
      DOM.openSettingsBtn.addEventListener('click', () => openModal(DOM.settingsModal));
    }
    if (DOM.quickSettingsBtn) {
      DOM.quickSettingsBtn.addEventListener('click', () => openModal(DOM.settingsModal));
    }
    if (DOM.closeSettingsModalBtn) {
      DOM.closeSettingsModalBtn.addEventListener('click', () => closeModal(DOM.settingsModal));
    }
    if (DOM.settingsModal) {
      DOM.settingsModal.addEventListener('click', (e) => {
        if (e.target === DOM.settingsModal) closeModal(DOM.settingsModal);
      });
    }
    if (DOM.clearChatHistoryBtn) {
      DOM.clearChatHistoryBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete all saved conversations? This cannot be undone.')) {
          clearAllConversations();
        }
      });
    }

    // --- File Upload / Drag & Drop ---
    if (DOM.composerAttachBtn) {
      DOM.composerAttachBtn.addEventListener('click', () => {
        openModal(DOM.kbModal);
      });
    }

    if (DOM.browseFilesBtn && DOM.hiddenFileInput) {
      DOM.browseFilesBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        DOM.hiddenFileInput.click();
      });
    }

    if (DOM.uploadDropzone && DOM.hiddenFileInput) {
      DOM.uploadDropzone.addEventListener('click', () => {
        DOM.hiddenFileInput.click();
      });

      DOM.uploadDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        DOM.uploadDropzone.classList.add('drag-active');
      });

      DOM.uploadDropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        DOM.uploadDropzone.classList.remove('drag-active');
      });

      DOM.uploadDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        DOM.uploadDropzone.classList.remove('drag-active');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          handleSelectedFile(e.dataTransfer.files[0]);
        }
      });

      DOM.hiddenFileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          handleSelectedFile(e.target.files[0]);
          e.target.value = ''; // Reset input
        }
      });
    }
  }

  // ============================================================================
  // 14. BOOTSTRAP LIFECYCLE
  // ============================================================================
  function init() {
    initDomCache();
    applyTheme(AppState.theme, false);
    setSidebarCollapsed(AppState.sidebarCollapsed, false);
    loadConversationsFromStorage();
    renderConversationsList();
    renderChatThread();
    bindEventListeners();
    updateComposerHeight();
    safeLucideRefresh();

    // Connect to live backend endpoints
    checkBackendHealth();
    fetchDocumentInventory();

    console.log('%c RAG AI Workspace Initialized ', 'background: #C9A44C; color: #080909; font-weight: bold; padding: 4px 8px; border-radius: 4px;');
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
