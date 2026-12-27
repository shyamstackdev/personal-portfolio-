(() => {
  'use strict';

  const HELP_SECTIONS = [
    {
      id: 'getting-started',
      title: 'Getting started',
      description: 'A quick orientation to the portfolio, its navigation, and how to find what you need.',
      icon: 'fa-compass',
      articles: [
        {
          id: 'welcome',
          title: 'What is this website?',
          body: `<p>This is Ghanashyam Budhathoki’s portfolio: a place to explore professional background, services, selected projects, articles, testimonials, and an AI assistant. Public content is presented for browsing; forms let you make an inquiry or submit content for review.</p><p>Start at <a href="/">Home</a>, browse the <a href="/projects.html">Projects</a> and <a href="/services.html">Services</a>, or <a href="/contact.html">send an inquiry</a>. Use <a href="/help">Website Help</a> at any time to find a guide.</p>`
        },
        {
          id: 'navigate-site',
          title: 'How do I navigate the website?',
          body: `<p>Use the navigation bar at the top of the page. On small screens, open the menu button to see the same destinations. The shared footer contains configured navigation links, cookie preferences, Website Help, and the AI Guide. Some destinations can be changed by the site administrator.</p><ol><li>Choose a page such as About, Services, Projects, Articles, AI Chat, or Contact.</li><li>Use the browser Back button to return to the previous page.</li><li>Use Website Help in the footer to search a particular feature.</li></ol><p>On pages with a theme button, toggle the light/dark appearance. Your browser may also choose the initial theme from its saved preference or system setting.</p>`
        },
        {
          id: 'getting-started-steps',
          title: 'A simple first visit',
          body: `<ol><li>Complete the website’s human-verification challenge when it appears.</li><li>Review the cookie categories and accept the required settings to enter. Optional functional and analytics categories can be changed.</li><li>Explore the portfolio, or open Contact to ask about a project.</li><li>Open AI Chat to ask a portfolio question. Guest chat is available with a browser-tracked three-message allowance; create an account to save conversation history.</li></ol><p>Use <a href="#cookies-and-privacy">Cookie preferences and privacy controls</a> for details. Declining/exiting the gateway restricts website access until you verify and enter again.</p>`
        },
        {
          id: 'website-pages-overview',
          title: 'What pages are available?',
          body: `<ul><li><a href="/">Home</a>: the portfolio landing page and selected content.</li><li><a href="/about.html">About</a> and <a href="/services.html">Services</a>: background and service offerings.</li><li><a href="/now">Now</a>: a current snapshot of what I’m learning, building, and looking for.</li><li><a href="/projects.html">Projects</a>, <a href="/album.html">Album</a>, and <a href="/testimonials.html">Testimonials</a>: work, photos, and published recommendations.</li><li><a href="/articles">Articles</a>: searchable and filterable writing; each article has its own page.</li><li><a href="/chat">AI Chat</a>, <a href="/auth">Sign in</a>, and <a href="/contact.html">Contact</a>.</li><li><a href="/privacy">Privacy Policy</a>, <a href="/terms">Terms of Usage</a>, and this Help center.</li></ul><p>Unknown addresses show a branded not-found page. Legacy article URLs redirect to the current article routes.</p>`
        },
        {
          id: 'portfolio-guide-widget',
          title: 'Ask the floating Portfolio Guide',
          body: `<p>On public pages, choose the floating <strong>Ask me</strong> button to open the Portfolio Guide. It offers suggested questions and a small question field about Ghanashyam and the website. Its answers use curated portfolio facts and topic matching; it is not the general-purpose AI Chat.</p><ol><li>Open Ask me.</li><li>Choose a suggested question or type a short question.</li><li>Follow any page links in the answer.</li><li>Choose Full Chat if you need the separate AI assistant and its conversation tools.</li></ol>`
        }
      ]
    },
    {
      id: 'portfolio-pages',
      title: 'Pages and portfolio features',
      description: 'What you can view, search, submit, and share across the public pages.',
      icon: 'fa-layer-group',
      articles: [
        {
          id: 'home-about',
          title: 'Home and About pages',
          body: `<p>Home introduces the portfolio, may show availability and service highlights, and links to selected projects and articles. About presents the biography and background. Content is managed through the site’s content tools, so the visible details can change over time.</p><p>Use the navigation or the page links to continue to <a href="/services.html">Services</a>, <a href="/projects.html">Projects</a>, or <a href="/contact.html">Contact</a>.</p>`
        },
        {
          id: 'services',
          title: 'Explore Services',
          body: `<p>The Services page lists currently published services and their deliverables. A service may include a call to action configured by the site owner; it can open the contact page or another destination. The service list and availability may change.</p><ol><li>Open <a href="/services.html">Services</a>.</li><li>Review a service’s description and deliverables.</li><li>Follow its displayed call to action if you want to discuss the work.</li></ol>`
        },
        {
          id: 'projects',
          title: 'Browse projects and case studies',
          body: `<p>The Projects page shows published projects, technology tags, and case-study details when available. Project cards can include external live-project or source-code links. Selecting a project image opens an image-preview dialog.</p><ol><li>Open <a href="/projects.html">Projects</a>.</li><li>Review each card and its technology tags.</li><li>Select a project image to preview it; close the preview using its close control or your browser’s dialog controls.</li><li>Follow an external project or source link only if you want to leave this website.</li></ol>`
        },
        {
          id: 'album-testimonials',
          title: 'View the Album and Testimonials',
          body: `<p><a href="/album.html">Album</a> displays published photographs and captions. <a href="/testimonials.html">Testimonials</a> displays approved recommendations and has a public submission form. A newly submitted testimonial is pending review; submitting it does not publish it immediately.</p><p>Submit only content you are comfortable sharing for review. For changes to your submission, use the <a href="/contact.html">Contact</a> page.</p>`
        },
        {
          id: 'articles',
          title: 'Find, read, and comment on articles',
          body: `<p>The <a href="/articles">Articles</a> page lists published articles. Use its search, category filters, and pagination to narrow the list. An article page may include share/copy-link controls, a view count, approved comments, and a comment form.</p><ol><li>Search or choose a category on the article list.</li><li>Open an article to read its full text.</li><li>Use the share or copy-link action if you want to share it.</li><li>Submit a comment using the form. It must be approved before it appears publicly.</li></ol><p>Older article addresses are redirected to the current article routes.</p>`
        },
        {
          id: 'contact-form',
          title: 'Send a contact or project inquiry',
          body: `<p>Use the form on <a href="/contact.html">Contact</a> to send an inquiry. It may offer optional preferred date/time and detect your time zone. These details are a request only; submitting them does not create or confirm a booking. The inquiry is stored for review in the administrator’s messages inbox; the reviewed implementation does not send an automatic email reply.</p><ol><li>Open Contact and enter the requested details.</li><li>Describe what you would like to discuss and include relevant context.</li><li>Optionally request a preferred meeting time if the form offers that field.</li><li>Submit the form and keep a copy of any confirmation shown.</li></ol><p>The email currently displayed on the live Contact page is the source to use; contact details are configurable, so source defaults are not a guarantee of the deployed value.</p>`
        },
        {
          id: 'legal-pages',
          title: 'Read the Privacy Policy and Terms',
          body: `<p>The <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Usage</a> are available from the footer and from the cookie gateway. The gateway can show an in-place preview so you can review the documents without losing your verification state. The older addresses <code>/privacy-policy</code> and <code>/terms-of-use</code> redirect to the current pages.</p>`
        }
      ]
    },
    {
      id: 'ai-chat',
      title: 'AI Chat and assistant tools',
      description: 'Start a conversation, adjust its tools, and manage your chat history.',
      icon: 'fa-comments',
      articles: [
        {
          id: 'start-chat',
          title: 'Start a chat and send a message',
          body: `<ol><li>Open <a href="/chat">AI Chat</a> from the navigation or footer.</li><li>Type a question into the message field. For example: “Which projects use cloud technology?”</li><li>Select the send arrow, or press Enter. Use Shift + Enter to add a line break.</li><li>Read the response and any linked sources. AI responses can be inaccurate; verify important details.</li></ol><p>Guest chat is available without an account but has a three-message limit tracked in your browser. Sign in to use account-backed conversation history.</p>`
        },
        {
          id: 'chat-tools',
          title: 'Use the + tools menu',
          body: `<p>Select the <strong>+</strong> button beside the chat message field to open Chat tools. The menu keeps secondary controls inside the composer and shows the current web-search, mode, and reply-language settings.</p><ul><li><strong>Attach / Upload:</strong> select a supported file. PDF, DOCX, and XLSX documents and JPG, PNG, or WebP images are supported by the chat upload flow; the upload limit is 10 MB. An attachment is prepared for use with a message.</li><li><strong>Knowledge:</strong> open the personal-knowledge document manager. Adding documents to your private library requires signing in.</li><li><strong>Web Search:</strong> toggle live web lookup on or off. When search results are available, answers can include citations.</li><li><strong>Mode:</strong> choose Portfolio Assistant, Recruiter Copilot, or Study Mode. The mode changes the kind of assistance requested.</li><li><strong>Reply in:</strong> choose Auto, English, नेपाली, हिन्दी, Español, Français, Deutsch, 日本語, or 中文.</li></ul><p>Choose a quick action in the expandable Quick actions section to summarize, explain, translate, improve text, fix code, or enhance a prompt. Then type or paste the text to transform. Preferences are saved on this device and sync to your account when signed in.</p>`
        },
        {
          id: 'knowledge-documents',
          title: 'Manage personal knowledge documents',
          body: `<p>In AI Chat, open <strong>+</strong> and choose <strong>Knowledge</strong> to open the personal document panel. Signed-in users can add supported PDF, DOCX, and XLSX documents and manage documents in their account. The UI states that documents are stored to your account and sent to the AI provider only when used in a question. Chat attachments and knowledge-library uploads are separate workflows.</p><ol><li>Sign in to the AI assistant.</li><li>Open + → Knowledge.</li><li>Use Add document and select a supported file.</li><li>Wait for the upload status and review the document list.</li><li>Remove a saved document using its remove control if needed.</li></ol><p>If you are not signed in, the panel indicates that sign-in is required.</p>`
        },
        {
          id: 'chat-history',
          title: 'Save and organize chat conversations',
          body: `<p>Signed-in conversations are associated with your account. The chat history sidebar lets you start a new conversation and search, rename, pin, or delete saved conversations. Deleting a conversation removes it from the account history and cannot be undone. Guest chat is not account-backed conversation history.</p><ol><li>Sign in, then open the history sidebar.</li><li>Use its search to find a conversation.</li><li>Choose rename or pin on the conversation you want to organize.</li><li>Use delete only when you intend to remove it.</li></ol>`
        },
        {
          id: 'assistant-quick-actions',
          title: 'Apply a quick action to text',
          body: `<p>Open the + menu, expand <strong>Quick actions</strong>, and choose Summarize, Explain, Translate, Improve text, Fix code, or Enhance prompt. Then type or paste the text into the message box and send it. If there is already text in the box, choosing a quick action may send it immediately using that action. Select the active action again to clear it.</p>`
        },
        {
          id: 'voice-and-citations',
          title: 'Listen to an answer and check its sources',
          body: `<p>Assistant replies can include Listen controls when browser speech synthesis is available. Select Listen to hear a reply; select Stop to end playback. The spoken language follows the selected reply language where supported by the browser. Web-search citations appear only when live search succeeds and sources are returned; web search depends on production provider configuration. Always verify consequential information independently.</p>`
        },
        {
          id: 'chat-availability',
          title: 'What affects AI availability?',
          body: `<p>Provider-backed completions, embeddings, and web search require the server’s OpenRouter API key to be configured. If provider access is unavailable, the application can fall back to keyword retrieval; that fallback is not the same as full provider-backed chat or live web search. A signed-in user may also need to wait while a response is being generated.</p><p>If a chat response fails, try again later, check your connection, or use <a href="/contact.html">Contact</a> to report the page, approximate time, and steps. Do not include passwords or private keys.</p>`
        }
      ]
    },
    {
      id: 'accounts-settings',
      title: 'Accounts and settings',
      description: 'Understand registration, saved preferences, and what account controls are available.',
      icon: 'fa-user-gear',
      articles: [
        {
          id: 'create-account',
          title: 'Create an account or sign in',
          body: `<ol><li>Open <a href="/auth">Sign in</a> from the chat or its sign-in link.</li><li>Choose the registration option to create an account with the requested email and password, or enter your existing credentials to sign in.</li><li>Return to AI Chat to access account-backed conversations and personal knowledge features.</li></ol><p>The public UI reviewed does not provide a self-service password reset or profile/settings page. Do not assume an account deletion, password recovery, or profile edit control exists; contact the site owner for account help.</p>`
        },
        {
          id: 'assistant-preferences',
          title: 'Change assistant mode, language, and web search',
          body: `<ol><li>Open AI Chat, then select the + button.</li><li>Choose a Mode and reply language from their selectors.</li><li>Toggle Web Search to show On or Off.</li></ol><p>These choices are stored locally in the browser and, when signed in, are also synchronized with the account. Portfolio Assistant is the default mode, Auto is the default language, and web search defaults to On unless a saved preference overrides it.</p>`
        },
        {
          id: 'theme-preference',
          title: 'Change the site appearance',
          body: `<p>Pages with a theme control let you switch between light and dark appearance. The initial theme uses the saved <code>portfolio-theme</code> browser preference, or follows the system color preference when no choice is saved. The chat has its own dark appearance. Theme preference is stored on this device.</p>`
        },
        {
          id: 'account-limits',
          title: 'What is saved to my account or browser?',
          body: `<p>Signed-in chat history and personal knowledge documents are account-backed. Chat mode, reply language, and web-search choices are saved locally and sync to an account when available. The guest-chat message counter is stored in browser local storage; clearing browser data can reset this client-side counter. Do not treat that counter as a server-enforced quota.</p><p>The site does not expose every account-management API as a self-service screen. Ask through the <a href="/contact.html">Contact</a> page if you need an account change that is not offered in the interface.</p>`
        }
      ]
    },
    {
      id: 'privacy-and-cookies',
      title: 'Privacy and cookie preferences',
      description: 'Review the available consent choices and the site’s published privacy documents.',
      icon: 'fa-shield-halved',
      articles: [
        {
          id: 'cookies-and-privacy',
          title: 'Change cookie preferences',
          body: `<p>Select <strong>Cookie Settings</strong> or <strong>Cookie Preferences</strong> to reopen the gateway. Essential &amp; Security Cookies are required and cannot be switched off. The interface also offers independent toggles for AI Assistant &amp; Chat History (functional) and Performance &amp; Analytics.</p><ol><li>Open Cookie Settings from the floating control or Cookie Preferences in the footer.</li><li>Review the description under each category.</li><li>Adjust the optional categories you want to change.</li><li>Choose Save Preferences.</li></ol><p>The gateway also provides a human-verification challenge. Declining or exiting clears consent and restricts access until you complete verification and enter again. Use the linked <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Usage</a> for the full published documents.</p>`
        },
        {
          id: 'cookie-categories',
          title: 'What do the cookie categories mean?',
          body: `<ul><li><strong>Essential &amp; Security — always required:</strong> described in the consent interface as supporting authentication sessions, human-verification state, theme persistence, and CSRF protection.</li><li><strong>AI Assistant &amp; Chat History — optional:</strong> described as preserving persistent chat conversations, prompt memory, and drawer preferences while using the assistant.</li><li><strong>Performance &amp; Analytics — optional:</strong> described as anonymous visit counts, approximate visitor countries, and API latency metrics; country analytics are recorded only while enabled.</li></ul><p>Use the actual consent screen and the current <a href="/privacy">Privacy Policy</a> for authoritative, up-to-date details.</p>`
        },
        {
          id: 'privacy-controls',
          title: 'Where can I find privacy controls and policies?',
          body: `<p>The persistent Cookie Settings control opens the consent manager. The footer includes Cookie Preferences, <a href="/privacy">Privacy Policy</a>, and <a href="/terms">Terms of Usage</a>. In the chat, personal documents can be managed in the Knowledge panel; users can remove documents there. Conversation deletion is available in chat history. These controls are distinct: changing cookie consent is not the same as deleting account data.</p><p>For a privacy request not covered by a visible control, use the Contact page. Do not put sensitive credentials in a public inquiry.</p>`
        }
      ]
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting',
      description: 'Practical steps for common access, form, chat, and display problems.',
      icon: 'fa-screwdriver-wrench',
      articles: [
        {
          id: 'trouble-cookie-gate',
          title: 'I cannot get past the cookie or verification screen',
          body: `<ol><li>Complete the displayed human-verification challenge and wait for its verified state.</li><li>Choose Accept Cookies &amp; Enter Portfolio. The initial gateway requires verification before enabling this action.</li><li>If you chose Decline &amp; Exit, select Re-verify &amp; Enter Portfolio to try again.</li><li>If the challenge is not responding, reload the page and ensure JavaScript is enabled.</li><li>Check that your browser permits the site’s essential storage for consent and verification.</li></ol><p>Optional cookie preferences are not the required verification step.</p>`
        },
        {
          id: 'trouble-search-help',
          title: 'Help search did not find my topic',
          body: `<p>Search matches the text of the published help articles. Try a shorter phrase or a related word, such as “chat”, “conversation”, or “history”. Clear the search to browse every category. If the topic is not covered, use the Contact form and describe the page and action you need help with.</p>`
        },
        {
          id: 'trouble-chat',
          title: 'Chat does not send a message or show a response',
          body: `<ol><li>Check your internet connection and reload AI Chat.</li><li>For a guest chat, note that the browser-tracked allowance is three messages; sign in for account-backed chat.</li><li>Check that the message is not empty and that a response is not already in progress.</li><li>Provider-backed answers and web search require server-side AI provider configuration and may be temporarily unavailable.</li><li>For an uploaded document, check its file type and the 10 MB limit; sign in for personal knowledge uploads.</li></ol><p>If the problem continues, use Contact and describe the error and steps. Never share a password, authentication token, or API key.</p>`
        },
        {
          id: 'trouble-account',
          title: 'I cannot sign in or find a password-reset option',
          body: `<p>Check the email address and password you entered, then try again. The reviewed public sign-in page does not show a self-service password reset or account-profile screen. If you still cannot access an account, contact the site owner using the published Contact page. Do not send your password in that message.</p>`
        },
        {
          id: 'trouble-submissions',
          title: 'My contact, comment, or testimonial is not visible',
          body: `<p>Contact inquiries are stored for review in the administrator’s messages inbox; a public confirmation does not imply an automatic email reply. Comments on articles and new testimonials require moderation before public display. If a submission seems to have failed, check for the form’s confirmation or error message and submit once more if needed; avoid sending duplicate copies. For follow-up, use Contact.</p>`
        },
        {
          id: 'trouble-layout',
          title: 'A page or control looks incomplete',
          body: `<ol><li>Reload the page and give its content a moment to load.</li><li>Check the network connection and try another current browser.</li><li>Allow JavaScript and the site’s required storage; the portfolio uses client-side interactions and a consent gateway.</li><li>If an external project, booking, or social link fails, that external destination may be unavailable or changed.</li><li>Report the page URL and steps using the Contact form.</li></ol>`
        }
      ]
    },
    {
      id: 'frequently-asked-questions',
      title: 'Frequently asked questions',
      description: 'Short answers to common questions about the portfolio and its forms.',
      icon: 'fa-circle-question',
      articles: [
        {
          id: 'faq-account-cost',
          title: 'Do I need an account to browse or use AI Chat?',
          body: `<p>Public portfolio pages are for browsing. AI Chat also offers guest use, with a three-message allowance tracked by the browser. Signing in enables account-backed conversations and personal knowledge features.</p><p>See <a href="#start-chat">Start a chat</a> and <a href="#create-account">Create an account</a>.</p>`
        },
        {
          id: 'faq-email-response',
          title: 'Will my contact inquiry receive an email reply?',
          body: `<p>The reviewed contact form implementation stores inquiries for the administrator’s inbox; it does not send an automatic email reply. The Contact page may display a typical response-time message, but sending a form does not guarantee a specific reply time.</p>`
        },
        {
          id: 'faq-booking',
          title: 'Does requesting a meeting book an appointment?',
          body: `<p>No. If the Contact form offers a preferred date and time, it records your preference as a request. It does not confirm or book an appointment. A separate booking link may be shown if one is configured.</p>`
        },
        {
          id: 'faq-submissions',
          title: 'Why is my comment or testimonial not public?',
          body: `<p>Article comments and public testimonial submissions are moderated. New submissions are pending review and appear publicly only after approval.</p>`
        },
        {
          id: 'faq-support-contact',
          title: 'How do I reach support?',
          body: `<p>There is no separate helpdesk address configured in the reviewed source. Use the <a href="/contact.html">Contact form</a> and follow the current contact details shown on that page. The seeded default email is ghanashyambudhathoki04@gmail.com, but administrator settings can change the live contact address; the displayed value on Contact is authoritative.</p>`
        }
      ]
    },
    {
      id: 'contact-and-support',
      title: 'Contact and support',
      description: 'How to ask for help and what details are useful to include.',
      icon: 'fa-life-ring',
      articles: [
        {
          id: 'request-help',
          title: 'Report a problem or ask a question',
          body: `<p>Use the <a href="/contact.html">Contact form</a>. Include the page address, what you were trying to do, the steps leading to the problem, and any non-sensitive error text. Remove passwords, authentication tokens, private documents, and API keys before sending.</p><p>The reviewed code contains no separate helpdesk email or feedback submission endpoint. The “Was this helpful?” response below each article is stored only in your current browser and is not sent to the website.</p>`
        }
      ]
    }
  ];

  const categoryLinks = document.getElementById('helpCategoryLinks');
  const categoriesRoot = document.getElementById('helpCategories');
  const searchInput = document.getElementById('helpSearch');
  const searchForm = document.getElementById('helpSearchForm');
  const clearSearchButton = document.getElementById('helpSearchClear');
  const emptyClearButton = document.getElementById('helpEmptyClear');
  const resultsSummary = document.getElementById('helpResultsSummary');
  const emptyState = document.getElementById('helpEmptyState');
  const errorState = document.getElementById('helpErrorState');
  const retryButton = document.getElementById('helpRetry');
  const feedbackStorageKey = 'website_help_feedback_v1';

  function renderFeedback(articleId) {
    return `<div class="help-feedback" data-article-feedback="${articleId}">
      <span>Was this helpful?</span>
      <button type="button" data-feedback="yes" aria-pressed="false">Yes</button>
      <button type="button" data-feedback="no" aria-pressed="false">Not yet</button>
      <span class="help-feedback-message" role="status" hidden></span>
    </div>`;
  }

  function renderCategory(section) {
    const articles = section.articles.map(article => `
      <details class="help-article" id="${article.id}" data-help-article>
        <summary>${article.title}</summary>
        <div class="help-article-body">${article.body}${renderFeedback(article.id)}</div>
      </details>
    `).join('');

    return `<section class="help-category" id="${section.id}" data-help-category aria-labelledby="${section.id}-title">
      <header class="help-category-heading">
        <span class="help-category-icon"><i class="fa-solid ${section.icon}" aria-hidden="true"></i></span>
        <div><h2 id="${section.id}-title">${section.title}</h2><p>${section.description}</p></div>
      </header>
      <div class="help-article-list">${articles}</div>
    </section>`;
  }

  function loadFeedback() {
    try {
      const stored = localStorage.getItem(feedbackStorageKey);
      const parsed = stored ? JSON.parse(stored) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function updateFeedbackStates() {
    const feedback = loadFeedback();
    document.querySelectorAll('[data-article-feedback]').forEach(group => {
      const vote = feedback[group.dataset.articleFeedback];
      group.querySelectorAll('[data-feedback]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.feedback === vote));
      });
      const message = group.querySelector('.help-feedback-message');
      if (vote && message) {
        message.textContent = 'Thanks for your feedback. It stays in this browser and is not sent.';
        message.hidden = false;
      }
    });
  }

  function renderHelp() {
    if (!categoriesRoot || !categoryLinks) throw new Error('Help content containers are missing.');
    categoriesRoot.innerHTML = HELP_SECTIONS.map(renderCategory).join('');
    categoryLinks.innerHTML = HELP_SECTIONS.map(section =>
      `<a class="help-toc-link" href="#${section.id}">${section.title}</a>`
    ).join('');
    categoriesRoot.setAttribute('aria-busy', 'false');
    errorState.hidden = true;
    updateFeedbackStates();
    filterHelpArticles();
  }

  function filterHelpArticles() {
    if (!categoriesRoot || !searchInput) return;
    const query = searchInput.value.trim().toLocaleLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    let visibleArticleCount = 0;

    categoriesRoot.querySelectorAll('[data-help-category]').forEach(section => {
      let sectionCount = 0;
      section.querySelectorAll('[data-help-article]').forEach(article => {
        const text = `${article.querySelector('summary')?.textContent || ''} ${article.textContent || ''} ${section.querySelector('h2')?.textContent || ''}`.toLocaleLowerCase();
        const matches = terms.every(term => text.includes(term));
        article.hidden = !matches;
        if (matches) {
          sectionCount += 1;
          if (query) article.open = true;
        }
      });
      section.hidden = sectionCount === 0;
      visibleArticleCount += sectionCount;
    });

    const hasQuery = Boolean(query);
    emptyState.hidden = visibleArticleCount > 0;
    clearSearchButton.hidden = !hasQuery;
    resultsSummary.textContent = hasQuery
      ? `${visibleArticleCount} ${visibleArticleCount === 1 ? 'article' : 'articles'} found`
      : `${HELP_SECTIONS.reduce((sum, section) => sum + section.articles.length, 0)} guides across ${HELP_SECTIONS.length} topics`;

    categoryLinks?.querySelectorAll('.help-toc-link').forEach(link => {
      const target = document.getElementById(link.hash.slice(1));
      link.hidden = Boolean(target?.hidden);
    });
  }

  function clearSearch() {
    if (!searchInput) return;
    searchInput.value = '';
    filterHelpArticles();
    searchInput.focus();
  }

  function submitFeedback(button) {
    const group = button.closest('[data-article-feedback]');
    if (!group) return;
    const articleId = group.dataset.articleFeedback;
    const vote = button.dataset.feedback;
    const feedback = loadFeedback();
    feedback[articleId] = vote;
    try {
      localStorage.setItem(feedbackStorageKey, JSON.stringify(feedback));
    } catch {
      // The current-page confirmation still works if browser storage is unavailable.
    }
    group.querySelectorAll('[data-feedback]').forEach(choice => {
      choice.setAttribute('aria-pressed', String(choice === button));
    });
    const message = group.querySelector('.help-feedback-message');
    if (message) {
      message.textContent = 'Thanks for your feedback. It stays in this browser and is not sent.';
      message.hidden = false;
    }
  }

  function initialize() {
    try {
      if (categoriesRoot) categoriesRoot.setAttribute('aria-busy', 'true');
      renderHelp();
    } catch (error) {
      console.error('Website Help could not be initialized:', error);
      categoriesRoot?.replaceChildren();
      emptyState.hidden = true;
      errorState.hidden = false;
    }

    searchForm?.addEventListener('submit', event => event.preventDefault());
    searchInput?.addEventListener('input', filterHelpArticles);
    clearSearchButton?.addEventListener('click', clearSearch);
    emptyClearButton?.addEventListener('click', clearSearch);
    retryButton?.addEventListener('click', () => window.location.reload());
    document.querySelectorAll('[data-help-query]').forEach(button => {
      button.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = button.dataset.helpQuery || '';
        filterHelpArticles();
        searchInput.focus();
      });
    });
    categoriesRoot?.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const feedbackButton = event.target.closest('[data-feedback]');
      if (feedbackButton) {
        submitFeedback(feedbackButton);
        return;
      }
      const relatedLink = event.target.closest('a[href^="#"]');
      if (!relatedLink) return;
      const target = document.getElementById(relatedLink.hash.slice(1));
      if (target?.matches('[data-help-article]')) {
        target.open = true;
      }
    });

    if ('IntersectionObserver' in window && categoryLinks) {
      const tocObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          categoryLinks.querySelectorAll('.help-toc-link').forEach(link => {
            if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        });
      }, { rootMargin: '-20% 0px -70% 0px' });
      categoriesRoot?.querySelectorAll('[data-help-category]').forEach(section => tocObserver.observe(section));
    }
  }

  document.addEventListener('DOMContentLoaded', initialize, { once: true });
})();
