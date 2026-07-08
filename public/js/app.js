// Application State
const state = {
  user: null,
  token: null,
  posts: [],
  currentPost: null,
  searchQuery: '',
  currentCategory: 'All'
};

// Check local storage for existing session
const loadSession = () => {
  const token = localStorage.getItem('aether_token');
  const user = localStorage.getItem('aether_user');
  
  if (token && user) {
    state.token = token;
    state.user = JSON.parse(user);
    updateNavigation();
  }
};

// Save session
const saveSession = (token, user) => {
  localStorage.setItem('aether_token', token);
  localStorage.setItem('aether_user', JSON.stringify(user));
  state.token = token;
  state.user = user;
  updateNavigation();
};

// Clear session
const clearSession = () => {
  localStorage.removeItem('aether_token');
  localStorage.removeItem('aether_user');
  state.token = null;
  state.user = null;
  updateNavigation();
  showToast('Logged out successfully', 'success');
  window.location.hash = '#';
};

// Update Navigation Links based on Auth State
const updateNavigation = () => {
  const authLinks = document.querySelectorAll('.auth-only');
  const navActions = document.getElementById('nav-actions');

  if (state.user) {
    // Show auth-only links (e.g. Write post)
    authLinks.forEach(link => link.classList.remove('hidden'));
    
    // Get first two characters of username for avatar
    const initials = state.user.username.slice(0, 2).toUpperCase();
    const avatarGradient = state.user.avatar || 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)';

    navActions.innerHTML = `
      <div class="user-menu" id="user-menu-trigger">
        <div class="user-profile-trigger">
          <div class="avatar-circle" style="background: ${avatarGradient}">
            ${initials}
          </div>
          <span class="nav-username">${state.user.username}</span>
          <i class="fa-solid fa-chevron-down" style="font-size: 0.8rem; opacity: 0.7;"></i>
        </div>
        <div class="user-dropdown" id="user-dropdown">
          <button class="dropdown-item" onclick="window.location.hash = '#write'"><i class="fa-solid fa-pen-nib"></i> New Article</button>
          <button class="dropdown-item danger" id="btn-logout"><i class="fa-solid fa-right-from-bracket"></i> Sign Out</button>
        </div>
      </div>
    `;

    // Dropdown toggle logic
    const trigger = document.getElementById('user-menu-trigger');
    const dropdown = document.getElementById('user-dropdown');
    
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
    });

    document.addEventListener('click', () => {
      dropdown.classList.remove('show');
    });

    document.getElementById('btn-logout').addEventListener('click', (e) => {
      e.stopPropagation();
      clearSession();
    });

  } else {
    // Hide auth-only links
    authLinks.forEach(link => link.classList.add('hidden'));
    navActions.innerHTML = `<a href="#auth" class="btn btn-primary" id="btn-login-nav">Sign In</a>`;
  }
};

// Toast System
const showToast = (message, type = 'info') => {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = '<i class="fa-solid fa-circle-info"></i>';
  if (type === 'success') icon = '<i class="fa-solid fa-circle-check"></i>';
  if (type === 'error') icon = '<i class="fa-solid fa-circle-exclamation"></i>';

  toast.innerHTML = `${icon} <span>${message}</span>`;
  container.appendChild(toast);

  // Trigger reflow to enable transition
  toast.offsetHeight;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
    toast.addEventListener('transitionend', () => toast.remove());
  }, 4000);
};

// API Fetch Wrapper
const apiFetch = async (url, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong');
    }
    return data;
  } catch (err) {
    throw err;
  }
};

// Markdown Parser Helper
const parseMarkdown = (text) => {
  if (!text) return '';
  
  // Escape HTML to prevent XSS (allowing markdown tags)
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks ( ```lang ... ``` )
  html = html.replace(/```([\s\S]*?)```/gm, (match, p1) => {
    return `<pre><code>${p1.trim()}</code></pre>`;
  });

  // Inline Code ( `code` )
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');

  // Blockquotes ( > text )
  html = html.replace(/^&gt;\s+(.*)$/gim, '<blockquote>$1</blockquote>');

  // Headers ( ###, ##, # )
  html = html.replace(/^### (.*)$/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*)$/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*)$/gim, '<h1>$1</h1>');

  // Bold ( **text** )
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Lists ( - item )
  html = html.replace(/^\-\s+(.*)$/gim, '<li>$1</li>');

  // Paragraphs - double linebreaks
  html = html.replace(/\n\n/g, '</p><p>');

  // Wrap body in p tags
  html = '<p>' + html + '</p>';

  // Clean up p tag nesting around block structures
  html = html.replace(/<p><(blockquote|pre|h2|h3|li)/g, '<$1');
  html = html.replace(/<\/(blockquote|pre|h2|h3|li)><\/p>/g, '</$1>');
  
  // Wrap list items in <ul>
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
  
  // Clean up empty paras
  html = html.replace(/<p><\/p>/g, '');

  return html;
};

// Calculate relative time (e.g. "2 hours ago")
const formatRelativeTime = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

// ========================================================
// ROUTER & VIEW RENDERING
// ========================================================

const appContainer = document.getElementById('app');

const showLoader = () => {
  appContainer.innerHTML = `
    <div class="loader-container">
      <div class="loader"></div>
    </div>
  `;
};

// 1. HOME VIEW
const renderHomeView = async () => {
  showLoader();
  try {
    // Fetch posts with active query strings
    let url = '/api/posts';
    const params = [];
    if (state.currentCategory && state.currentCategory !== 'All') {
      params.push(`category=${encodeURIComponent(state.currentCategory)}`);
    }
    if (state.searchQuery) {
      params.push(`search=${encodeURIComponent(state.searchQuery)}`);
    }
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    state.posts = await apiFetch(url);

    // Load home template
    const template = document.getElementById('tpl-home').content.cloneNode(true);
    appContainer.innerHTML = '';
    appContainer.appendChild(template);

    // Setup Category click listeners
    const categoryContainer = document.getElementById('categories-container');
    categoryContainer.querySelectorAll('.pill').forEach(pill => {
      const cat = pill.dataset.category;
      if (cat === state.currentCategory) {
        pill.classList.add('active');
      } else {
        pill.classList.remove('active');
      }

      pill.addEventListener('click', () => {
        state.currentCategory = cat;
        renderHomeView();
      });
    });

    // Setup Search box
    const searchInput = document.getElementById('search-input');
    searchInput.value = state.searchQuery;
    
    // Simple debounce search
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      state.searchQuery = e.target.value;
      searchTimeout = setTimeout(() => {
        renderHomeView();
      }, 400);
    });

    const posts = state.posts;
    const featuredContainer = document.getElementById('featured-post-container');
    const gridContainer = document.getElementById('posts-grid-container');
    const noResults = document.getElementById('no-results-message');

    if (posts.length === 0) {
      featuredContainer.classList.add('hidden');
      gridContainer.innerHTML = '';
      noResults.classList.remove('hidden');
      return;
    }

    noResults.classList.add('hidden');

    // Split featured post and rest (only display featured when no filters are active)
    let displayFeatured = !state.searchQuery && state.currentCategory === 'All';
    let startIndex = 0;

    if (displayFeatured && posts.length > 0) {
      const featured = posts[0];
      startIndex = 1;
      const initials = featured.author_name.slice(0,2).toUpperCase();

      featuredContainer.innerHTML = `
        <div class="featured-card glass-panel">
          <div class="featured-cover" style="background: ${featured.cover_image}">
            <div class="featured-cover-overlay">
              <i class="fa-solid fa-shapes"></i>
            </div>
          </div>
          <div class="featured-content">
            <div class="post-meta-row">
              <span class="category-tag">${featured.category}</span>
              <span>•</span>
              <span>${featured.read_time} min read</span>
              <span>•</span>
              <span>${formatRelativeTime(featured.created_at)}</span>
            </div>
            <a href="#post/${featured.slug}"><h2 class="featured-title">${featured.title}</h2></a>
            <p class="featured-excerpt">${featured.content.split('\n')[0]}</p>
            <div class="author-info">
              <div class="author-avatar" style="background: ${featured.author_avatar}">
                ${initials}
              </div>
              <span class="author-name">${featured.author_name}</span>
            </div>
          </div>
        </div>
      `;
      featuredContainer.classList.remove('hidden');
    } else {
      featuredContainer.classList.add('hidden');
    }

    // Render Grid
    gridContainer.innerHTML = '';
    const gridPosts = displayFeatured ? posts.slice(startIndex) : posts;

    if (gridPosts.length === 0 && !displayFeatured) {
      noResults.classList.remove('hidden');
      return;
    }

    gridPosts.forEach(post => {
      const initials = post.author_name.slice(0, 2).toUpperCase();
      const card = document.createElement('div');
      card.className = 'post-card glass-panel';
      card.innerHTML = `
        <div class="card-cover" style="background: ${post.cover_image}">
          <div class="card-cover-overlay">
            <i class="fa-solid fa-cubes"></i>
          </div>
        </div>
        <div class="card-content">
          <div class="post-meta-row">
            <span class="category-tag">${post.category}</span>
            <span>•</span>
            <span>${post.read_time} min read</span>
          </div>
          <a href="#post/${post.slug}"><h3 class="card-title">${post.title}</h3></a>
          <p class="card-excerpt">${post.content.split('\n')[0]}</p>
          <div class="post-meta-row" style="margin-top: auto; margin-bottom: 0; padding-top: 1rem; border-top: 1px solid var(--border-color); display: flex; justify-content: space-between; width: 100%;">
            <div class="author-info">
              <div class="author-avatar" style="background: ${post.author_avatar}; width: 28px; height: 28px; font-size: 0.75rem;">
                ${initials}
              </div>
              <span class="author-name" style="font-size: 0.85rem;">${post.author_name}</span>
            </div>
            <span style="font-size: 0.8rem;"><i class="fa-regular fa-comment"></i> ${post.comment_count}</span>
          </div>
        </div>
      `;
      gridContainer.appendChild(card);
    });

  } catch (err) {
    showToast('Failed to load feed: ' + err.message, 'error');
    console.error(err);
  }
};

// 2. POST DETAIL VIEW
const renderPostDetailView = async (slug) => {
  showLoader();
  try {
    const data = await apiFetch(`/api/posts/${slug}`);
    state.currentPost = data.post;
    const comments = data.comments;

    const template = document.getElementById('tpl-post-detail').content.cloneNode(true);
    appContainer.innerHTML = '';
    appContainer.appendChild(template);

    // Render Article content
    const articleContainer = document.getElementById('detail-article-container');
    const initials = state.currentPost.author_name.slice(0, 2).toUpperCase();
    const isAuthor = state.user && state.user.id === state.currentPost.author_id;

    articleContainer.innerHTML = `
      <div class="post-header">
        <div class="post-meta-row">
          <span class="category-tag">${state.currentPost.category}</span>
          <span>•</span>
          <span>${state.currentPost.read_time} min read</span>
          <span>•</span>
          <span>${new Date(state.currentPost.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <h1 class="detail-title">${state.currentPost.title}</h1>
        
        <div class="author-info">
          <div class="author-avatar" style="background: ${state.currentPost.author_avatar}">
            ${initials}
          </div>
          <div>
            <div class="author-name" style="font-size: 1rem;">${state.currentPost.author_name}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">Author</div>
          </div>
        </div>
      </div>

      <div class="detail-cover" style="background: ${state.currentPost.cover_image}"></div>

      <div class="post-body">
        ${parseMarkdown(state.currentPost.content)}
      </div>

      ${isAuthor ? `
        <div class="post-actions">
          <button class="btn btn-secondary" id="btn-edit-post"><i class="fa-solid fa-pen"></i> Edit Article</button>
          <button class="btn btn-danger" id="btn-delete-post"><i class="fa-solid fa-trash"></i> Delete</button>
        </div>
      ` : ''}
    `;

    // Hook up author actions
    if (isAuthor) {
      document.getElementById('btn-edit-post').addEventListener('click', () => {
        window.location.hash = `#edit/${state.currentPost.id}`;
      });

      document.getElementById('btn-delete-post').addEventListener('click', async () => {
        if (confirm('Are you sure you want to delete this publication? This action is permanent.')) {
          try {
            await apiFetch(`/api/posts/${state.currentPost.id}`, { method: 'DELETE' });
            showToast('Publication deleted successfully', 'success');
            window.location.hash = '#';
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    }

    // Render Comments Section
    document.getElementById('comments-count').textContent = comments.length;
    const commentFormContainer = document.getElementById('comment-form-container');
    const commentsFeed = document.getElementById('comments-feed-container');

    // Comment input state based on auth
    if (state.user) {
      commentFormContainer.innerHTML = `
        <form class="comment-form" id="comment-form">
          <textarea class="comment-textarea" placeholder="Share your perspective on this topic..." required></textarea>
          <div style="display: flex; justify-content: flex-end;">
            <button type="submit" class="btn btn-primary"><i class="fa-solid fa-paper-plane"></i> Post Comment</button>
          </div>
        </form>
      `;

      // Handle post comment
      document.getElementById('comment-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const textarea = e.target.querySelector('textarea');
        const content = textarea.value;
        
        try {
          const newComment = await apiFetch(`/api/posts/${state.currentPost.id}/comments`, {
            method: 'POST',
            body: JSON.stringify({ content })
          });
          
          showToast('Comment posted', 'success');
          textarea.value = '';
          
          // Re-render only post details to fetch comments list
          renderPostDetailView(slug);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });

    } else {
      commentFormContainer.innerHTML = `
        <div class="comment-login-cta">
          <p>Please <a href="#auth">Sign In</a> to share your perspective in the discussion.</p>
        </div>
      `;
    }

    // Render comments feed list
    commentsFeed.innerHTML = '';
    if (comments.length === 0) {
      commentsFeed.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1.5rem;">No opinions shared yet. Be the first to join the conversation.</p>';
      return;
    }

    comments.forEach(comment => {
      const commentInitials = comment.author_name.slice(0, 2).toUpperCase();
      const canDelete = state.user && (state.user.id === comment.author_id || state.user.id === state.currentPost.author_id);
      
      const card = document.createElement('div');
      card.className = 'comment-card';
      card.innerHTML = `
        <div class="author-avatar" style="background: ${comment.author_avatar}; width: 34px; height: 34px; font-size: 0.8rem;">
          ${commentInitials}
        </div>
        <div style="flex-grow: 1;">
          <div class="comment-header-row">
            <div class="comment-meta">
              <span class="comment-author-name">${comment.author_name}</span>
              <span style="font-size: 0.75rem; opacity: 0.4;">•</span>
              <span class="comment-date">${formatRelativeTime(comment.created_at)}</span>
            </div>
          </div>
          <div class="comment-content">${comment.content}</div>
        </div>
        ${canDelete ? `
          <div class="comment-actions">
            <button class="btn-delete-comment" data-comment-id="${comment.id}" title="Remove Comment">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        ` : ''}
      `;
      commentsFeed.appendChild(card);
    });

    // Wire up delete comment actions
    commentsFeed.querySelectorAll('.btn-delete-comment').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const commentId = e.currentTarget.dataset.commentId;
        if (confirm('Delete this comment?')) {
          try {
            await apiFetch(`/api/comments/${commentId}`, { method: 'DELETE' });
            showToast('Comment removed', 'success');
            renderPostDetailView(slug);
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });

  } catch (err) {
    showToast('Failed to load article details: ' + err.message, 'error');
    console.error(err);
  }
};

// 3. EDITOR VIEW (Write & Edit)
const renderEditorView = async (postId = null) => {
  // If not logged in, redirect
  if (!state.user) {
    showToast('Please sign in to access the creation workspace.', 'error');
    window.location.hash = '#auth';
    return;
  }

  showLoader();
  try {
    let editPost = null;
    if (postId) {
      // Find the post
      const data = await apiFetch(`/api/posts`);
      editPost = data.find(p => p.id === parseInt(postId));
      
      if (!editPost) {
        showToast('Publication not found', 'error');
        window.location.hash = '#';
        return;
      }

      if (editPost.author_id !== state.user.id) {
        showToast('Access denied. You are not the author of this post.', 'error');
        window.location.hash = '#';
        return;
      }
    }

    const template = document.getElementById('tpl-editor').content.cloneNode(true);
    appContainer.innerHTML = '';
    appContainer.appendChild(template);

    const form = document.getElementById('editor-form');
    const headerTitle = document.getElementById('editor-title');
    const submitBtn = document.getElementById('btn-save-post');
    const coverPreview = document.getElementById('cover-preview');

    if (postId && editPost) {
      headerTitle.textContent = 'Edit Publication';
      submitBtn.textContent = 'Save Changes';
      
      form.elements.title.value = editPost.title;
      form.elements.category.value = editPost.category;
      form.elements.content.value = editPost.content;
      coverPreview.style.background = editPost.cover_image;
      coverPreview.innerHTML = `<i class="fa-solid fa-image" style="font-size: 1.2rem;"></i> Current Visual`;
    } else {
      // Create random gradient for visual representation
      const gradients = [
        'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #30cfd0 0%, #330867 100%)'
      ];
      const randomGradient = gradients[Math.floor(Math.random() * gradients.length)];
      coverPreview.style.background = randomGradient;
      coverPreview.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> Generated Visual`;
    }

    // Dynamic cover preview on category change (just aesthetics)
    const categorySelect = form.elements.category;
    categorySelect.addEventListener('change', (e) => {
      const val = e.target.value;
      let grad = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
      if (val === 'Technology') grad = 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
      if (val === 'Coding') grad = 'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)';
      if (val === 'Design') grad = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
      coverPreview.style.background = grad;
    });

    // Form submission
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const payload = {
        title: form.elements.title.value,
        category: form.elements.category.value,
        content: form.elements.content.value
      };

      try {
        let response;
        if (postId) {
          response = await apiFetch(`/api/posts/${postId}`, {
            method: 'PUT',
            body: JSON.stringify(payload)
          });
          showToast('Publication updated successfully', 'success');
        } else {
          response = await apiFetch('/api/posts', {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          showToast('Publication published successfully', 'success');
        }
        
        // Go to detail page of the post
        window.location.hash = `#post/${response.post.slug}`;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

  } catch (err) {
    showToast('Failed to initialize editor: ' + err.message, 'error');
  }
};

// 4. AUTH VIEW (Login & Register)
const renderAuthView = () => {
  // If already logged in, redirect
  if (state.user) {
    window.location.hash = '#';
    return;
  }

  const template = document.getElementById('tpl-auth').content.cloneNode(true);
  appContainer.innerHTML = '';
  appContainer.appendChild(template);

  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  // Handle Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      emailOrUsername: loginForm.elements.emailOrUsername.value,
      password: loginForm.elements.password.value
    };

    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      showToast(`Welcome back, ${data.user.username}!`, 'success');
      saveSession(data.token, data.user);
      
      // Go home
      window.location.hash = '#';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Handle Registration
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      username: registerForm.elements.username.value,
      email: registerForm.elements.email.value,
      password: registerForm.elements.password.value
    };

    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      showToast('Registration successful! Welcome to Aether.', 'success');
      saveSession(data.token, data.user);
      
      // Go home
      window.location.hash = '#';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
};

// Toggle Auth Tabs (Sign In / Register)
window.toggleAuthTab = (tab) => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
  } else {
    loginForm.classList.add('hidden');
    registerForm.classList.remove('hidden');
    tabLogin.classList.remove('active');
    tabRegister.classList.add('active');
  }
};

// ========================================================
// CORE ROUTER & INITS
// ========================================================

const router = () => {
  const hash = window.location.hash;
  
  if (hash === '' || hash === '#') {
    renderHomeView();
  } else if (hash.startsWith('#post/')) {
    const slug = hash.replace('#post/', '');
    renderPostDetailView(slug);
  } else if (hash === '#write') {
    renderEditorView();
  } else if (hash.startsWith('#edit/')) {
    const id = hash.replace('#edit/', '');
    renderEditorView(id);
  } else if (hash === '#auth') {
    renderAuthView();
  } else {
    // 404 fallback
    appContainer.innerHTML = `
      <div style="text-align: center; padding: 4rem 2rem;">
        <h2 style="font-family: var(--font-title); font-size: 2.5rem; margin-bottom: 1rem;">Workspace Not Found</h2>
        <p style="color: var(--text-muted); margin-bottom: 2rem;">The coordinates you entered do not match a valid publication space.</p>
        <a href="#" class="btn btn-primary"><i class="fa-solid fa-house"></i> Return to Feed</a>
      </div>
    `;
  }
};

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  loadSession();
  router();
  window.addEventListener('hashchange', router);
  
  // Update header active link visual style on click
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash;
    const navHome = document.getElementById('nav-home');
    const navWrite = document.getElementById('nav-write');

    if (hash === '' || hash === '#') {
      navHome.classList.add('active');
      if (navWrite) navWrite.classList.remove('active');
    } else if (hash === '#write') {
      if (navWrite) navWrite.classList.add('active');
      navHome.classList.remove('active');
    } else {
      navHome.classList.remove('active');
      if (navWrite) navWrite.classList.remove('active');
    }
  });
});
