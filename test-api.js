const http = require('http');

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Helper to make HTTP requests
const request = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    
    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    if (body) {
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(postData);
    }
    req.end();
  });
};

async function runTests() {
  console.log('=== Starting Programmatic API Verification ===\n');
  
  let token = null;
  let testUser = null;
  let testPostId = null;
  let testPostSlug = null;
  let testCommentId = null;
  
  try {
    // 1. Fetch initial posts
    console.log('1. Fetching initial seeded posts...');
    const res1 = await request('GET', '/api/posts');
    if (res1.status === 200 && Array.isArray(res1.body)) {
      console.log(`   [PASS] Found ${res1.body.length} seeded posts. Titles:`);
      res1.body.forEach(p => console.log(`          - ${p.title} (${p.category})`));
    } else {
      throw new Error(`Failed fetching posts. Status: ${res1.status}`);
    }

    // 2. Register a new user
    console.log('\n2. Registering a test user...');
    const username = 'test_agent_' + Math.floor(Math.random() * 1000);
    const email = `${username}@aether.io`;
    const res2 = await request('POST', '/api/auth/register', {
      username,
      email,
      password: 'password123'
    });
    if (res2.status === 201 && res2.body.token) {
      token = res2.body.token;
      testUser = res2.body.user;
      console.log(`   [PASS] User registered successfully. Username: ${testUser.username}`);
    } else {
      throw new Error(`Failed registration: ${JSON.stringify(res2.body)}`);
    }

    // 3. Login verification
    console.log('\n3. Verifying user login...');
    const res3 = await request('POST', '/api/auth/login', {
      emailOrUsername: username,
      password: 'password123'
    });
    if (res3.status === 200 && res3.body.token) {
      console.log('   [PASS] User login successful.');
    } else {
      throw new Error(`Failed login: ${JSON.stringify(res3.body)}`);
    }

    // 4. Verify /api/auth/me
    console.log('\n4. Accessing authenticated profile /me...');
    const res4 = await request('GET', '/api/auth/me', null, token);
    if (res4.status === 200 && res4.body.user.username === username) {
      console.log(`   [PASS] Profile returned correct user: ${res4.body.user.username}`);
    } else {
      throw new Error(`Failed profile check: ${JSON.stringify(res4.body)}`);
    }

    // 5. Create new blog post
    console.log('\n5. Creating a new blog post...');
    const res5 = await request('POST', '/api/posts', {
      title: 'Testing Blog Platform APIs',
      category: 'Coding',
      content: 'This post is automatically generated to test the creation flow. It uses native node:sqlite database integration.'
    }, token);
    if (res5.status === 201 && res5.body.post.id) {
      testPostId = res5.body.post.id;
      testPostSlug = res5.body.post.slug;
      console.log(`   [PASS] Post created successfully. Slug: ${testPostSlug}`);
    } else {
      throw new Error(`Failed post creation: ${JSON.stringify(res5.body)}`);
    }

    // 6. Get post details by slug
    console.log('\n6. Fetching post details by slug...');
    const res6 = await request('GET', `/api/posts/${testPostSlug}`);
    if (res6.status === 200 && res6.body.post.id === testPostId) {
      console.log(`   [PASS] Retrieved correct post. Title: "${res6.body.post.title}"`);
      console.log(`   [PASS] Comments count: ${res6.body.comments.length}`);
    } else {
      throw new Error(`Failed post detail retrieval: ${JSON.stringify(res6.body)}`);
    }

    // 7. Add comment to the post
    console.log('\n7. Adding a comment to the post...');
    const res7 = await request('POST', `/api/posts/${testPostId}/comments`, {
      content: 'This is an API integration test comment.'
    }, token);
    if (res7.status === 201 && res7.body.comment.id) {
      testCommentId = res7.body.comment.id;
      console.log(`   [PASS] Comment added successfully. Comment content: "${res7.body.comment.content}"`);
    } else {
      throw new Error(`Failed comment addition: ${JSON.stringify(res7.body)}`);
    }

    // 8. Verify comment count has increased
    console.log('\n8. Re-fetching post detail to verify comment is listed...');
    const res8 = await request('GET', `/api/posts/${testPostSlug}`);
    if (res8.status === 200 && res8.body.comments.length === 1) {
      console.log(`   [PASS] Listed comment found. Author: ${res8.body.comments[0].author_name}, Text: "${res8.body.comments[0].content}"`);
    } else {
      throw new Error(`Failed post comment list update: ${JSON.stringify(res8.body)}`);
    }

    // 9. Delete comment
    console.log('\n9. Deleting the comment...');
    const res9 = await request('DELETE', `/api/comments/${testCommentId}`, null, token);
    if (res9.status === 200) {
      console.log('   [PASS] Comment deleted successfully.');
    } else {
      throw new Error(`Failed comment deletion: ${JSON.stringify(res9.body)}`);
    }

    // 10. Delete post
    console.log('\n10. Deleting the blog post...');
    const res10 = await request('DELETE', `/api/posts/${testPostId}`, null, token);
    if (res10.status === 200) {
      console.log('   [PASS] Post deleted successfully.');
    } else {
      throw new Error(`Failed post deletion: ${JSON.stringify(res10.body)}`);
    }

    console.log('\n=== ALL API VERIFICATION TESTS PASSED SUCCESSFULLY ===');
    process.exit(0);

  } catch (err) {
    console.error(`\n   [FAIL] Test suite stopped due to error: ${err.message}`);
    process.exit(1);
  }
}

runTests();
