const API_BASE = '/huxijia';

let currentUser = null;
let currentPage = 'home';
let departments = [];
let roles = [];
let employees = [];

console.log('=== main.js 开始加载 ===');

// 权限检查函数
function isAdmin() {
    return currentUser && currentUser.roleId === 1;
}

function isManagerOrAbove() {
    return currentUser && (currentUser.roleId === 1 || currentUser.roleId === 2);
}

function isEmployee() {
    return currentUser && currentUser.roleId === 3;
}

// 构建带权限参数的URL
function buildUrlWithAuthParams(baseUrl) {
    if (!currentUser) return baseUrl;
    const separator = baseUrl.includes('?') ? '&' : '?';
    return baseUrl + separator + 
        'currentUserId=' + encodeURIComponent(currentUser.id || '') +
        '&currentRoleId=' + encodeURIComponent(currentUser.roleId || '') +
        '&currentDeptId=' + encodeURIComponent(currentUser.deptId || '');
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('=== DOM 加载完成 ===');
    checkLogin();
});

// 检查登录状态
function checkLogin() {
    console.log('=== 开始检查登录状态 ===');
    
    try {
        const userStr = localStorage.getItem('currentUser');
        console.log('localStorage 原始数据:', userStr);
        
        if (!userStr || userStr === 'undefined' || userStr === 'null') {
            console.log('未找到有效用户信息，跳转到登录页');
            window.location.href = '/login.html';
            return;
        }

        currentUser = JSON.parse(userStr);
        console.log('解析成功，用户信息:', currentUser);
        
        if (!currentUser || !currentUser.empNo) {
            console.log('用户信息无效，跳转到登录页');
            window.location.href = '/login.html';
            return;
        }

        console.log('用户验证通过，初始化应用');
        initApp();
    } catch (e) {
        console.error('检查登录状态异常:', e);
        window.location.href = '/login.html';
    }
}

// 退出登录
function logout() {
    console.log('=== 用户点击退出 ===');
    if (confirm('确定要退出登录吗？')) {
        console.log('清除登录信息');
        localStorage.removeItem('currentUser');
        console.log('跳转到登录页');
        window.location.href = '/login.html';
    }
}

// 初始化应用
function initApp() {
    console.log('=== 初始化应用 ===');
    
    // 更新用户信息显示
    const userInfo = document.getElementById('userName');
    if (userInfo) {
        const displayText = (currentUser.roleName || '用户') + ' - ' + (currentUser.empName || currentUser.empNo);
        userInfo.textContent = displayText;
        console.log('用户信息已更新:', displayText);
    } else {
        console.error('找不到 userName 元素');
    }
    
    renderMenu();
    loadReferenceData();
    switchPage('home');
}

// 渲染菜单
function renderMenu() {
    console.log('=== 渲染菜单 ===');
    const menuContainer = document.getElementById('menu');
    if (!menuContainer) {
        console.error('找不到 menu 元素');
        return;
    }

    let menus = [];
    
    // 首页：所有角色都有
    menus.push({ page: 'home', icon: '🏠', text: '首页' });
    
    // 员工管理：管理员和部门经理
    if (isManagerOrAbove()) {
        menus.push({ page: 'employee', icon: '👥', text: '员工管理' });
    }
    
    // 部门管理：只有超级管理员
    if (isAdmin()) {
        menus.push({ page: 'department', icon: '🏢', text: '部门管理' });
    }
    
    // 角色管理：只有超级管理员
    if (isAdmin()) {
        menus.push({ page: 'role', icon: '🔐', text: '角色管理' });
    }
    
    // 考勤：所有角色都有
    const attText = isEmployee() ? '我的考勤' : '考勤管理';
    menus.push({ page: 'attendance', icon: '📋', text: attText });
    
    // 请假：所有角色都有
    const leaveText = isEmployee() ? '我的请假' : '请假管理';
    menus.push({ page: 'leave', icon: '📅', text: leaveText });
    
    // 工资管理：所有角色（普通员工只能看自己的）
    const salaryText = isEmployee() ? '我的工资' : '工资管理';
    menus.push({ page: 'salary', icon: '💰', text: salaryText });
    
    // 公告管理：所有角色都能看，管理员才能发布
    menus.push({ page: 'announcement', icon: '📢', text: '公告管理' });

    // 修改密码：所有角色都有
    menus.push({ page: 'changePassword', icon: '🔑', text: '修改密码' });

    menuContainer.innerHTML = menus.map(item => `
        <div class="menu-item ${item.page === currentPage ? 'active' : ''}" data-page="${item.page}" onclick="switchPage('${item.page}')">
            <span class="menu-icon">${item.icon}</span>
            <span class="menu-text">${item.text}</span>
        </div>
    `).join('');
    
    console.log('菜单渲染完成，共', menus.length, '个菜单项');
}

function updateMenuActive() {
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.classList.toggle('active', item.dataset.page === currentPage);
    });
}

function switchPage(page) {
    console.log('=== 切换页面 ===', page);
    currentPage = page;
    updateMenuActive();
    
    const pageTitle = document.getElementById('page-title');
    if (pageTitle) {
        let title = '首页';
        switch(page) {
            case 'home': title = '首页'; break;
            case 'employee': title = '员工管理'; break;
            case 'department': title = '部门管理'; break;
            case 'role': title = '角色管理'; break;
            case 'attendance': title = isEmployee() ? '我的考勤' : '考勤管理'; break;
            case 'leave': title = isEmployee() ? '我的请假' : '请假管理'; break;
            case 'salary': title = isEmployee() ? '我的工资' : '工资管理'; break;
            case 'announcement': title = '公告管理'; break;
            case 'changePassword': title = '修改密码'; break;
        }
        pageTitle.textContent = title;
    }

    if (page === 'home') {
        renderHome();
    } else if (page === 'employee') {
        loadData(buildUrlWithAuthParams(API_BASE + '/emp/list'), renderEmployee);
    } else if (page === 'department') {
        loadData(API_BASE + '/dept/list', renderDepartment);
    } else if (page === 'role') {
        loadData(API_BASE + '/role/list', renderRole);
    } else if (page === 'attendance') {
        loadData(buildUrlWithAuthParams(API_BASE + '/att/list'), renderAttendance);
    } else if (page === 'leave') {
        loadData(buildUrlWithAuthParams(API_BASE + '/leave/list'), renderLeave);
    } else if (page === 'salary') {
        loadData(buildUrlWithAuthParams(API_BASE + '/salary/list'), renderSalary);
    } else if (page === 'announcement') {
        loadData(API_BASE + '/announcement/list', renderAnnouncement);
    } else if (page === 'changePassword') {
        renderChangePassword();
    }
}

async function fetchAPI(url, options = {}) {
    try {
        console.log('API 请求:', url, options);
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json'
            }
        };
        const res = await fetch(url, { ...defaultOptions, ...options });
        console.log('API 响应状态:', res.status);
        if (!res.ok) throw new Error('请求失败，状态码: ' + res.status);
        const data = await res.json();
        console.log('API 响应数据:', data);
        return data;
    } catch (err) {
        console.error('API请求错误:', err);
        throw err;
    }
}

function loadData(url, renderFn) {
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = '<div class="loading">加载中...</div>';
    }
    fetchAPI(url)
        .then(result => {
            if (result.code === 200) {
                renderFn(result.data);
            } else {
                if (contentBody) {
                    contentBody.innerHTML = '<div class="error">' + (result.msg || '加载失败') + '</div>';
                }
                showMessage(result.msg || '加载失败', 'error');
            }
        })
        .catch((err) => {
            if (contentBody) {
                contentBody.innerHTML = '<div class="error">网络错误，请稍后重试<br><small>' + (err.message || '') + '</small></div>';
            }
        });
}

function loadReferenceData() {
    console.log('=== 加载参考数据 ===');
    return Promise.all([
        fetchAPI(API_BASE + '/dept/list'),
        fetchAPI(API_BASE + '/role/list'),
        fetchAPI(buildUrlWithAuthParams(API_BASE + '/emp/list'))
    ]).then(([deptRes, roleRes, empRes]) => {
        departments = (deptRes.data || []).filter(d => d.id && d.id > 0);
        roles = (roleRes.data || []).filter(r => r.id && r.id > 0);
        employees = (empRes.data || []).filter(e => e.id && e.id > 0);
        console.log('参考数据加载完成 - 部门:', departments.length, '个，角色:', roles.length, '个，员工:', employees.length, '个');
    }).catch(err => {
        console.error('加载参考数据失败:', err);
    });
}

function showModal(title, formHtml, onSubmit) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
            </div>
            <div class="modal-body">
                ${formHtml}
            </div>
            <div class="modal-footer">
                <button class="btn btn-default" onclick="this.closest('.modal-overlay').remove()">取消</button>
                <button class="btn btn-primary" id="modal-submit">确定</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    document.getElementById('modal-submit').addEventListener('click', () => {
        onSubmit(modal);
    });
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
}

function showMessage(msg, type = 'success') {
    const colors = {
        success: '#52c41a',
        error: '#ff4d4f'
    };
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${colors[type]};
        color: white;
        padding: 12px 24px;
        border-radius: 4px;
        z-index: 2000;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    `;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// 根据员工ID获取员工信息
function getEmployeeById(empId) {
    return employees.find(e => e.id === empId) || null;
}

// 获取员工工号
function getEmpNo(empId) {
    const emp = getEmployeeById(empId);
    return emp ? emp.empNo : '-';
}

// 获取员工姓名
function getEmpName(empId) {
    const emp = getEmployeeById(empId);
    return emp ? emp.empName : '-';
}

function renderHome() {
    console.log('=== 渲染首页 ===');
    
    const contentBody = document.getElementById('content-body');
    if (!contentBody) return;
    
    let homeContent = '';
    
    if (isAdmin()) {
        // 超级管理员首页
        homeContent = `
            <div class="welcome-section">
                <h2>欢迎回来，${currentUser.empName || currentUser.empNo}！</h2>
                <p id="welcomeText">您是系统超级管理员，拥有所有权限。</p>
                <div class="stats-cards" id="statsCards">
                    <div class="stat-card"><div class="stat-number" id="stat-emp">0</div><div class="stat-label">员工总数</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-dept">0</div><div class="stat-label">部门数量</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-att">0</div><div class="stat-label">考勤记录</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-leave">0</div><div class="stat-label">请假申请</div></div>
                </div>
                <div class="dashboard-section">
                    <h3>快捷操作</h3>
                    <div class="quick-actions">
                        <div class="action-card" onclick="switchPage('employee')">
                            <span class="action-icon">👥</span>
                            <span class="action-text">查看员工</span>
                        </div>
                        <div class="action-card" onclick="showAddEmployeeModal()">
                            <span class="action-icon">➕</span>
                            <span class="action-text">添加员工</span>
                        </div>
                        <div class="action-card" onclick="switchPage('department')">
                            <span class="action-icon">🏢</span>
                            <span class="action-text">部门管理</span>
                        </div>
                        <div class="action-card" onclick="switchPage('role')">
                            <span class="action-icon">🔐</span>
                            <span class="action-text">角色管理</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        contentBody.innerHTML = homeContent;
        
        // 加载统计数据
        Promise.all([
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/emp/list')),
            fetchAPI(API_BASE + '/dept/list'),
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/att/list')),
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/leave/list'))
        ]).then(([empRes, deptRes, attRes, leaveRes]) => {
            document.getElementById('stat-emp').textContent = (empRes.data || []).length;
            document.getElementById('stat-dept').textContent = (deptRes.data || []).length;
            document.getElementById('stat-att').textContent = (attRes.data || []).length;
            document.getElementById('stat-leave').textContent = (leaveRes.data || []).length;
        }).catch(err => console.error('加载统计数据失败:', err));
        
    } else if (isManagerOrAbove()) {
        // 部门经理首页
        homeContent = `
            <div class="welcome-section">
                <h2>欢迎回来，${currentUser.empName || currentUser.empNo}！</h2>
                <p id="welcomeText">您是部门经理，可以管理本部门的员工。</p>
                <div class="stats-cards" id="statsCards">
                    <div class="stat-card"><div class="stat-number" id="stat-emp">0</div><div class="stat-label">部门员工</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-att">0</div><div class="stat-label">部门考勤</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-leave">0</div><div class="stat-label">待审核请假</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-abnormal">0</div><div class="stat-label">异常考勤</div></div>
                </div>
                <div class="dashboard-section">
                    <h3>快捷操作</h3>
                    <div class="quick-actions">
                        <div class="action-card" onclick="switchPage('employee')">
                            <span class="action-icon">👥</span>
                            <span class="action-text">查看员工</span>
                        </div>
                        <div class="action-card" onclick="showAddEmployeeModal()">
                            <span class="action-icon">➕</span>
                            <span class="action-text">添加员工</span>
                        </div>
                        <div class="action-card" onclick="switchPage('attendance')">
                            <span class="action-icon">📋</span>
                            <span class="action-text">考勤管理</span>
                        </div>
                        <div class="action-card" onclick="switchPage('leave')">
                            <span class="action-icon">📅</span>
                            <span class="action-text">请假管理</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        contentBody.innerHTML = homeContent;
        
        // 加载统计数据
        Promise.all([
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/emp/list')),
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/att/list')),
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/leave/list'))
        ]).then(([empRes, attRes, leaveRes]) => {
            const emps = empRes.data || [];
            const atts = attRes.data || [];
            const leaves = leaveRes.data || [];
            
            document.getElementById('stat-emp').textContent = emps.length;
            document.getElementById('stat-att').textContent = atts.length;
            document.getElementById('stat-leave').textContent = leaves.filter(l => l.auditStatus === 0).length;
            document.getElementById('stat-abnormal').textContent = atts.filter(a => a.attendStatus === 1).length;
        }).catch(err => console.error('加载统计数据失败:', err));
        
    } else {
        // 普通员工首页
        homeContent = `
            <div class="welcome-section">
                <h2>欢迎回来，${currentUser.empName || currentUser.empNo}！</h2>
                <p id="welcomeText">在这里查看您的考勤和请假记录。</p>
                <div class="stats-cards" id="statsCards">
                    <div class="stat-card"><div class="stat-number" id="stat-att">0</div><div class="stat-label">我的考勤记录</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-leave">0</div><div class="stat-label">我的请假申请</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-normal">0</div><div class="stat-label">正常考勤</div></div>
                    <div class="stat-card"><div class="stat-number" id="stat-abnormal">0</div><div class="stat-label">异常考勤</div></div>
                </div>
                <div class="dashboard-section">
                    <h3>快捷操作</h3>
                    <div class="quick-actions">
                        <div class="action-card" onclick="switchPage('attendance')">
                            <span class="action-icon">📋</span>
                            <span class="action-text">查看我的考勤</span>
                        </div>
                        <div class="action-card" onclick="showAddLeaveModal()">
                            <span class="action-icon">📅</span>
                            <span class="action-text">申请请假</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        contentBody.innerHTML = homeContent;
        
        // 加载统计数据
        Promise.all([
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/att/list')),
            fetchAPI(buildUrlWithAuthParams(API_BASE + '/leave/list'))
        ]).then(([attRes, leaveRes]) => {
            const atts = attRes.data || [];
            document.getElementById('stat-att').textContent = atts.length;
            document.getElementById('stat-leave').textContent = (leaveRes.data || []).length;
            document.getElementById('stat-normal').textContent = atts.filter(a => a.attendStatus === 0).length;
            document.getElementById('stat-abnormal').textContent = atts.filter(a => a.attendStatus === 1).length;
        }).catch(err => console.error('加载统计数据失败:', err));
    }
}

function renderEmployee(data) {
    if (departments.length === 0 || roles.length === 0) {
        loadReferenceData().then(() => renderEmployee(data));
        return;
    }

    const validData = (data || []).filter(e => e.id && e.id > 0);
    const getDeptName = (deptId) => {
        if (!deptId) return '-';
        const dept = departments.find(d => d.id === deptId);
        return dept ? (dept.deptName || dept.id) : deptId;
    };
    const getRoleName = (roleId) => {
        if (!roleId) return '-';
        const role = roles.find(r => r.id === roleId);
        return role ? (role.roleName || role.id) : roleId;
    };

    const canEdit = isManagerOrAbove();
    const canDelete = isAdmin();

    const tableHtml = `
        <div class="page-actions">
            ${canEdit ? '<button class="btn btn-primary" onclick="showAddEmployeeModal()">+ 添加员工</button>' : ''}
            ${(data || []).length !== validData.length ? '<span style="color: orange; margin-left: 12px;">（已过滤 ' + ((data || []).length - validData.length) + ' 条无效记录）</span>' : ''}
        </div>
        <div class="data-table">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>工号</th>
                        <th>姓名</th>
                        <th>性别</th>
                        <th>电话</th>
                        <th>部门</th>
                        <th>角色</th>
                        <th>入职日期</th>
                        <th>状态</th>
                        ${canEdit ? '<th>操作</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${validData.map(emp => `
                        <tr>
                            <td>${emp.id}</td>
                            <td>${emp.empNo || '-'}</td>
                            <td>${emp.empName || '-'}</td>
                            <td>${emp.gender === 1 ? '男' : emp.gender === 0 ? '女' : '-'}</td>
                            <td>${emp.phone || '-'}</td>
                            <td>${getDeptName(emp.deptId)}</td>
                            <td>${getRoleName(emp.roleId)}</td>
                            <td>${emp.entryDate || '-'}</td>
                            <td><span class="status-badge ${emp.status === 1 ? 'status-active' : 'status-inactive'}">${emp.status === 1 ? '在职' : '离职'}</span></td>
                            ${canEdit ? `
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-primary btn-sm" onclick='showEditEmployeeModal(${JSON.stringify(emp).replace(/'/g, "\\'")})'>编辑</button>
                                    ${canDelete ? '<button class="btn btn-danger btn-sm" onclick="deleteEmployee(' + emp.id + ')">删除</button>' : ''}
                                </div>
                            </td>
                            ` : ''}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = tableHtml;
    }
}

function getEmployeeFormHtml(emp = {}) {
    const deptOptions = departments
        .filter(d => d.id && d.id > 0)
        .map(d => '<option value="' + d.id + '" ' + (emp.deptId === d.id ? 'selected' : '') + '>' + (d.deptName || '未命名部门') + '</option>')
        .join('');
    
    const roleOptions = roles
        .filter(r => r.id && r.id > 0)
        .map(r => '<option value="' + r.id + '" ' + (emp.roleId === r.id ? 'selected' : '') + '>' + (r.roleName || '未命名角色') + '</option>')
        .join('');

    let html = `
        <div class="form-group">
            <label>工号 *</label>
            <input type="text" id="emp-empNo" value="${emp.empNo || ''}" placeholder="请输入工号">
        </div>
        <div class="form-group">
            <label>姓名 *</label>
            <input type="text" id="emp-empName" value="${emp.empName || ''}" placeholder="请输入姓名">
        </div>
    `;
    
    // 只有新增时才显示密码
    if (!emp.id) {
        html += `
        <div class="form-group">
            <label>初始密码 *</label>
            <input type="text" id="emp-password" value="${emp.password || '123456'}" placeholder="请设置初始密码">
        </div>
        `;
    }
    
    html += `
        <div class="form-group">
            <label>性别</label>
            <select id="emp-gender">
                <option value="1" ${emp.gender === 1 ? 'selected' : ''}>男</option>
                <option value="0" ${emp.gender === 0 ? 'selected' : ''}>女</option>
            </select>
        </div>
        <div class="form-group">
            <label>电话</label>
            <input type="text" id="emp-phone" value="${emp.phone || ''}" placeholder="请输入电话">
        </div>
        <div class="form-group">
            <label>部门</label>
            <select id="emp-deptId">
                <option value="">请选择部门</option>
                ${deptOptions}
            </select>
        </div>
        <div class="form-group">
            <label>角色</label>
            <select id="emp-roleId">
                <option value="">请选择角色</option>
                ${roleOptions}
            </select>
        </div>
        <div class="form-group">
            <label>入职日期</label>
            <input type="date" id="emp-entryDate" value="${emp.entryDate || ''}">
        </div>
        <div class="form-group">
            <label>状态</label>
            <select id="emp-status">
                <option value="1" ${emp.status === 1 ? 'selected' : ''}>在职</option>
                <option value="0" ${emp.status === 0 ? 'selected' : ''}>离职</option>
            </select>
        </div>
    `;
    return html;
}

function showAddEmployeeModal() {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    
    if (departments.length === 0 || roles.length === 0) {
        loadReferenceData().then(() => showAddEmployeeModal());
        return;
    }
    
    showModal('添加员工', getEmployeeFormHtml(), handleAddEmployeeSubmit);
}

function handleAddEmployeeSubmit(modal) {
    const employee = {
        empNo: document.getElementById('emp-empNo').value || null,
        empName: document.getElementById('emp-empName').value || null,
        password: document.getElementById('emp-password').value || '123456',
        gender: parseInt(document.getElementById('emp-gender').value),
        phone: document.getElementById('emp-phone').value || null,
        deptId: document.getElementById('emp-deptId').value ? parseInt(document.getElementById('emp-deptId').value) : null,
        roleId: document.getElementById('emp-roleId').value ? parseInt(document.getElementById('emp-roleId').value) : null,
        entryDate: document.getElementById('emp-entryDate').value || null,
        status: parseInt(document.getElementById('emp-status').value)
    };

    console.log('提交的员工数据:', JSON.stringify(employee, null, 2));

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/emp/add'), {
        method: 'POST',
        body: JSON.stringify(employee)
    }).then(result => {
        console.log('添加员工响应:', result);
        if (result.code === 200) {
            showMessage('添加成功');
            modal.remove();
            switchPage('employee');
        } else {
            showMessage(result.msg || '添加失败', 'error');
        }
    }).catch((err) => {
        console.error('添加员工错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function showEditEmployeeModal(emp) {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    
    if (departments.length === 0 || roles.length === 0) {
        loadReferenceData().then(() => showEditEmployeeModal(emp));
        return;
    }
    
    showModal('编辑员工', getEmployeeFormHtml(emp), (modal) => handleEditEmployeeSubmit(modal, emp));
}

function handleEditEmployeeSubmit(modal, emp) {
    const updatedEmp = {
        id: emp.id,
        empNo: document.getElementById('emp-empNo').value || null,
        empName: document.getElementById('emp-empName').value || null,
        gender: parseInt(document.getElementById('emp-gender').value),
        phone: document.getElementById('emp-phone').value || null,
        deptId: document.getElementById('emp-deptId').value ? parseInt(document.getElementById('emp-deptId').value) : null,
        roleId: document.getElementById('emp-roleId').value ? parseInt(document.getElementById('emp-roleId').value) : null,
        entryDate: document.getElementById('emp-entryDate').value || null,
        status: parseInt(document.getElementById('emp-status').value)
    };

    console.log('编辑的员工数据:', updatedEmp);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/emp/update'), {
        method: 'PUT',
        body: JSON.stringify(updatedEmp)
    }).then(result => {
        console.log('编辑员工响应:', result);
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            switchPage('employee');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch((err) => {
        console.error('编辑员工错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function deleteEmployee(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除', 'error');
        return;
    }
    
    if (!confirm('确定要删除这个员工吗？')) return;

    console.log('删除员工 ID:', id);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/emp/delete/' + id), {
        method: 'DELETE'
    }).then(result => {
        console.log('删除员工响应:', result);
        if (result.code === 200) {
            showMessage('删除成功');
            switchPage('employee');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch((err) => {
        console.error('删除员工错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function renderDepartment(data) {
    const validData = (data || []).filter(d => d.id && d.id > 0);
    const canEdit = isAdmin();
    const canDelete = isAdmin();

    const tableHtml = `
        <div class="page-actions">
            ${canEdit ? '<button class="btn btn-primary" onclick="showAddDeptModal()">+ 添加部门</button>' : ''}
            ${(data || []).length !== validData.length ? '<span style="color: orange; margin-left: 12px;">（已过滤 ' + ((data || []).length - validData.length) + ' 条无效记录）</span>' : ''}
        </div>
        <div class="data-table">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>部门名称</th>
                        <th>部门描述</th>
                        <th>创建时间</th>
                        ${canEdit ? '<th>操作</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${validData.map(dept => `
                        <tr>
                            <td>${dept.id}</td>
                            <td>${dept.deptName || '-'}</td>
                            <td>${dept.deptDesc || '-'}</td>
                            <td>${dept.createTime || '-'}</td>
                            ${canEdit ? `
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-primary btn-sm" onclick='showEditDeptModal(${JSON.stringify(dept).replace(/'/g, "\\'")})'>编辑</button>
                                    ${canDelete ? '<button class="btn btn-danger btn-sm" onclick="deleteDept(' + dept.id + ')">删除</button>' : ''}
                                </div>
                            </td>
                            ` : ''}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = tableHtml;
    }
}

function getDeptFormHtml(dept = {}) {
    return `
        <div class="form-group">
            <label>部门名称</label>
            <input type="text" id="dept-deptName" value="${dept.deptName || ''}" placeholder="请输入部门名称">
        </div>
        <div class="form-group">
            <label>部门描述</label>
            <input type="text" id="dept-deptDesc" value="${dept.deptDesc || ''}" placeholder="请输入部门描述">
        </div>
    `;
}

function showAddDeptModal() {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以添加部门', 'error');
        return;
    }
    showModal('添加部门', getDeptFormHtml(), handleAddDeptSubmit);
}

function handleAddDeptSubmit(modal) {
    const dept = {
        deptName: document.getElementById('dept-deptName').value || null,
        deptDesc: document.getElementById('dept-deptDesc').value || null
    };

    console.log('提交的部门数据:', dept);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/dept/add'), {
        method: 'POST',
        body: JSON.stringify(dept)
    }).then(result => {
        console.log('添加部门响应:', result);
        if (result.code === 200) {
            showMessage('添加成功');
            modal.remove();
            loadReferenceData();
            switchPage('department');
        } else {
            showMessage(result.msg || '添加失败', 'error');
        }
    }).catch((err) => {
        console.error('添加部门错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function showEditDeptModal(dept) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以修改部门', 'error');
        return;
    }
    showModal('编辑部门', getDeptFormHtml(dept), (modal) => handleEditDeptSubmit(modal, dept));
}

function handleEditDeptSubmit(modal, dept) {
    const updatedDept = {
        id: dept.id,
        deptName: document.getElementById('dept-deptName').value || null,
        deptDesc: document.getElementById('dept-deptDesc').value || null
    };

    console.log('编辑的部门数据:', updatedDept);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/dept/update'), {
        method: 'PUT',
        body: JSON.stringify(updatedDept)
    }).then(result => {
        console.log('编辑部门响应:', result);
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            loadReferenceData();
            switchPage('department');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch((err) => {
        console.error('编辑部门错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function deleteDept(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除部门', 'error');
        return;
    }
    
    if (!confirm('确定要删除这个部门吗？')) return;

    console.log('删除部门 ID:', id);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/dept/delete/' + id), {
        method: 'DELETE'
    }).then(result => {
        console.log('删除部门响应:', result);
        if (result.code === 200) {
            showMessage('删除成功');
            loadReferenceData();
            switchPage('department');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch((err) => {
        console.error('删除部门错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function renderRole(data) {
    if (!isAdmin()) {
        const contentBody = document.getElementById('content-body');
        if (contentBody) {
            contentBody.innerHTML = '<div class="error">只有超级管理员可以访问</div>';
        }
        return;
    }
    
    const validData = (data || []).filter(r => r.id && r.id > 0);
    const tableHtml = `
        <div class="page-actions">
            <button class="btn btn-primary" onclick="showAddRoleModal()">+ 添加角色</button>
            ${(data || []).length !== validData.length ? '<span style="color: orange; margin-left: 12px;">（已过滤 ' + ((data || []).length - validData.length) + ' 条无效记录）</span>' : ''}
        </div>
        <div class="data-table">
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>角色名称</th>
                        <th>角色代码</th>
                        <th>创建时间</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    ${validData.map(role => `
                        <tr>
                            <td>${role.id}</td>
                            <td>${role.roleName || '-'}</td>
                            <td>${role.roleCode || '-'}</td>
                            <td>${role.createTime || '-'}</td>
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-primary btn-sm" onclick='showEditRoleModal(${JSON.stringify(role).replace(/'/g, "\\'")})'>编辑</button>
                                    <button class="btn btn-danger btn-sm" onclick="deleteRole(${role.id})">删除</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = tableHtml;
    }
}

function getRoleFormHtml(role = {}) {
    return `
        <div class="form-group">
            <label>角色名称</label>
            <input type="text" id="role-roleName" value="${role.roleName || ''}" placeholder="请输入角色名称">
        </div>
        <div class="form-group">
            <label>角色代码</label>
            <input type="text" id="role-roleCode" value="${role.roleCode || ''}" placeholder="请输入角色代码">
        </div>
    `;
}

function showAddRoleModal() {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以添加角色', 'error');
        return;
    }
    showModal('添加角色', getRoleFormHtml(), handleAddRoleSubmit);
}

function handleAddRoleSubmit(modal) {
    const role = {
        roleName: document.getElementById('role-roleName').value || null,
        roleCode: document.getElementById('role-roleCode').value || null
    };

    console.log('提交的角色数据:', role);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/role/add'), {
        method: 'POST',
        body: JSON.stringify(role)
    }).then(result => {
        console.log('添加角色响应:', result);
        if (result.code === 200) {
            showMessage('添加成功');
            modal.remove();
            loadReferenceData();
            switchPage('role');
        } else {
            showMessage(result.msg || '添加失败', 'error');
        }
    }).catch((err) => {
        console.error('添加角色错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function showEditRoleModal(role) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以编辑角色', 'error');
        return;
    }
    showModal('编辑角色', getRoleFormHtml(role), (modal) => handleEditRoleSubmit(modal, role));
}

function handleEditRoleSubmit(modal, role) {
    const updatedRole = {
        id: role.id,
        roleName: document.getElementById('role-roleName').value || null,
        roleCode: document.getElementById('role-roleCode').value || null
    };

    console.log('编辑的角色数据:', updatedRole);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/role/update'), {
        method: 'PUT',
        body: JSON.stringify(updatedRole)
    }).then(result => {
        console.log('编辑角色响应:', result);
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            loadReferenceData();
            switchPage('role');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch((err) => {
        console.error('编辑角色错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function deleteRole(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除角色', 'error');
        return;
    }
    
    if (!confirm('确定要删除这个角色吗？')) return;

    console.log('删除角色 ID:', id);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/role/delete/' + id), {
        method: 'DELETE'
    }).then(result => {
        console.log('删除角色响应:', result);
        if (result.code === 200) {
            showMessage('删除成功');
            loadReferenceData();
            switchPage('role');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch((err) => {
        console.error('删除角色错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

let currentViewMode = 'table'; // 'table' or 'calendar'
let currentCalendarMonth = new Date();

function renderAttendance(data) {
    const validData = (data || []).filter(a => a.id && a.id > 0);
    const canEdit = isManagerOrAbove();
    const canDelete = isAdmin();

    const viewSwitch = `
        <div style="margin-bottom: 16px;">
            <button class="btn ${currentViewMode === 'table' ? 'btn-primary' : 'btn-secondary'}" onclick="switchAttendanceView('table')">📋 表格视图</button>
            <button class="btn ${currentViewMode === 'calendar' ? 'btn-primary' : 'btn-secondary'}" onclick="switchAttendanceView('calendar')" style="margin-left: 8px;">📅 日历视图</button>
        </div>
    `;

    let content = '';

    if (currentViewMode === 'table') {
        content = `
            <div class="page-actions">
                ${canEdit ? '<button class="btn btn-primary" onclick="showAddAttModal()">+ 添加考勤</button>' : ''}
                <button class="btn btn-success" onclick="exportAttendance()" style="margin-left: 8px;">📥 导出考勤</button>
                ${(data || []).length !== validData.length ? '<span style="color: orange; margin-left: 12px;">（已过滤 ' + ((data || []).length - validData.length) + ' 条无效记录）</span>' : ''}
            </div>
            <div class="data-table">
                <table>
                    <thead>
                        <tr>
                            <th>工号</th>
                            <th>姓名</th>
                            <th>签到时间</th>
                            <th>签退时间</th>
                            <th>考勤日期</th>
                            <th>状态</th>
                            <th>备注</th>
                            ${canEdit ? '<th>操作</th>' : ''}
                        </tr>
                    </thead>
                    <tbody>
                        ${validData.map(att => `
                            <tr>
                                <td>${getEmpNo(att.empId)}</td>
                                <td>${getEmpName(att.empId)}</td>
                                <td>${att.clockIn || '-'}</td>
                                <td>${att.clockOut || '-'}</td>
                                <td>${att.attendDate || '-'}</td>
                                <td><span class="status-badge ${att.attendStatus === 0 ? 'status-active' : 'status-inactive'}">${att.attendStatus === 0 ? '正常' : '异常'}</span></td>
                                <td>${att.remark || '-'}</td>
                                ${canEdit ? `
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn btn-primary btn-sm" onclick='showEditAttModal(${JSON.stringify(att).replace(/'/g, "\\'")})'>编辑</button>
                                        ${canDelete ? '<button class="btn btn-danger btn-sm" onclick="deleteAtt(' + att.id + ')">删除</button>' : ''}
                                    </div>
                                </td>
                                ` : ''}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } else {
        content = renderAttendanceCalendar(validData);
    }

    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = viewSwitch + content;
    }
}

function switchAttendanceView(viewMode) {
    currentViewMode = viewMode;
    switchPage('attendance');
}

function renderAttendanceCalendar(data) {
    const year = currentCalendarMonth.getFullYear();
    const month = currentCalendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay();
    const totalDays = lastDay.getDate();

    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

    let calendarHtml = `
        <div class="calendar-container" style="max-width: 900px; margin: 0 auto;">
            <div class="calendar-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <button class="btn btn-secondary" onclick="changeCalendarMonth(-1)">◀ 上月</button>
                <h3 style="margin: 0;">${year}年${month + 1}月</h3>
                <button class="btn btn-secondary" onclick="changeCalendarMonth(1)">下月 ▶</button>
            </div>
            <div class="calendar-grid" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px;">
    `;

    weekdays.forEach(day => {
        calendarHtml += `<div class="calendar-day-header" style="text-align: center; font-weight: bold; padding: 8px; background: #f0f2f5; border-radius: 4px;">${day}</div>`;
    });

    for (let i = 0; i < startDay; i++) {
        calendarHtml += `<div class="calendar-day calendar-day-empty" style="min-height: 80px; border: 1px solid #e8e8e8; border-radius: 4px; padding: 4px;"></div>`;
    }

    for (let day = 1; day <= totalDays; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayAttendances = data.filter(a => a.attendDate === dateStr);

        let dayClass = 'calendar-day';
        let bgColor = '#fff';
        
        if (dayAttendances.length > 0) {
            const hasAbnormal = dayAttendances.some(a => a.attendStatus === 1);
            bgColor = hasAbnormal ? '#fff1f0' : '#f6ffed';
        }

        calendarHtml += `
            <div class="${dayClass}" style="min-height: 80px; border: 1px solid #e8e8e8; border-radius: 4px; padding: 4px; background: ${bgColor};">
                <div style="font-weight: bold; margin-bottom: 4px;">${day}</div>
                ${dayAttendances.length > 0 ? `
                    <div style="font-size: 12px;">
                        ${dayAttendances.slice(0, 3).map(att => `
                            <div style="padding: 2px 4px; margin: 1px 0; background: ${att.attendStatus === 0 ? '#52c41a20' : '#ff4d4f20'}; border-radius: 2px; color: ${att.attendStatus === 0 ? '#52c41a' : '#ff4d4f'};">
                                ${getEmpName(att.empId)}
                            </div>
                        `).join('')}
                        ${dayAttendances.length > 3 ? `<div style="color: #999;">+${dayAttendances.length - 3}条</div>` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }

    calendarHtml += `
            </div>
            <div style="margin-top: 16px; display: flex; gap: 16px; justify-content: center;">
                <div style="display: flex; align-items: center;">
                    <div style="width: 16px; height: 16px; background: #f6ffed; border: 1px solid #52c41a; margin-right: 4px; border-radius: 2px;"></div>
                    <span style="font-size: 14px;">正常</span>
                </div>
                <div style="display: flex; align-items: center;">
                    <div style="width: 16px; height: 16px; background: #fff1f0; border: 1px solid #ff4d4f; margin-right: 4px; border-radius: 2px;"></div>
                    <span style="font-size: 14px;">异常</span>
                </div>
            </div>
        </div>
    `;

    return calendarHtml;
}

function changeCalendarMonth(delta) {
    currentCalendarMonth.setMonth(currentCalendarMonth.getMonth() + delta);
    switchPage('attendance');
}

function exportAttendance() {
    const url = buildUrlWithAuthParams(API_BASE + '/att/export');
    window.location.href = url;
}

function renderSalary(data) {
    const validData = (data || []).filter(s => s.id && s.id > 0);
    const canEdit = isManagerOrAbove();
    const canDelete = isAdmin();

    const tableHtml = `
        <div class="page-actions">
            ${canEdit ? '<button class="btn btn-primary" onclick="showAddSalaryModal()">+ 添加工资</button>' : ''}
            ${(data || []).length !== validData.length ? '<span style="color: orange; margin-left: 12px;">（已过滤 ' + ((data || []).length - validData.length) + ' 条无效记录）</span>' : ''}
        </div>
        <div class="data-table">
            <table>
                <thead>
                    <tr>
                        <th>工号</th>
                        <th>姓名</th>
                        <th>年月</th>
                        <th>基本工资</th>
                        <th>奖金</th>
                        <th>扣款</th>
                        <th>实发工资</th>
                        <th>备注</th>
                        ${canEdit ? '<th>操作</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${validData.map(salary => `
                        <tr>
                            <td>${getEmpNo(salary.empId)}</td>
                            <td>${getEmpName(salary.empId)}</td>
                            <td>${salary.yearMonth || '-'}</td>
                            <td>¥${(salary.baseSalary || 0).toFixed(2)}</td>
                            <td>¥${(salary.bonus || 0).toFixed(2)}</td>
                            <td>¥${(salary.deduction || 0).toFixed(2)}</td>
                            <td style="font-weight: bold; color: #2d5a27;">¥${(salary.totalSalary || 0).toFixed(2)}</td>
                            <td>${salary.remark || '-'}</td>
                            ${canEdit ? `
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-primary btn-sm" onclick='showEditSalaryModal(${JSON.stringify(salary).replace(/'/g, "\\'")})'>编辑</button>
                                    ${canDelete ? '<button class="btn btn-danger btn-sm" onclick="deleteSalary(' + salary.id + ')">删除</button>' : ''}
                                </div>
                            </td>
                            ` : ''}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = tableHtml;
    }
}

function getSalaryFormHtml(salary = {}) {
    const empOptions = employees
        .filter(e => e.id && e.id > 0)
        .map(e => '<option value="' + e.id + '" ' + (salary.empId === e.id ? 'selected' : '') + '>' + e.empName + ' (' + e.empNo + ')</option>')
        .join('');

    return `
        <div class="form-group">
            <label>员工</label>
            <select id="salary-empId">
                <option value="">请选择员工</option>
                ${empOptions}
            </select>
        </div>
        <div class="form-group">
            <label>年月 (YYYY-MM)</label>
            <input type="text" id="salary-yearMonth" value="${salary.yearMonth || ''}" placeholder="例如：2026-05">
        </div>
        <div class="form-group">
            <label>基本工资</label>
            <input type="number" step="0.01" id="salary-baseSalary" value="${salary.baseSalary || ''}" placeholder="请输入基本工资">
        </div>
        <div class="form-group">
            <label>奖金</label>
            <input type="number" step="0.01" id="salary-bonus" value="${salary.bonus || ''}" placeholder="请输入奖金">
        </div>
        <div class="form-group">
            <label>扣款</label>
            <input type="number" step="0.01" id="salary-deduction" value="${salary.deduction || ''}" placeholder="请输入扣款">
        </div>
        <div class="form-group">
            <label>实发工资</label>
            <input type="number" step="0.01" id="salary-totalSalary" value="${salary.totalSalary || ''}" placeholder="请输入实发工资">
        </div>
        <div class="form-group">
            <label>备注</label>
            <input type="text" id="salary-remark" value="${salary.remark || ''}" placeholder="请输入备注">
        </div>
    `;
}

function showAddSalaryModal() {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    if (employees.length === 0) {
        loadReferenceData().then(() => showAddSalaryModal());
        return;
    }
    showModal('添加工资', getSalaryFormHtml(), handleAddSalarySubmit);
}

function handleAddSalarySubmit(modal) {
    const salary = {
        empId: parseInt(document.getElementById('salary-empId').value) || null,
        yearMonth: document.getElementById('salary-yearMonth').value || null,
        baseSalary: parseFloat(document.getElementById('salary-baseSalary').value) || 0,
        bonus: parseFloat(document.getElementById('salary-bonus').value) || 0,
        deduction: parseFloat(document.getElementById('salary-deduction').value) || 0,
        totalSalary: parseFloat(document.getElementById('salary-totalSalary').value) || 0,
        remark: document.getElementById('salary-remark').value || null
    };

    fetchAPI(API_BASE + '/salary/add', {
        method: 'POST',
        body: JSON.stringify(salary)
    }).then(result => {
        if (result.code === 200) {
            showMessage('添加成功');
            modal.remove();
            switchPage('salary');
        } else {
            showMessage(result.msg || '添加失败', 'error');
        }
    }).catch(err => {
        console.error('添加工资错误:', err);
        showMessage('网络错误: ' + (err.message || ''), 'error');
    });
}

function showEditSalaryModal(salary) {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    if (employees.length === 0) {
        loadReferenceData().then(() => showEditSalaryModal(salary));
        return;
    }
    showModal('编辑工资', getSalaryFormHtml(salary), (modal) => handleEditSalarySubmit(modal, salary));
}

function handleEditSalarySubmit(modal, salary) {
    const updatedSalary = {
        id: salary.id,
        empId: parseInt(document.getElementById('salary-empId').value) || null,
        yearMonth: document.getElementById('salary-yearMonth').value || null,
        baseSalary: parseFloat(document.getElementById('salary-baseSalary').value) || 0,
        bonus: parseFloat(document.getElementById('salary-bonus').value) || 0,
        deduction: parseFloat(document.getElementById('salary-deduction').value) || 0,
        totalSalary: parseFloat(document.getElementById('salary-totalSalary').value) || 0,
        remark: document.getElementById('salary-remark').value || null
    };

    fetchAPI(API_BASE + '/salary/update', {
        method: 'PUT',
        body: JSON.stringify(updatedSalary)
    }).then(result => {
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            switchPage('salary');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch(err => {
        console.error('编辑工资错误:', err);
        showMessage('网络错误: ' + (err.message || ''), 'error');
    });
}

function deleteSalary(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除', 'error');
        return;
    }
    if (!confirm('确定要删除这条工资记录吗？')) return;

    fetchAPI(API_BASE + '/salary/delete/' + id, {
        method: 'DELETE'
    }).then(result => {
        if (result.code === 200) {
            showMessage('删除成功');
            switchPage('salary');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch(err => {
        console.error('删除工资错误:', err);
        showMessage('网络错误: ' + (err.message || ''), 'error');
    });
}

function renderAnnouncement(data) {
    const validData = (data || []).filter(a => a.id && a.id > 0);
    const canEdit = isManagerOrAbove();
    const canDelete = isAdmin();

    const html = `
        <div class="page-actions">
            ${canEdit ? '<button class="btn btn-primary" onclick="showAddAnnouncementModal()">+ 发布公告</button>' : ''}
        </div>
        <div style="margin-top: 20px;">
            ${validData.length === 0 ? '<div class="welcome-section"><p>暂无公告</p></div>' : ''}
            ${validData.map(ann => `
                <div class="announcement-card" style="border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 20px; background: ${ann.isTop === 1 ? '#fff9e6' : 'white'};">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
                        <div>
                            <h3 style="margin: 0; color: #333; font-size: 18px;">
                                ${ann.isTop === 1 ? '<span style="color: #ff6b35;">[置顶]</span>' : ''}
                                ${ann.priority === 3 ? '<span style="color: #ff4d4f;">[紧急]</span>' : ann.priority === 2 ? '<span style="color: #faad14;">[重要]</span>' : ''}
                                ${ann.title || '无标题'}
                            </h3>
                            <p style="margin: 8px 0; color: #666; font-size: 14px;">
                                发布人：${getEmpName(ann.publisherId) || '-'} | 
                                发布时间：${ann.publishTime || '-'}
                            </p>
                        </div>
                        ${canEdit ? `
                            <div class="action-buttons">
                                <button class="btn btn-primary btn-sm" onclick='showEditAnnouncementModal(${JSON.stringify(ann).replace(/'/g, "\\'")})'>编辑</button>
                                ${canDelete ? '<button class="btn btn-danger btn-sm" onclick="deleteAnnouncement(' + ann.id + ')">删除</button>' : ''}
                            </div>
                        ` : ''}
                    </div>
                    <div style="white-space: pre-wrap; line-height: 1.6; color: #444;">
                        ${ann.content || '无内容'}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = html;
    }
}

function getAnnouncementFormHtml(ann = {}) {
    return `
        <div class="form-group">
            <label>标题</label>
            <input type="text" id="announcement-title" value="${ann.title || ''}" placeholder="请输入公告标题">
        </div>
        <div class="form-group">
            <label>内容</label>
            <textarea id="announcement-content" rows="6" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;" placeholder="请输入公告内容">${ann.content || ''}</textarea>
        </div>
        <div class="form-group">
            <label>优先级</label>
            <select id="announcement-priority">
                <option value="1" ${ann.priority === 1 ? 'selected' : ''}>普通</option>
                <option value="2" ${ann.priority === 2 ? 'selected' : ''}>重要</option>
                <option value="3" ${ann.priority === 3 ? 'selected' : ''}>紧急</option>
            </select>
        </div>
        <div class="form-group">
            <label>是否置顶</label>
            <select id="announcement-isTop">
                <option value="0" ${ann.isTop !== 1 ? 'selected' : ''}>否</option>
                <option value="1" ${ann.isTop === 1 ? 'selected' : ''}>是</option>
            </select>
        </div>
    `;
}

function showAddAnnouncementModal() {
    if (!isManagerOrAbove()) {
        showMessage('只有管理员可以发布公告', 'error');
        return;
    }
    showModal('发布公告', getAnnouncementFormHtml(), handleAddAnnouncementSubmit);
}

function handleAddAnnouncementSubmit(modal) {
    const announcement = {
        title: document.getElementById('announcement-title').value || null,
        content: document.getElementById('announcement-content').value || null,
        priority: parseInt(document.getElementById('announcement-priority').value) || 1,
        isTop: parseInt(document.getElementById('announcement-isTop').value) || 0
    };

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/announcement/add'), {
        method: 'POST',
        body: JSON.stringify(announcement)
    }).then(result => {
        if (result.code === 200) {
            showMessage('发布成功');
            modal.remove();
            switchPage('announcement');
        } else {
            showMessage(result.msg || '发布失败', 'error');
        }
    }).catch(err => {
        console.error('发布公告错误:', err);
        showMessage('网络错误: ' + (err.message || ''), 'error');
    });
}

function showEditAnnouncementModal(ann) {
    if (!isManagerOrAbove()) {
        showMessage('只有管理员可以编辑公告', 'error');
        return;
    }
    showModal('编辑公告', getAnnouncementFormHtml(ann), (modal) => handleEditAnnouncementSubmit(modal, ann));
}

function handleEditAnnouncementSubmit(modal, ann) {
    const updatedAnnouncement = {
        id: ann.id,
        title: document.getElementById('announcement-title').value || null,
        content: document.getElementById('announcement-content').value || null,
        priority: parseInt(document.getElementById('announcement-priority').value) || 1,
        isTop: parseInt(document.getElementById('announcement-isTop').value) || 0
    };

    fetchAPI(API_BASE + '/announcement/update', {
        method: 'PUT',
        body: JSON.stringify(updatedAnnouncement)
    }).then(result => {
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            switchPage('announcement');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch(err => {
        console.error('编辑公告错误:', err);
        showMessage('网络错误: ' + (err.message || ''), 'error');
    });
}

function deleteAnnouncement(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除', 'error');
        return;
    }
    if (!confirm('确定要删除这条公告吗？')) return;

    fetchAPI(API_BASE + '/announcement/delete/' + id, {
        method: 'DELETE'
    }).then(result => {
        if (result.code === 200) {
            showMessage('删除成功');
            switchPage('announcement');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch(err => {
        console.error('删除公告错误:', err);
        showMessage('网络错误: ' + (err.message || ''), 'error');
    });
}

function getAttFormHtml(att = {}) {
    const formatTime = (time) => {
        if (!time) return '';
        if (typeof time === 'string' && time.length === 5) {
            return time + ':00';
        }
        return time;
    };

    return `
        <div class="form-group">
            <label>员工ID</label>
            <input type="number" id="att-empId" value="${att.empId || ''}" placeholder="请输入员工ID">
        </div>
        <div class="form-group">
            <label>签到时间</label>
            <input type="time" step="1" id="att-clockIn" value="${formatTime(att.clockIn)}">
        </div>
        <div class="form-group">
            <label>签退时间</label>
            <input type="time" step="1" id="att-clockOut" value="${formatTime(att.clockOut)}">
        </div>
        <div class="form-group">
            <label>考勤日期</label>
            <input type="date" id="att-attendDate" value="${att.attendDate || ''}">
        </div>
        <div class="form-group">
            <label>状态</label>
            <select id="att-attendStatus">
                <option value="0" ${att.attendStatus === 0 ? 'selected' : ''}>正常</option>
                <option value="1" ${att.attendStatus === 1 ? 'selected' : ''}>异常</option>
            </select>
        </div>
        <div class="form-group">
            <label>备注</label>
            <input type="text" id="att-remark" value="${att.remark || ''}" placeholder="请输入备注">
        </div>
    `;
}

function showAddAttModal() {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    showModal('添加考勤', getAttFormHtml(), handleAddAttSubmit);
}

function handleAddAttSubmit(modal) {
    const formatTimeValue = (timeStr) => {
        if (!timeStr) return null;
        if (timeStr.length === 5) {
            return timeStr + ':00';
        }
        return timeStr;
    };

    const att = {
        empId: document.getElementById('att-empId').value ? parseInt(document.getElementById('att-empId').value) : null,
        clockIn: formatTimeValue(document.getElementById('att-clockIn').value),
        clockOut: formatTimeValue(document.getElementById('att-clockOut').value),
        attendDate: document.getElementById('att-attendDate').value || null,
        attendStatus: parseInt(document.getElementById('att-attendStatus').value)
    };

    console.log('提交的考勤数据:', att);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/att/add'), {
        method: 'POST',
        body: JSON.stringify(att)
    }).then(result => {
        console.log('添加考勤响应:', result);
        if (result.code === 200) {
            showMessage('添加成功');
            modal.remove();
            switchPage('attendance');
        } else {
            showMessage(result.msg || '添加失败', 'error');
        }
    }).catch((err) => {
        console.error('添加考勤错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function showEditAttModal(att) {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    showModal('编辑考勤', getAttFormHtml(att), (modal) => handleEditAttSubmit(modal, att));
}

function handleEditAttSubmit(modal, att) {
    const formatTimeValue = (timeStr) => {
        if (!timeStr) return null;
        if (timeStr.length === 5) {
            return timeStr + ':00';
        }
        return timeStr;
    };

    const updatedAtt = {
        id: att.id,
        empId: document.getElementById('att-empId').value ? parseInt(document.getElementById('att-empId').value) : null,
        clockIn: formatTimeValue(document.getElementById('att-clockIn').value),
        clockOut: formatTimeValue(document.getElementById('att-clockOut').value),
        attendDate: document.getElementById('att-attendDate').value || null,
        attendStatus: parseInt(document.getElementById('att-attendStatus').value)
    };

    console.log('编辑的考勤数据:', updatedAtt);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/att/update'), {
        method: 'PUT',
        body: JSON.stringify(updatedAtt)
    }).then(result => {
        console.log('编辑考勤响应:', result);
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            switchPage('attendance');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch((err) => {
        console.error('编辑考勤错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function deleteAtt(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除考勤', 'error');
        return;
    }
    
    if (!confirm('确定要删除这条考勤记录吗？')) return;

    console.log('删除考勤 ID:', id);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/att/delete/' + id), {
        method: 'DELETE'
    }).then(result => {
        console.log('删除考勤响应:', result);
        if (result.code === 200) {
            showMessage('删除成功');
            switchPage('attendance');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch((err) => {
        console.error('删除考勤错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function renderLeave(data) {
    const validData = (data || []).filter(l => l.id && l.id > 0);
    const canEdit = isManagerOrAbove();
    const canDelete = isAdmin();
    const canApply = true; // 所有人都可以申请

    const tableHtml = `
        <div class="page-actions">
            ${canApply ? '<button class="btn btn-primary" onclick="showAddLeaveModal()">+ 申请请假</button>' : ''}
            ${(data || []).length !== validData.length ? '<span style="color: orange; margin-left: 12px;">（已过滤 ' + ((data || []).length - validData.length) + ' 条无效记录）</span>' : ''}
        </div>
        <div class="data-table">
            <table>
                <thead>
                    <tr>
                        <th>工号</th>
                        <th>姓名</th>
                        <th>请假类型</th>
                        <th>开始日期</th>
                        <th>结束日期</th>
                        <th>天数</th>
                        <th>原因</th>
                        <th>审核状态</th>
                        ${canEdit ? '<th>操作</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${validData.map(lv => `
                        <tr>
                            <td>${getEmpNo(lv.empId)}</td>
                            <td>${getEmpName(lv.empId)}</td>
                            <td>${lv.leaveType || '-'}</td>
                            <td>${lv.startDate || '-'}</td>
                            <td>${lv.endDate || '-'}</td>
                            <td>${lv.leaveDays || '-'}</td>
                            <td>${lv.reason || '-'}</td>
                            <td><span class="status-badge ${lv.auditStatus === 1 ? 'status-active' : lv.auditStatus === 0 ? '' : 'status-inactive'}">${lv.auditStatus === 1 ? '已通过' : lv.auditStatus === 0 ? '待审核' : '已拒绝'}</span></td>
                            ${canEdit ? `
                            <td>
                                <div class="action-buttons">
                                    <button class="btn btn-primary btn-sm" onclick='showEditLeaveModal(${JSON.stringify(lv).replace(/'/g, "\\'")})'>编辑</button>
                                    ${canDelete ? '<button class="btn btn-danger btn-sm" onclick="deleteLeave(' + lv.id + ')">删除</button>' : ''}
                                </div>
                            </td>
                            ` : ''}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = tableHtml;
    }
}

function getLeaveFormHtml(lv = {}) {
    const isEditMode = lv && lv.id;
    const empId = isEditMode ? lv.empId : (currentUser ? currentUser.id : '');
    
    let empIdField = '';
    if (isEmployee() && !isEditMode) {
        // 普通员工新增请假，显示只读信息
        empIdField = `
            <div class="form-group">
                <label>工号</label>
                <input type="text" value="${currentUser ? currentUser.empNo : ''}" disabled style="background: #f5f5f5;">
            </div>
            <div class="form-group">
                <label>姓名</label>
                <input type="text" value="${currentUser ? currentUser.empName : ''}" disabled style="background: #f5f5f5;">
            </div>
        `;
    } else if (isManagerOrAbove() || isEditMode) {
        // 经理或编辑模式，显示可选择的员工
        const empOptions = employees
            .filter(e => e.id && e.id > 0)
            .map(e => `<option value="${e.id}" ${lv.empId === e.id ? 'selected' : ''}>${e.empName} (${e.empNo})</option>`)
            .join('');
        
        empIdField = `
            <div class="form-group">
                <label>员工</label>
                <select id="leave-empId">
                    <option value="">请选择员工</option>
                    ${empOptions}
                </select>
            </div>
        `;
    }
    
    return `
        ${empIdField}
        <div class="form-group">
            <label>请假类型</label>
            <select id="leave-leaveType">
                <option value="1" ${lv.leaveType === 1 ? 'selected' : ''}>事假</option>
                <option value="2" ${lv.leaveType === 2 ? 'selected' : ''}>病假</option>
                <option value="3" ${lv.leaveType === 3 ? 'selected' : ''}>年假</option>
                <option value="4" ${lv.leaveType === 4 ? 'selected' : ''}>其他</option>
            </select>
        </div>
        <div class="form-group">
            <label>开始日期</label>
            <input type="date" id="leave-startDate" value="${lv.startDate || ''}">
        </div>
        <div class="form-group">
            <label>结束日期</label>
            <input type="date" id="leave-endDate" value="${lv.endDate || ''}">
        </div>
        <div class="form-group">
            <label>天数</label>
            <input type="number" step="0.1" id="leave-leaveDays" value="${lv.leaveDays || ''}" placeholder="请输入天数">
        </div>
        <div class="form-group">
            <label>原因</label>
            <input type="text" id="leave-reason" value="${lv.reason || ''}" placeholder="请输入原因">
        </div>
        <div class="form-group">
            <label>审核状态</label>
            <select id="leave-auditStatus">
                <option value="0" ${lv.auditStatus === 0 ? 'selected' : ''}>待审核</option>
                <option value="1" ${lv.auditStatus === 1 ? 'selected' : ''}>已通过</option>
                <option value="2" ${lv.auditStatus === 2 ? 'selected' : ''}>已拒绝</option>
            </select>
        </div>
    `;
}

function showAddLeaveModal() {
    showModal('申请请假', getLeaveFormHtml(), handleAddLeaveSubmit);
}

function handleAddLeaveSubmit(modal) {
    let empId = null;
    
    if (isEmployee()) {
        // 普通员工申请请假，使用当前登录用户的ID
        empId = currentUser ? currentUser.id : null;
    } else {
        // 管理员或经理可以选择员工
        empId = document.getElementById('leave-empId').value ? parseInt(document.getElementById('leave-empId').value) : null;
    }
    
    const leave = {
        empId: empId,
        leaveType: document.getElementById('leave-leaveType').value ? parseInt(document.getElementById('leave-leaveType').value) : null,
        startDate: document.getElementById('leave-startDate').value || null,
        endDate: document.getElementById('leave-endDate').value || null,
        leaveDays: document.getElementById('leave-leaveDays').value ? parseFloat(document.getElementById('leave-leaveDays').value) : null,
        reason: document.getElementById('leave-reason').value || null,
        auditStatus: parseInt(document.getElementById('leave-auditStatus').value)
    };

    console.log('提交的请假数据:', leave);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/leave/add'), {
        method: 'POST',
        body: JSON.stringify(leave)
    }).then(result => {
        console.log('添加请假响应:', result);
        if (result.code === 200) {
            showMessage('申请成功');
            modal.remove();
            switchPage('leave');
        } else {
            showMessage(result.msg || '申请失败', 'error');
        }
    }).catch((err) => {
        console.error('添加请假错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function showEditLeaveModal(lv) {
    if (!isManagerOrAbove()) {
        showMessage('没有权限', 'error');
        return;
    }
    showModal('编辑请假', getLeaveFormHtml(lv), (modal) => handleEditLeaveSubmit(modal, lv));
}

function handleEditLeaveSubmit(modal, lv) {
    const updatedLeave = {
        id: lv.id,
        empId: document.getElementById('leave-empId').value ? parseInt(document.getElementById('leave-empId').value) : null,
        leaveType: document.getElementById('leave-leaveType').value ? parseInt(document.getElementById('leave-leaveType').value) : null,
        startDate: document.getElementById('leave-startDate').value || null,
        endDate: document.getElementById('leave-endDate').value || null,
        leaveDays: document.getElementById('leave-leaveDays').value ? parseFloat(document.getElementById('leave-leaveDays').value) : null,
        reason: document.getElementById('leave-reason').value || null,
        auditStatus: parseInt(document.getElementById('leave-auditStatus').value)
    };

    console.log('编辑的请假数据:', updatedLeave);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/leave/update'), {
        method: 'PUT',
        body: JSON.stringify(updatedLeave)
    }).then(result => {
        console.log('编辑请假响应:', result);
        if (result.code === 200) {
            showMessage('更新成功');
            modal.remove();
            switchPage('leave');
        } else {
            showMessage(result.msg || '更新失败', 'error');
        }
    }).catch((err) => {
        console.error('编辑请假错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

function deleteLeave(id) {
    if (!isAdmin()) {
        showMessage('只有超级管理员可以删除请假', 'error');
        return;
    }
    
    if (!confirm('确定要删除这条请假记录吗？')) return;

    console.log('删除请假 ID:', id);

    fetchAPI(buildUrlWithAuthParams(API_BASE + '/leave/delete/' + id), {
        method: 'DELETE'
    }).then(result => {
        console.log('删除请假响应:', result);
        if (result.code === 200) {
            showMessage('删除成功');
            switchPage('leave');
        } else {
            showMessage(result.msg || '删除失败', 'error');
        }
    }).catch((err) => {
        console.error('删除请假错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

console.log('=== main.js 加载完成 ===');

// ========== 修改密码页面 ==========
function renderChangePassword() {
    const tableHtml = `
        <div class="form-container" style="max-width: 500px; margin: 0 auto;">
            <h3>修改密码</h3>
            <div class="form-group">
                <label>工号</label>
                <input type="text" value="${currentUser ? currentUser.empNo : ''}" disabled style="background: #f5f5f5;">
            </div>
            <div class="form-group">
                <label>姓名</label>
                <input type="text" value="${currentUser ? currentUser.empName : ''}" disabled style="background: #f5f5f5;">
            </div>
            <div class="form-group">
                <label>旧密码</label>
                <input type="password" id="oldPassword" placeholder="请输入旧密码">
            </div>
            <div class="form-group">
                <label>新密码</label>
                <input type="password" id="newPassword" placeholder="请输入新密码">
            </div>
            <div class="form-group">
                <label>确认新密码</label>
                <input type="password" id="confirmNewPassword" placeholder="请再次输入新密码">
            </div>
            <button class="btn btn-primary" onclick="handleChangePassword()">确认修改</button>
        </div>
    `;
    const contentBody = document.getElementById('content-body');
    if (contentBody) {
        contentBody.innerHTML = tableHtml;
    }
}

function handleChangePassword() {
    const oldPassword = document.getElementById('oldPassword').value.trim();
    const newPassword = document.getElementById('newPassword').value.trim();
    const confirmNewPassword = document.getElementById('confirmNewPassword').value.trim();

    if (!oldPassword || !newPassword || !confirmNewPassword) {
        showMessage('请填写所有密码字段', 'error');
        return;
    }

    if (newPassword !== confirmNewPassword) {
        showMessage('两次输入的新密码不一致', 'error');
        return;
    }

    const requestData = {
        empId: currentUser.id,
        oldPassword: oldPassword,
        newPassword: newPassword
    };

    console.log('修改密码请求:', requestData);

    fetchAPI(API_BASE + '/employee/changePassword', {
        method: 'POST',
        body: JSON.stringify(requestData)
    }).then(result => {
        console.log('修改密码响应:', result);
        if (result.code === 200) {
            showMessage('密码修改成功，请重新登录');
            setTimeout(() => {
                logout();
            }, 1500);
        } else {
            showMessage(result.msg || '密码修改失败', 'error');
        }
    }).catch((err) => {
        console.error('修改密码错误:', err);
        showMessage('网络错误: ' + (err.message || '请检查后端是否启动'), 'error');
    });
}

