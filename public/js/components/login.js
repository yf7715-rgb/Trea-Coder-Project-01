function LoginPage() {
  return `
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <div style="font-size: 3rem; margin-bottom: 1rem;">🏨</div>
          <h1 class="login-title">酒店客房管理系统</h1>
          <p class="login-subtitle">维修 · 保洁 · 停用房</p>
        </div>
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">用户名</label>
            <input type="text" class="form-input" id="username" placeholder="请输入用户名" autocomplete="username">
          </div>
          <div class="form-group">
            <label class="form-label">密码</label>
            <input type="password" class="form-input" id="password" placeholder="请输入密码" autocomplete="current-password">
          </div>
          <div id="login-error" class="form-error" style="display: none;"></div>
          <button type="submit" class="btn btn-primary btn-lg btn-block" id="login-btn">
            登录
          </button>
        </form>
        <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--gray-200);">
          <p class="text-sm text-muted text-center">测试账号：</p>
          <div style="margin-top: 0.75rem; font-size: 0.75rem; color: var(--gray-500);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
              <span>店长：</span>
              <span>manager / 123456</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
              <span>前台：</span>
              <span>frontdesk / 123456</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
              <span>客房主管：</span>
              <span>housekeeper / 123456</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span>维修工：</span>
              <span>engineer / 123456</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindLoginEvents() {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const errorEl = document.getElementById('login-error');
    const loginBtn = document.getElementById('login-btn');

    if (!username || !password) {
      errorEl.textContent = '请输入用户名和密码';
      errorEl.style.display = 'block';
      return;
    }

    errorEl.style.display = 'none';
    loginBtn.disabled = true;
    loginBtn.textContent = '登录中...';

    try {
      const result = await API.auth.login(username, password);
      Store.setUser(result.data);
      showToast('登录成功', 'success');
      Router.navigate('dashboard');
    } catch (error) {
      errorEl.textContent = error.message || '登录失败';
      errorEl.style.display = 'block';
    } finally {
      loginBtn.disabled = false;
      loginBtn.textContent = '登录';
    }
  });

  const inputs = document.querySelectorAll('.form-input');
  inputs.forEach(input => {
    input.addEventListener('input', () => {
      input.classList.remove('error');
      const errorEl = document.getElementById('login-error');
      if (errorEl) errorEl.style.display = 'none';
    });
  });
}
