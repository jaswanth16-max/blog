const express = require('express');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'aether_secret_key_1337_web_blog_app';

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database Setup
const dbPath = path.join(__dirname, 'database.db');
const db = new DatabaseSync(dbPath);

// Initialize Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    avatar TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    cover_image TEXT,
    read_time INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(author_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    author_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY(author_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access denied. Token missing.' });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Invalid or expired token.' });
  }
};

// Seed initial data if tables are empty
const seedDatabase = () => {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount === 0) {
    console.log('Seeding database with default users and posts...');
    
    // Hash password for default users
    const hashedPwd = bcrypt.hashSync('password123', 10);
    
    // Insert Users
    const insertUser = db.prepare(`
      INSERT INTO users (username, email, password_hash, avatar) 
      VALUES (?, ?, ?, ?)
    `);
    
    insertUser.run('sarah_dev', 'sarah@aether.io', hashedPwd, 'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)');
    insertUser.run('alex_design', 'alex@aether.io', hashedPwd, 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)');
    insertUser.run('elena_code', 'elena@aether.io', hashedPwd, 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)');
    
    // Insert Posts
    const insertPost = db.prepare(`
      INSERT INTO posts (author_id, title, slug, content, category, cover_image, read_time)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    // Post 1
    insertPost.run(
      1,
      'The Future of Web Design: Glassmorphism and Beyond',
      'future-of-web-design-glassmorphism',
      `Web design is constantly evolving, blending technological possibilities with aesthetic trends to create experiences that are both functional and delightful. Recently, one trend has stood out, capturing the imagination of designers worldwide: **Glassmorphism**.

### What is Glassmorphism?
Glassmorphism is a design style characterized by a translucent or frosted-glass aesthetic. Its defining features include:
- **Translucency**: Multi-layered interfaces with objects floating in space.
- **Glass-like styling**: Subtle white borders to define shapes, combined with soft shadows.
- **Vibrant Background Colors**: Crucial for showing off the frosted glass effect.
- **Background Blur**: Using properties like \`backdrop-filter: blur()\` to blur elements behind the surface.

### Why It Matters
In a world saturated with flat, minimalist interfaces, Glassmorphism introduces depth, hierarchy, and realism without sacrificing the simplicity we've come to appreciate. It creates a physical sense of space. By stacking layers on top of each other, developers can direct a user's attention where it belongs: to the foreground element.

### Best Practices for Glassmorphism
1. **Contrast is King**: Ensure text overlays have high contrast. Use dark text on light glass panels, and white text on dark glass panels.
2. **Limit Its Use**: Don't make everything look like glass. Use it for highlights, modal overlays, cards, and sidebars.
3. **Use Vibrant Gradients**: The background needs to have color changes so the blur effect actually has something to blur!

As we look toward the future, we will see these translucent components combined with **micro-interactions** and **spatial computing**. Interfaces will feel more alive, tactile, and integrated with the environment.`,
      'Design',
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      4
    );

    // Post 2
    insertPost.run(
      2,
      'Building Resilient APIs with Node.js and Native SQLite',
      'building-resilient-apis-nodejs-sqlite',
      `For years, setting up a database for a Node.js project meant reaching for external libraries like \`sqlite3\`, \`better-sqlite3\`, or configuring heavy server databases like PostgreSQL. While those options remain powerful, **Node.js 22 introduced a game-changer: native SQLite support via the \`node:sqlite\` module.**

In this post, we'll cover how you can build lightweight, high-performance, and resilient APIs using this built-in database driver.

### The Benefits of Built-In SQLite
1. **Zero External Dependencies**: You no longer need node-gyp or local C++ compilation. It just works, out of the box, on Windows, macOS, and Linux.
2. **Synchronous Performance**: The native driver operates synchronously (\`DatabaseSync\`). For file-backed embedded DB operations, synchronous execution is often faster because it avoids the overhead of context switching and microtask queues in JavaScript.
3. **Perfect for Prototyping & Edge**: Ideal for serverless functions, SQLite makes database setup as simple as referencing a local file.

### Setting Up a Simple Server
Here is the core setup using the built-in module:
\`\`\`javascript
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('database.db');

// Schema Creation
db.exec(\`
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
\`);

// Prepare & Run
const insert = db.prepare('INSERT INTO logs (message) VALUES (?)');
insert.run('API Request received');
\`\`\`

### Ensuring API Resilience
When building a production-grade application on SQLite:
- **Use Prepared Statements**: They are precompiled by the database engine, providing protection against SQL injection and offering better performance.
- **Foreign Keys**: Always enable foreign key support by default if you rely on relational integrity.
- **Index Wisely**: Add indexes on lookup columns (like \`slug\` or \`email\`) to maintain sub-millisecond query responses.`,
      'Technology',
      'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
      5
    );

    // Post 3
    insertPost.run(
      3,
      'The Art of Writing Clean, Maintainable CSS',
      'art-of-clean-maintainable-css',
      `Many developers treat CSS as an afterthought—something to slap together once the "real" programming logic is complete. But as a project grows, CSS can quickly mutate into a tangled web of \`!important\` tags, duplicate selectors, and styling regressions.

Writing clean CSS is an art. It requires discipline, planning, and a deep understanding of browser mechanics. Here's a framework for writing CSS that stays maintainable years down the road.

### 1. Adopt a CSS Variables First Approach
Custom properties (variables) are the single greatest feature added to modern CSS. Instead of hardcoding colors, padding, and fonts, establish a global theme configuration in \`:root\`:

\`\`\`css
:root {
  --color-primary: #6366f1;
  --color-bg-dark: #0f172a;
  --radius-lg: 12px;
  --font-sans: 'Inter', sans-serif;
}
\`\`\`

By organizing your tokens in a single place, changing a color scheme or layout radius is as simple as updating one variable.

### 2. Leverage CSS Grid & Flexbox
Avoid old float hacks or absolute positioning for page layouts. CSS Grid is designed for two-dimensional layouts (rows and columns), while Flexbox is designed for one-dimensional layouts (a single row or column).
Using these modern layout systems reduces code complexity by 50% or more.

### 3. Embody Component-Based Architecture
Even if you aren't using React or Vue, write CSS with components in mind. Prefix class names to prevent style leakage. Use naming conventions like BEM (Block, Element, Modifier) to make styles self-explanatory:
- \`.blog-card\` (Block)
- \`.blog-card__title\` (Element)
- \`.blog-card--featured\` (Modifier)

### Conclusion
Investing a little time upfront to structure your CSS pays massive dividends. Your apps will load faster, style sheets will be smaller, and your fellow developers will thank you.`,
      'Coding',
      'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)',
      3
    );

    // Insert Comments
    const insertComment = db.prepare(`
      INSERT INTO comments (post_id, author_id, content)
      VALUES (?, ?, ?)
    `);

    insertComment.run(1, 2, 'Glassmorphism looks incredible when combined with dark mode! This blog platform design is a perfect example.');
    insertComment.run(1, 3, 'Agreed! The backdrop-filter blur is super clean, especially with neon gradients behind.');
    insertComment.run(2, 1, 'Wow, I had no idea node:sqlite was built-in now. This makes spinning up microservices so much faster.');
    
    console.log('Seeding completed!');
  }
};

seedDatabase();

// ----------------------------------------------------
// REST APIs
// ----------------------------------------------------

// AUTH ROUTES

// Register
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }

  try {
    const passwordHash = bcrypt.hashSync(password, 10);
    // Simple random color gradient for avatar
    const gradients = [
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'linear-gradient(135deg, #5ee7df 0%, #b490ca 100%)',
      'linear-gradient(135deg, #c3cfe2 0%, #c3cfe2 100%)',
      'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
      'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)'
    ];
    const avatar = gradients[Math.floor(Math.random() * gradients.length)];

    const stmt = db.prepare('INSERT INTO users (username, email, password_hash, avatar) VALUES (?, ?, ?, ?)');
    const result = stmt.run(username, email.toLowerCase(), passwordHash, avatar);
    
    const token = jwt.sign({ id: result.lastInsertRowid, username }, JWT_SECRET, { expiresIn: '24h' });
    
    res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: { id: result.lastInsertRowid, username, email, avatar }
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      const field = err.message.includes('username') ? 'Username' : 'Email';
      return res.status(400).json({ error: `${field} already exists.` });
    }
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { emailOrUsername, password } = req.body;

  if (!emailOrUsername || !password) {
    return res.status(400).json({ error: 'Username/Email and password are required.' });
  }

  try {
    const user = db.prepare(`
      SELECT * FROM users 
      WHERE username = ? OR LOWER(email) = ?
    `).get(emailOrUsername, emailOrUsername.toLowerCase());

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });

    res.status(200).json({
      message: 'Login successful.',
      token,
      user: { id: user.id, username: user.username, email: user.email, avatar: user.avatar }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// Get User Profile (Me)
app.get('/api/auth/me', authenticateToken, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, email, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});


// POST ROUTES

// Get All Posts
app.get('/api/posts', (req, res) => {
  const { search, category } = req.query;
  
  try {
    let query = `
      SELECT p.*, u.username as author_name, u.avatar as author_avatar,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count
      FROM posts p
      JOIN users u ON p.author_id = u.id
    `;
    const params = [];
    const conditions = [];

    if (category) {
      conditions.push(`p.category = ?`);
      params.push(category);
    }

    if (search) {
      conditions.push(`(p.title LIKE ? OR p.content LIKE ?)`);
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    query += ` ORDER BY p.created_at DESC`;

    const posts = db.prepare(query).all(...params);
    res.status(200).json(posts);
  } catch (err) {
    console.error('Fetch posts error:', err);
    res.status(500).json({ error: 'Server error fetching posts.' });
  }
});

// Get Post By Slug
app.get('/api/posts/:slug', (req, res) => {
  const { slug } = req.params;

  try {
    const post = db.prepare(`
      SELECT p.*, u.username as author_name, u.avatar as author_avatar
      FROM posts p
      JOIN users u ON p.author_id = u.id
      WHERE p.slug = ?
    `).get(slug);

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const comments = db.prepare(`
      SELECT c.*, u.username as author_name, u.avatar as author_avatar
      FROM comments c
      JOIN users u ON c.author_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `).all(post.id);

    res.status(200).json({ post, comments });
  } catch (err) {
    console.error('Fetch post detail error:', err);
    res.status(500).json({ error: 'Server error fetching post details.' });
  }
});

// Create Post
app.post('/api/posts', authenticateToken, (req, res) => {
  const { title, content, category } = req.body;

  if (!title || !content || !category) {
    return res.status(400).json({ error: 'Title, content, and category are required.' });
  }

  // Generate slug
  let slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  
  if (!slug) {
    slug = 'untitled-' + Date.now();
  }

  // Calculate read time (rough estimate: 200 words per minute)
  const wordCount = content.split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  // Visual gradients for post covers
  const gradients = [
    'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
    'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)',
    'linear-gradient(135deg, #ff0844 0%, #ffb199 100%)',
    'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
    'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
    'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #30cfd0 0%, #330867 100%)'
  ];
  const coverImage = gradients[Math.floor(Math.random() * gradients.length)];

  try {
    // Check slug collision
    let uniqueSlug = slug;
    let suffix = 1;
    while (true) {
      const existing = db.prepare('SELECT id FROM posts WHERE slug = ?').get(uniqueSlug);
      if (!existing) break;
      uniqueSlug = `${slug}-${suffix++}`;
    }

    const stmt = db.prepare(`
      INSERT INTO posts (author_id, title, slug, content, category, cover_image, read_time)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(req.user.id, title, uniqueSlug, content, category, coverImage, readTime);

    res.status(201).json({
      message: 'Post created successfully.',
      post: {
        id: result.lastInsertRowid,
        author_id: req.user.id,
        title,
        slug: uniqueSlug,
        content,
        category,
        cover_image: coverImage,
        read_time: readTime
      }
    });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Server error creating post.' });
  }
});

// Update Post
app.put('/api/posts/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { title, content, category } = req.body;

  if (!title || !content || !category) {
    return res.status(400).json({ error: 'Title, content, and category are required.' });
  }

  try {
    // Check if post exists and user is the author
    const post = db.prepare('SELECT author_id FROM posts WHERE id = ?').get(id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden. You are not the author of this post.' });
    }

    // Generate new slug based on new title
    let slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    
    // Check slug collision
    let uniqueSlug = slug;
    let suffix = 1;
    while (true) {
      const existing = db.prepare('SELECT id FROM posts WHERE slug = ? AND id != ?').get(uniqueSlug, id);
      if (!existing) break;
      uniqueSlug = `${slug}-${suffix++}`;
    }

    const wordCount = content.split(/\s+/).length;
    const readTime = Math.max(1, Math.ceil(wordCount / 200));

    db.prepare(`
      UPDATE posts
      SET title = ?, slug = ?, content = ?, category = ?, read_time = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(title, uniqueSlug, content, category, readTime, id);

    res.status(200).json({
      message: 'Post updated successfully.',
      post: { id, title, slug: uniqueSlug, content, category, read_time: readTime }
    });
  } catch (err) {
    console.error('Update post error:', err);
    res.status(500).json({ error: 'Server error updating post.' });
  }
});

// Delete Post
app.delete('/api/posts/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const post = db.prepare('SELECT author_id FROM posts WHERE id = ?').get(id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden. You are not the author of this post.' });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    res.status(200).json({ message: 'Post deleted successfully.' });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ error: 'Server error deleting post.' });
  }
});


// COMMENT ROUTES

// Add Comment
app.post('/api/posts/:id/comments', authenticateToken, (req, res) => {
  const { id } = req.params; // post id
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Comment content cannot be empty.' });
  }

  try {
    const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    const result = db.prepare(`
      INSERT INTO comments (post_id, author_id, content)
      VALUES (?, ?, ?)
    `).run(id, req.user.id, content.trim());

    // Fetch user details for comment response
    const user = db.prepare('SELECT username, avatar FROM users WHERE id = ?').get(req.user.id);

    res.status(201).json({
      message: 'Comment added successfully.',
      comment: {
        id: result.lastInsertRowid,
        post_id: parseInt(id),
        author_id: req.user.id,
        author_name: user.username,
        author_avatar: user.avatar,
        content: content.trim(),
        created_at: new Date().toISOString()
      }
    });
  } catch (err) {
    console.error('Add comment error:', err);
    res.status(500).json({ error: 'Server error adding comment.' });
  }
});

// Delete Comment
app.delete('/api/comments/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  try {
    const comment = db.prepare(`
      SELECT c.author_id, c.post_id, p.author_id as post_author_id
      FROM comments c
      JOIN posts p ON c.post_id = p.id
      WHERE c.id = ?
    `).get(id);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Only comment author OR post author can delete the comment
    if (comment.author_id !== req.user.id && comment.post_author_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden. You cannot delete this comment.' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(id);
    res.status(200).json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Server error deleting comment.' });
  }
});

// Fallback to SPA Frontend routing (catch-all)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Aether Blog Server is running on http://localhost:${PORT}`);
});
