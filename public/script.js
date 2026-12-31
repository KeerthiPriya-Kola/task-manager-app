const API_BASE = ''; // Use relative paths since we're serving from same origin
const API_TASK = '/api/tasks';
const API_WS = '/api/workspaces';
const API_LOGIN = '/api/login';
const API_REGISTER = '/api/register';
const API_DELETE_ACCOUNT = '/api/delete-account';

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const appContainer = document.getElementById('app-container');
const loginBtn = document.getElementById('login-btn');
const showRegisterBtn = document.getElementById('show-register-btn');
const backToLoginBtn = document.getElementById('back-to-login-btn');
const registerBtn = document.getElementById('register-btn');
const loginCard = document.querySelector('.login-card');
const registerCard = document.getElementById('register-card');
const accountBtn = document.getElementById('account-btn');
const accountDropdown = document.getElementById('account-dropdown');
const logoutBtn = document.getElementById('logout-btn');
const deleteAccountBtn = document.getElementById('delete-account-btn');
const usernameDisplay = document.getElementById('username-display');
const confirmDialog = document.getElementById('confirm-dialog');
const confirmTitle = document.getElementById('confirm-title');
const confirmMessage = document.getElementById('confirm-message');
const confirmCancel = document.getElementById('confirm-cancel');
const confirmOk = document.getElementById('confirm-ok');

// Existing DOM elements
const addBtn = document.getElementById('add-btn');
const taskInput = document.getElementById('task-input');
const reminderInput = document.getElementById('reminder-input');
const workspaceSelect = document.getElementById('workspace-select');
const wsInput = document.getElementById('workspace-input');
const addWsBtn = document.getElementById('add-ws-btn');
const tasksList = document.getElementById('tasks-list');
const workspacesList = document.getElementById('custom-workspaces-list');
const toast = document.getElementById('toast');

const totalTasksEl = document.getElementById('total-tasks');
const completedTasksEl = document.getElementById('completed-tasks');
const pendingTasksEl = document.getElementById('pending-tasks');
const allTasksCountEl = document.getElementById('all-tasks-count');
const todayTasksCountEl = document.getElementById('today-tasks-count');
const statsCompletedEl = document.getElementById('stats-completed');
const statsPendingEl = document.getElementById('stats-pending');
const statsRemindersEl = document.getElementById('stats-reminders');
const currentWorkspaceTitle = document.getElementById('current-workspace-title');
const currentWorkspaceSubtitle = document.getElementById('current-workspace-subtitle');
const currentDateEl = document.getElementById('current-date');

const MOTIVATIONAL = ["Great job! 🎉", "One step closer! 💪", "Nice work! ✨", "Task conquered! 🏆", "You're on a roll! 🔥"];
let scheduledTimeouts = new Map();
let workspaces = [];
let tasks = [];
let completedTasksToday = 0;
let lastCompletionDate = new Date().toDateString();
let currentWorkspaceFilter = null;
let currentView = 'all';
let searchQuery = '';

// Authentication state
let currentUser = null;
let currentUserId = null;

// Enhanced initialization
function init() {
    console.log('Initializing app...');
    setupAuthEventListeners();
    checkAuthStatus();
}

function checkAuthStatus() {
    const savedUser = localStorage.getItem('currentUser');
    const savedUserId = localStorage.getItem('currentUserId');
    
    if (savedUser && savedUserId) {
        console.log('Found saved user:', savedUser);
        currentUser = savedUser;
        currentUserId = savedUserId;
        showApp();
    } else {
        console.log('No saved user found, showing login');
        showLogin();
    }
}

function setupAuthEventListeners() {
    console.log('Setting up auth event listeners...');
    
    // Login form
    loginBtn.addEventListener('click', handleLogin);
    document.getElementById('login-username').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });
    document.getElementById('login-password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });

    // Register form
    showRegisterBtn.addEventListener('click', showRegisterForm);
    backToLoginBtn.addEventListener('click', showLoginForm);
    registerBtn.addEventListener('click', handleRegister);
    document.getElementById('register-username').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleRegister();
    });
    document.getElementById('register-password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleRegister();
    });
    document.getElementById('confirm-password').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleRegister();
    });

    // Account menu
    accountBtn.addEventListener('click', toggleAccountDropdown);
    logoutBtn.addEventListener('click', () => showLogoutConfirmation());
    deleteAccountBtn.addEventListener('click', () => showDeleteAccountConfirmation());

    // Confirmation dialog
    confirmCancel.addEventListener('click', hideConfirmationDialog);
    confirmOk.addEventListener('click', handleConfirmation);

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!accountBtn.contains(e.target) && !accountDropdown.contains(e.target)) {
            accountDropdown.classList.add('hidden');
        }
    });
}

async function handleLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    if (!username || !password) {
        showToast('Please enter both username and password', 'error');
        return;
    }

    try {
        console.log('🔐 Attempting login for user:', username);
        const res = await fetch(API_LOGIN, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        console.log('📡 Login response status:', res.status);
        
        let data;
        try {
            const responseText = await res.text();
            console.log('📄 Raw login response:', responseText);
            
            if (responseText) {
                data = JSON.parse(responseText);
            } else {
                data = {};
            }
        } catch (parseError) {
            console.error('❌ Failed to parse login response:', parseError);
            showToast('Login failed: Invalid server response', 'error');
            return;
        }

        console.log('📊 Parsed login data:', data);

        if (!res.ok) {
            console.log('❌ Login failed with status:', res.status, 'Response:', data);
            
            let errorMessage = 'Invalid username or password';
            
            if (data && data.error) {
                errorMessage = data.error;
            } else if (data && data.message) {
                errorMessage = data.message;
            } else if (res.status === 401) {
                errorMessage = 'Invalid username or password';
            } else if (res.status === 400) {
                errorMessage = 'Username and password are required';
            }
            
            console.log('🚨 Showing error:', errorMessage);
            showToast(errorMessage, 'error');
            return;
        }

        // Check if response indicates success
        if (data.success === false) {
            const errorMsg = data.error || 'Login failed';
            console.log('❌ Login response indicates failure:', errorMsg);
            showToast(errorMsg, 'error');
            return;
        }

        if (!data.userId || !data.username) {
            console.error('❌ Login response missing required data:', data);
            showToast('Login failed: Invalid server response', 'error');
            return;
        }

        console.log('✅ Login successful for user:', data.username);
        currentUser = data.username;
        currentUserId = data.userId;
        
        // Save to localStorage
        localStorage.setItem('currentUser', currentUser);
        localStorage.setItem('currentUserId', currentUserId);
        
        showApp();
        showToast('Login successful!', 'success');
        
    } catch (error) {
        console.error('❌ Login error:', error);
        showToast('Login failed. Please try again.', 'error');
    }
}

async function handleRegister() {
    const username = document.getElementById('register-username').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (!username || !password || !confirmPassword) {
        showToast('Please fill all fields', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }

    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }

    try {
        console.log('👤 Attempting registration for user:', username);
        const res = await fetch(API_REGISTER, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        console.log('📡 Registration response status:', res.status);
        
        let data;
        try {
            const responseText = await res.text();
            console.log('📄 Raw registration response:', responseText);
            
            if (responseText) {
                data = JSON.parse(responseText);
            } else {
                data = {};
            }
        } catch (parseError) {
            console.error('❌ Failed to parse registration response:', parseError);
            showToast('Registration failed: Invalid server response', 'error');
            return;
        }

        console.log('📊 Parsed registration data:', data);

        if (!res.ok) {
            console.log('❌ Registration failed with status:', res.status, 'Response:', data);
            
            let errorMessage = 'Registration failed';
            
            if (data && data.error) {
                errorMessage = data.error;
            } else if (data && data.message) {
                errorMessage = data.message;
            } else if (res.status === 409) {
                errorMessage = 'Username already exists';
            } else if (res.status === 400) {
                errorMessage = 'Invalid registration data';
            }
            
            console.log('🚨 Showing error:', errorMessage);
            showToast(errorMessage, 'error');
            return;
        }

        // Check if response indicates success
        if (data.success === false) {
            const errorMsg = data.error || 'Registration failed';
            console.log('❌ Registration response indicates failure:', errorMsg);
            showToast(errorMsg, 'error');
            return;
        }

        if (!data.userId || !data.username) {
            console.error('❌ Registration response missing required data:', data);
            showToast('Registration failed: Invalid server response', 'error');
            return;
        }

        console.log('✅ Registration successful for user:', data.username);
        currentUser = data.username;
        currentUserId = data.userId;
        
        localStorage.setItem('currentUser', currentUser);
        localStorage.setItem('currentUserId', currentUserId);
        
        showApp();
        showToast('Account created successfully!', 'success');
        
        // Clear register form
        document.getElementById('register-username').value = '';
        document.getElementById('register-password').value = '';
        document.getElementById('confirm-password').value = '';
        
    } catch (error) {
        console.error('❌ Registration error:', error);
        showToast('Registration failed. Please try again.', 'error');
    }
}

function showLoginForm() {
    loginCard.classList.remove('hidden');
    registerCard.classList.add('hidden');
}

function showRegisterForm() {
    loginCard.classList.add('hidden');
    registerCard.classList.remove('hidden');
}

function showLogin() {
    loginScreen.classList.remove('hidden');
    appContainer.classList.add('hidden');
}

function showApp() {
    loginScreen.classList.add('hidden');
    appContainer.classList.remove('hidden');
    
    usernameDisplay.textContent = currentUser;
    initializeApp();
}

function toggleAccountDropdown() {
    accountDropdown.classList.toggle('hidden');
}

function showLogoutConfirmation() {
    showConfirmationDialog(
        'Confirm Logout',
        'Are you sure you want to log out?',
        'logout'
    );
}

function showDeleteAccountConfirmation() {
    showConfirmationDialog(
        'Delete Account',
        'Are you sure you want to delete your account? This will permanently remove all your tasks, workspaces, and data.',
        'deleteAccount'
    );
}

function showConfirmationDialog(title, message, action) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmOk.setAttribute('data-action', action);
    confirmDialog.classList.remove('hidden');
}

function hideConfirmationDialog() {
    confirmDialog.classList.add('hidden');
    confirmOk.removeAttribute('data-action');
}

async function handleConfirmation() {
    const action = confirmOk.getAttribute('data-action');
    
    if (action === 'logout') {
        await handleLogout();
    } else if (action === 'deleteAccount') {
        await handleDeleteAccount();
    }
    
    hideConfirmationDialog();
}

async function handleLogout() {
    currentUser = null;
    currentUserId = null;
    localStorage.removeItem('currentUser');
    localStorage.removeItem('currentUserId');
    
    tasks = [];
    workspaces = [];
    completedTasksToday = 0;
    currentWorkspaceFilter = null;
    
    showLogin();
    showToast('Logged out successfully', 'success');
}

async function handleDeleteAccount() {
    try {
        const res = await fetch(API_DELETE_ACCOUNT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUserId })
        });

        let data;
        try {
            data = await res.json();
        } catch (parseError) {
            console.error('Failed to parse response:', parseError);
            showToast('Failed to delete account: Invalid server response', 'error');
            return;
        }

        if (!res.ok) {
            const errorMsg = data?.error || 'Failed to delete account';
            showToast(errorMsg, 'error');
            return;
        }

        currentUser = null;
        currentUserId = null;
        localStorage.removeItem('currentUser');
        localStorage.removeItem('currentUserId');
        
        tasks = [];
        workspaces = [];
        completedTasksToday = 0;
        currentWorkspaceFilter = null;
        
        showLogin();
        showToast('Account deleted successfully', 'success');
        
    } catch (error) {
        console.error('Account deletion error:', error);
        showToast('Failed to delete account', 'error');
    }
}

function initializeApp() {
    console.log('Initializing app for user:', currentUser);
    updateDateDisplay();
    fetchWorkspaces();
    fetchTasks();
    setupAppEventListeners();
    loadCompletedTasksToday();
    setInterval(updateDateDisplay, 60000);
    
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    updateWorkspaceTitle(null);
}

function updateDateDisplay() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    currentDateEl.textContent = now.toLocaleDateString('en-US', options);
}

function showToast(msg, type = 'default', timeout = 3000) {
    console.log('Showing toast:', msg, type);
    
    // Ensure toast element exists
    if (!toast) {
        console.error('Toast element not found!');
        return;
    }
    
    // Reset and prepare toast
    toast.textContent = msg;
    toast.className = 'toast';
    
    // Add type class
    if (type === 'success') {
        toast.classList.add('success');
    } else if (type === 'warning') {
        toast.classList.add('warning');
    } else if (type === 'error') {
        toast.classList.add('error');
    }
    
    // Ensure it's visible and positioned
    toast.style.display = 'block';
    toast.classList.remove('hidden');
    
    // Force reflow
    void toast.offsetWidth;
    
    // Add show class with slight delay
    setTimeout(() => {
        toast.classList.add('show');
        console.log('Toast should be visible now');
    }, 10);
    
    // Hide after timeout
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.classList.add('hidden');
            toast.style.display = 'none';
            toast.className = 'toast hidden';
        }, 300);
    }, timeout);
}

function loadCompletedTasksToday() {
    const today = new Date().toDateString();
    const saved = localStorage.getItem(`completedTasksToday_${currentUserId}`);
    const savedDate = localStorage.getItem(`lastCompletionDate_${currentUserId}`);
    
    if (savedDate === today && saved) {
        completedTasksToday = parseInt(saved);
    } else {
        completedTasksToday = 0;
        localStorage.setItem(`completedTasksToday_${currentUserId}`, '0');
        localStorage.setItem(`lastCompletionDate_${currentUserId}`, today);
    }
    statsCompletedEl.textContent = completedTasksToday;
}

function saveCompletedTasksToday() {
    localStorage.setItem(`completedTasksToday_${currentUserId}`, completedTasksToday.toString());
    localStorage.setItem(`lastCompletionDate_${currentUserId}`, new Date().toDateString());
}

function updateStatistics() {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.isCompleted).length;
    const pendingTasks = totalTasks - completedTasks;
    
    const today = new Date().toDateString();
    const todayTasks = tasks.filter(task => {
        const taskDate = new Date(task.createdAt).toDateString();
        return taskDate === today;
    });
    
    const tasksWithReminders = tasks.filter(t => t.reminderTime && !t.isCompleted).length;
    
    totalTasksEl.textContent = totalTasks;
    completedTasksEl.textContent = completedTasks;
    pendingTasksEl.textContent = pendingTasks;
    allTasksCountEl.textContent = totalTasks;
    todayTasksCountEl.textContent = todayTasks.length;
    
    statsCompletedEl.textContent = completedTasksToday;
    statsPendingEl.textContent = pendingTasks;
    statsRemindersEl.textContent = tasksWithReminders;
}

async function fetchWorkspaces() {
    try {
        const res = await fetch(`${API_WS}?userId=${currentUserId}`);
        
        if (!res.ok) throw new Error('Failed to fetch workspaces');
        workspaces = await res.json();
        renderWorkspaces();
        renderWorkspaceOptions();
    } catch (error) {
        console.error('Error fetching workspaces:', error);
        showToast('Failed to load workspaces', 'error');
        workspaces = [];
        renderWorkspaces();
        renderWorkspaceOptions();
    }
}

function renderWorkspaceOptions() {
    workspaceSelect.innerHTML = '<option value="">No workspace</option>';
    workspaces.forEach(ws => {
        const opt = document.createElement('option');
        opt.value = ws.id;
        opt.textContent = ws.name;
        workspaceSelect.appendChild(opt);
    });
}

function renderWorkspaces() {
    workspacesList.innerHTML = '';
const myTasksLi = document.createElement('li');
    myTasksLi.className = `nav-item ${currentWorkspaceFilter === null ? 'active' : ''}`;
    myTasksLi.setAttribute('data-workspace', 'mytasks');
    
    const myTasksCount = tasks.filter(t => !t.workspaceId).length;
    
    myTasksLi.innerHTML = `
        <div class="workspace-content">
            <i class="fas fa-tasks" style="color: #6366f1"></i>
            <span class="workspace-name">My Tasks</span>
            <span class="task-count">${myTasksCount}</span>
        </div>
    `;

myTasksLi.addEventListener('click', (e) => {
        if (!e.target.closest('.workspace-actions')) {
            currentWorkspaceFilter = null;
            document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
            myTasksLi.classList.add('active');
            renderFilteredTasks();
            updateWorkspaceTitle(null);
        }
    });
    
    workspacesList.appendChild(myTasksLi);
    
    workspaces.forEach(ws => {
        const li = document.createElement('li');
        li.className = `nav-item ${currentWorkspaceFilter === ws.id ? 'active' : ''}`;
        li.setAttribute('data-workspace', ws.id);
        
        const wsTasks = tasks.filter(t => t.workspaceId === ws.id);
        
        li.innerHTML = `
            <div class="workspace-content">
                <i class="fas fa-folder" style="color: ${ws.color || '#6366f1'}"></i>
                <span class="workspace-name">${ws.name}</span>
                <span class="task-count">${wsTasks.length}</span>
            </div>
            <div class="workspace-actions">
                <button class="icon-btn edit-workspace-btn" title="Edit workspace">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="icon-btn delete-workspace-btn" title="Delete workspace">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        li.addEventListener('click', (e) => {
            if (!e.target.closest('.workspace-actions')) {
                currentWorkspaceFilter = ws.id;
                document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
                li.classList.add('active');
                renderFilteredTasks();
                updateWorkspaceTitle(ws.name);
            }
        });
        
        const editBtn = li.querySelector('.edit-workspace-btn');
        const deleteBtn = li.querySelector('.delete-workspace-btn');
        
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            editWorkspace(ws);
        });
        
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteWorkspace(ws.id);
        });
        
        workspacesList.appendChild(li);
    });
}

async function editWorkspace(workspace) {
    const newName = prompt('Enter new workspace name:', workspace.name);
    if (newName && newName.trim() !== '' && newName !== workspace.name) {
        try {
            const res = await fetch(`${API_WS}/${workspace.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName.trim(), userId: currentUserId })
            });
            
            if (!res.ok) throw new Error('Failed to update workspace');
            
            workspace.name = newName.trim();
            renderWorkspaces();
            renderWorkspaceOptions();
            showToast('Workspace updated', 'success');
        } catch (error) {
            console.error('Error updating workspace:', error);
            showToast('Failed to update workspace', 'error');
        }
    }
}

async function deleteWorkspace(workspaceId) {
    const workspace = workspaces.find(ws => ws.id === workspaceId);
    if (!workspace) return;
    
    if (confirm(`Delete workspace "${workspace.name}"? Tasks in this workspace will be moved to no workspace.`)) {
        try {
            const res = await fetch(`${API_WS}/${workspaceId}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: currentUserId })
            });
            
            if (!res.ok) throw new Error('Failed to delete workspace');
            
            workspaces = workspaces.filter(ws => ws.id !== workspaceId);
            renderWorkspaces();
            renderWorkspaceOptions();
            
            tasks.forEach(task => {
                if (task.workspaceId === workspaceId) {
                    task.workspaceId = null;
                }
            });
            
            if (currentWorkspaceFilter === workspaceId) {
                currentWorkspaceFilter = null;
                renderFilteredTasks();
                updateWorkspaceTitle(null);
            }
            
            showToast('Workspace deleted', 'success');
        } catch (error) {
            console.error('Error deleting workspace:', error);
            showToast('Failed to delete workspace', 'error');
        }
    }
}

function updateWorkspaceTitle(workspaceName) {
    if (workspaceName === 'all') {
        currentWorkspaceTitle.textContent = 'All Tasks';
        currentWorkspaceSubtitle.textContent = 'All your tasks across all workspaces';
    } else if (workspaceName === 'today') {
        currentWorkspaceTitle.textContent = 'Today\'s Tasks';
        currentWorkspaceSubtitle.textContent = 'Tasks created today';
    } else if (workspaceName === null) {
        currentWorkspaceTitle.textContent = 'My Tasks';
        currentWorkspaceSubtitle.textContent = 'Tasks without workspace';
    } else {
        currentWorkspaceTitle.textContent = workspaceName;
        currentWorkspaceSubtitle.textContent = `Tasks in ${workspaceName} workspace`;
    }
}

async function fetchTasks() {
    try {
        const res = await fetch(`${API_TASK}?userId=${currentUserId}`);
        
        if (!res.ok) throw new Error('Failed to fetch tasks');
        tasks = await res.json();
        updateStatistics();
        renderFilteredTasks();
        scheduleReminders(tasks);
    } catch (error) {
        console.error('Error fetching tasks:', error);
        showToast('Failed to load tasks', 'error');
        tasks = [];
        updateStatistics();
        renderFilteredTasks();
    }
}

function renderFilteredTasks() {
    let filteredTasks = tasks;
    
    if (currentWorkspaceFilter === 'all') {
        filteredTasks = tasks;
    } else if (currentWorkspaceFilter === 'today') {
        const today = new Date().toDateString();
        filteredTasks = tasks.filter(t => {
            const taskDate = new Date(t.createdAt).toDateString();
            return taskDate === today;
        });
    } else if (currentWorkspaceFilter) {
        filteredTasks = tasks.filter(t => t.workspaceId === currentWorkspaceFilter);
    } else {
        filteredTasks = tasks.filter(t => !t.workspaceId);
    }
    
    if (currentView === 'pending') {
        filteredTasks = filteredTasks.filter(t => !t.isCompleted);
    } else if (currentView === 'completed') {
        filteredTasks = filteredTasks.filter(t => t.isCompleted);
    }
    
    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredTasks = filteredTasks.filter(t => 
            t.title.toLowerCase().includes(query)
        );
    }
    
    renderTasks(filteredTasks);
}

function renderTasks(taskArray) {
    tasksList.innerHTML = '';
    
    if (taskArray.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        
        let message;
        if (searchQuery) {
            message = 'No tasks found matching your search.';
        } else if (currentWorkspaceFilter === 'all') {
            message = 'No tasks found across all workspaces.';
        } else if (currentWorkspaceFilter === 'today') {
            message = 'No tasks created today.';
        } else if (currentWorkspaceFilter) {
            message = 'This workspace is empty.';
        } else {
            message = 'No tasks without workspace. Create a task or select a workspace.';
        }
        
        emptyState.innerHTML = `
            <div style="text-align: center; padding: 60px 20px; color: var(--text-muted);">
                <div style="font-size: 64px; margin-bottom: 16px;">📝</div>
                <h3 style="font-size: 18px; margin-bottom: 8px; color: var(--text-secondary);">No tasks found</h3>
                <p>${message}</p>
            </div>
        `;
        tasksList.appendChild(emptyState);
        return;
    }
    
    taskArray.forEach(task => {
        const li = document.createElement('li');
        li.className = `task ${task.isCompleted ? 'completed' : ''}`;
        li.setAttribute('data-task-id', task.id);
        
        const workspace = workspaces.find(ws => ws.id === task.workspaceId);
        const reminderText = task.reminderTime ? 
            new Date(task.reminderTime).toLocaleString() : '';
        
        li.innerHTML = `
            <div class="task-left">
                <div class="task-checkbox ${task.isCompleted ? 'checked' : ''}"></div>
                <div class="task-content">
                    <div class="task-title ${task.isCompleted ? 'completed' : ''}" 
                         contenteditable="${!task.isCompleted}">${task.title}</div>
                    <div class="task-meta">
                        ${reminderText ? `
                            <div class="task-reminder">
                                <i class="fas fa-bell"></i>
                                ${reminderText}
                            </div>
                        ` : ''}
                        ${workspace ? `
                            <div class="task-workspace">
                                <i class="fas fa-folder"></i>
                                ${workspace.name}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
            <div class="task-actions">
                <button class="icon-btn reminder-btn" title="Set/Change Reminder">
                    <i class="fas fa-bell"></i>
                </button>
                <button class="icon-btn workspace-btn" title="Change/Add to Workspace">
                    <i class="fas fa-folder"></i>
                </button>
                <button class="icon-btn edit-btn" title="Edit task">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="icon-btn delete-btn" title="Delete task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        const checkbox = li.querySelector('.task-checkbox');
        const title = li.querySelector('.task-title');
        const reminderBtn = li.querySelector('.reminder-btn');
        const workspaceBtn = li.querySelector('.workspace-btn');
        const editBtn = li.querySelector('.edit-btn');
        const deleteBtn = li.querySelector('.delete-btn');
        
        checkbox.addEventListener('click', () => toggleTaskCompletion(task.id));
        
        title.addEventListener('blur', () => {
            updateTaskTitle(task.id, title.textContent);
        });
        
        title.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                title.blur();
            }
        });
        
        reminderBtn.addEventListener('click', () => setTaskReminder(task));
        workspaceBtn.addEventListener('click', () => changeTaskWorkspace(task));
        editBtn.addEventListener('click', () => {
            title.focus();
            const range = document.createRange();
            range.selectNodeContents(title);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        });
        
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
        
        tasksList.appendChild(li);
    });
}

function setTaskReminder(task) {
    const reminderTime = task.reminderTime ? 
        new Date(task.reminderTime).toISOString().slice(0, 16) : '';
    
    const currentDateTime = new Date().toISOString().slice(0, 16);
    
    const reminderHtml = `
        <div style="padding: 20px; min-width: 350px;">
            <h3 style="margin-bottom: 15px; color: var(--text-primary);">Set Reminder for "${task.title}"</h3>
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 8px; color: var(--text-secondary); font-weight: 600;">
                    <i class="fas fa-calendar"></i> Date & Time
                </label>
                <div style="display: flex; gap: 10px; align-items: center;">
                    <input type="datetime-local" id="reminder-datetime" value="${reminderTime}" 
                           min="${currentDateTime}"
                           style="flex: 1; padding: 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary); font-size: 14px;">
                    <button onclick="showDateTimePicker()" class="reminder-calendar-btn" 
                            style="padding: 12px; background: var(--primary); color: white; border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center;">
                        <i class="fas fa-calendar-alt"></i>
                    </button>
                </div>
            </div>
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button id="reminder-cancel-btn" 
                        style="padding: 10px 20px; background: var(--bg-card); color: var(--text-primary); border: 1px solid var(--border); border-radius: 6px; cursor: pointer;">
                    Cancel
                </button>
                <button id="reminder-set-btn" 
                        style="padding: 10px 20px; background: var(--primary); color: white; border: none; border-radius: 6px; cursor: pointer;">
                    Set Reminder
                </button>
            </div>
        </div>
    `;
    
    const dialog = document.createElement('div');
    dialog.className = 'custom-dialog';
    dialog.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: var(--bg-secondary);
        border: 1px solid var(--border);
        border-radius: 12px;
        z-index: 1000;
        box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        backdrop-filter: blur(10px);
    `;
    dialog.innerHTML = reminderHtml;
    
    document.body.appendChild(dialog);
    
    const setBtn = dialog.querySelector('#reminder-set-btn');
    const cancelBtn = dialog.querySelector('#reminder-cancel-btn');
    const datetimeInput = dialog.querySelector('#reminder-datetime');
    
    datetimeInput.focus();
    
    window.showDateTimePicker = function() {
        datetimeInput.showPicker();
    };
    
    setBtn.onclick = async () => {
        const newReminderTime = datetimeInput.value;
        const reminderTimeISO = newReminderTime ? new Date(newReminderTime).toISOString() : null;
        
        try {
            const res = await fetch(`${API_TASK}/${task.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reminderTime: reminderTimeISO, userId: currentUserId })
            });
            
            if (!res.ok) throw new Error('Failed to update reminder');
            
            task.reminderTime = reminderTimeISO;
            renderFilteredTasks();
            scheduleReminder(task);
            showToast('Reminder updated', 'success');
            dialog.remove();
        } catch (error) {
            console.error('Error updating reminder:', error);
            showToast('Failed to update reminder', 'error');
        }
    };
    
    cancelBtn.onclick = () => {
        dialog.remove();
    };
    
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) {
            dialog.remove();
        }
    });
    
    document.addEventListener('keydown', function closeOnEscape(e) {
        if (e.key === 'Escape') {
            dialog.remove();
            document.removeEventListener('keydown', closeOnEscape);
        }
    });
}

function changeTaskWorkspace(task) {
    const currentWorkspace = workspaces.find(ws => ws.id === task.workspaceId);
    
    const workspaceHtml = `
        <div style="padding: 20px; min-width: 300px;">
            <h3 style="margin-bottom: 15px; color: var(--text-primary);">Change Workspace for "${task.title}"</h3>
            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 8px; color: var(--text-secondary); font-weight: 600;">
                    <i class="fas fa-folder"></i> Select Workspace
                </label>
                <select id="workspace-select-dialog" 
                        style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary); font-size: 14px;">
                    <option value="">No workspace</option>
                    ${workspaces.map(ws => `
                        <option value="${ws.id}" ${task.workspaceId === ws.id ? 'selected' : ''}>${ws.name}</option>
                    `).join('')}
                </select>
            </div>
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button id="workspace-cancel-btn" 
                        style="padding: 10px 20px; background: var(--bg-card); color: var(--text-primary); border: 1px solid var(--border); border-radius: 6px; cursor: pointer;">
                    Cancel
                </button>
                <button id="workspace-set-btn" 
                        style="padding: 10px 20px; background: var(--primary); color: white; border: none; border-radius: 6px; cursor: pointer;">
                    Change Workspace
                </button>
            </div>
        </div>
    `;
    
    const dialog = document.createElement('div');
    dialog.className = 'custom-dialog';
    dialog.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: var(--bg-secondary);
        border: 1px solid var(--border);
        border-radius: 12px;
        z-index: 1000;
        box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        backdrop-filter: blur(10px);
    `;
    dialog.innerHTML = workspaceHtml;
    
    document.body.appendChild(dialog);
    
    const setBtn = dialog.querySelector('#workspace-set-btn');
    const cancelBtn = dialog.querySelector('#workspace-cancel-btn');
    const selectInput = dialog.querySelector('#workspace-select-dialog');
    
    setBtn.onclick = async () => {
        const newWorkspaceId = selectInput.value || null;
        
        try {
            const res = await fetch(`${API_TASK}/${task.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workspaceId: newWorkspaceId, userId: currentUserId })
            });
            
            if (!res.ok) throw new Error('Failed to update workspace');
            
            task.workspaceId = newWorkspaceId;
            renderFilteredTasks();
            renderWorkspaces();
            showToast('Workspace updated', 'success');
            dialog.remove();
        } catch (error) {
            console.error('Error updating workspace:', error);
            showToast('Failed to update workspace', 'error');
        }
    };
    
    cancelBtn.onclick = () => {
        dialog.remove();
    };
    
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) {
            dialog.remove();
        }
    });
}

async function toggleTaskCompletion(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    try {
        const res = await fetch(`${API_TASK}/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isCompleted: !task.isCompleted, userId: currentUserId })
        });
        
        if (!res.ok) throw new Error('Failed to update task');
        
        task.isCompleted = !task.isCompleted;
        
        if (task.isCompleted) {
            const today = new Date().toDateString();
            if (lastCompletionDate !== today) {
                completedTasksToday = 0;
                lastCompletionDate = today;
            }
            completedTasksToday++;
            saveCompletedTasksToday();
            
            const randomMsg = MOTIVATIONAL[Math.floor(Math.random() * MOTIVATIONAL.length)];
            showToast(randomMsg, 'success', 2000);
        }
        
        updateStatistics();
        renderFilteredTasks();
        
    } catch (error) {
        console.error('Error updating task:', error);
        showToast('Failed to update task', 'error');
    }
}

async function updateTaskTitle(taskId, newTitle) {
    if (!newTitle.trim()) return;
    
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.title === newTitle) return;
    
    try {
        const res = await fetch(`${API_TASK}/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: newTitle.trim(), userId: currentUserId })
        });
        
        if (!res.ok) throw new Error('Failed to update task');
        
        task.title = newTitle.trim();
        showToast('Task updated', 'success');
        
    } catch (error) {
        console.error('Error updating task:', error);
        showToast('Failed to update task', 'error');
        renderFilteredTasks();
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const res = await fetch(`${API_TASK}/${taskId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUserId })
        });
        
        if (!res.ok) throw new Error('Failed to delete task');
        
        tasks = tasks.filter(t => t.id !== taskId);
        updateStatistics();
        renderFilteredTasks();
        renderWorkspaces();
        showToast('Task deleted', 'success');
        
        cancelReminder(taskId);
        
    } catch (error) {
        console.error('Error deleting task:', error);
        showToast('Failed to delete task', 'error');
    }
}

async function createTask() {
    const title = taskInput.value.trim();
    const reminderTime = reminderInput.value;
    const workspaceId = workspaceSelect.value || null;
    
    if (!title) {
        showToast('Please enter a task title', 'warning');
        return;
    }
    
    try {
        const res = await fetch(API_TASK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                title,
                reminderTime: reminderTime ? new Date(reminderTime).toISOString() : null,
                workspaceId,
                userId: currentUserId 
            })
        });
        
        if (!res.ok) throw new Error('Failed to create task');
        
        const createdTask = await res.json();
        tasks.push(createdTask);
        
        taskInput.value = '';
        reminderInput.value = '';
        workspaceSelect.value = '';
        
        updateStatistics();
        renderFilteredTasks();
        renderWorkspaces();
        showToast('Task created successfully', 'success');
        
        if (createdTask.reminderTime) {
            scheduleReminder(createdTask);
        }
        
    } catch (error) {
        console.error('Error creating task:', error);
        showToast('Failed to create task', 'error');
    }
}

async function createWorkspace() {
    const name = wsInput.value.trim();
    
    if (!name) {
        showToast('Please enter a workspace name', 'warning');
        return;
    }
    
    try {
        const res = await fetch(API_WS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                name,
                color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
                userId: currentUserId 
            })
        });
        
        if (!res.ok) throw new Error('Failed to create workspace');
        
        const createdWorkspace = await res.json();
        workspaces.push(createdWorkspace);
        
        wsInput.value = '';
        renderWorkspaces();
        renderWorkspaceOptions();
        showToast('Workspace created successfully', 'success');
        
    } catch (error) {
        console.error('Error creating workspace:', error);
        showToast('Failed to create workspace', 'error');
    }
}

function scheduleReminders(tasks) {
    scheduledTimeouts.forEach(timeout => clearTimeout(timeout));
    scheduledTimeouts.clear();
    
    const now = new Date();
    
    tasks.forEach(task => {
        if (task.reminderTime && !task.isCompleted) {
            const reminderTime = new Date(task.reminderTime);
            if (reminderTime > now) {
                const timeout = setTimeout(() => {
                    showReminderNotification(task);
                }, reminderTime - now);
                
                scheduledTimeouts.set(task.id, timeout);
            }
        }
    });
}

function scheduleReminder(task) {
    if (!task.reminderTime || task.isCompleted) return;
    
    const reminderTime = new Date(task.reminderTime);
    const now = new Date();
    
    if (reminderTime > now) {
        const timeout = setTimeout(() => {
            showReminderNotification(task);
        }, reminderTime - now);
        
        scheduledTimeouts.set(task.id, timeout);
    }
}

function cancelReminder(taskId) {
    if (scheduledTimeouts.has(taskId)) {
        clearTimeout(scheduledTimeouts.get(taskId));
        scheduledTimeouts.delete(taskId);
    }
}

function showReminderNotification(task) {
    if (Notification.permission === 'granted') {
        new Notification('Task Reminder', {
            body: `Reminder: ${task.title}`,
            icon: '/favicon.ico',
            tag: task.id
        });
    }
    
    showToast(`Reminder: ${task.title}`, 'warning', 5000);
    scheduledTimeouts.delete(task.id);
}

function setupAppEventListeners() {
    console.log('Setting up app event listeners...');
    
    addBtn.addEventListener('click', createTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') createTask();
    });
    
    addWsBtn.addEventListener('click', createWorkspace);
    wsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') createWorkspace();
    });
    
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            currentView = e.currentTarget.getAttribute('data-view');
            document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            renderFilteredTasks();
        });
    });
    
    document.querySelectorAll('[data-workspace]').forEach(item => {
        item.addEventListener('click', (e) => {
            const workspace = e.currentTarget.getAttribute('data-workspace');
            currentWorkspaceFilter = workspace === 'all' || workspace === 'today' ? workspace : workspace;
            
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            e.currentTarget.classList.add('active');
            renderFilteredTasks();
            updateWorkspaceTitle(workspace);
        });
    });
    
    const searchInput = document.getElementById('search-tasks');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.trim();
            renderFilteredTasks();
        });
    }
    
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch(e.key) {
                case 'n':
                    e.preventDefault();
                    taskInput.focus();
                    break;
                case 'k':
                    e.preventDefault();
                    wsInput.focus();
                    break;
                case 'f':
                    e.preventDefault();
                    const searchInput = document.getElementById('search-tasks');
                    if (searchInput) searchInput.focus();
                    break;
            }
        }
    });
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

document.addEventListener('DOMContentLoaded', init);