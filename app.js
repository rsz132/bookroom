const SUPABASE_URL = 'https://dnxtfykpkgrczvubskhj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_VHEhWE7d8OiQwPaQ6A0BVw_RjBKgCgU';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const coverPage = document.getElementById('coverPage');
const enterCoverBtn = document.getElementById('enterCoverBtn');
const menuPage = document.getElementById('menuPage');
const createBtn = document.getElementById('createBtn');
const joinBtn = document.getElementById('joinBtn');
const soloBtn = document.getElementById('soloBtn');
const roomView = document.getElementById('roomView');
const soloView = document.getElementById('soloView');
const roomCode = document.getElementById('roomCode');
const chatBox = document.getElementById('chatBox');
const msgInput = document.getElementById('msgInput');
const sendBtn = document.getElementById('sendBtn');
const fileInput = document.getElementById('fileInput');
const reader = document.getElementById('reader');
const presenceBox = document.getElementById('presenceBox');
const shelfSpot = document.getElementById('shelfSpot');
const seatSpot = document.getElementById('seatSpot');
const clockSpot = document.getElementById('clockSpot');
const readerArea = document.getElementById('readerArea');
const timerArea = document.getElementById('timerArea');
const pixelRoom = document.getElementById('pixelRoom');
const backToRoom = document.getElementById('backToRoom');
const backFromTimer = document.getElementById('backFromTimer');
const timerDisplay = document.getElementById('timerDisplay');
const startTimerBtn = document.getElementById('startTimerBtn');
const resetTimerBtn = document.getElementById('resetTimerBtn');
const exitRoomBtn = document.getElementById('exitRoomBtn');
const exitSoloBtn = document.getElementById('exitSoloBtn');
const soloFileInput = document.getElementById('soloFileInput');
const soloReader = document.getElementById('soloReader');
const soloTimerDisplay = document.getElementById('soloTimerDisplay');
const soloStartTimerBtn = document.getElementById('soloStartTimerBtn');
const soloResetTimerBtn = document.getElementById('soloResetTimerBtn');

let currentRoom = '';
const myUserId = 'user-' + Math.random().toString(36).slice(2, 8);
let myNickname = '';
let myBookName = '';
let readingSince = null;
let myStatus = 'idle';

let timerInterval = null;
let timerRemaining = 25 * 60;
let timerRunning = false;

let soloTimerInterval = null;
let soloTimerRemaining = 25 * 60;
let soloTimerRunning = false;

let presenceRefreshTimer = null;

const STORAGE_KEY = 'bookroom_progress';

function saveProgress() {
  if (!myBookName) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    bookName: myBookName,
    scrollTop: reader.scrollTop,
    updatedAt: Date.now()
  }));
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.bookName) myBookName = data.bookName;
  } catch (e) {}
}

reader.addEventListener('scroll', saveProgress, { passive: true });

enterCoverBtn.onclick = () => {
  coverPage.classList.add('hidden');
  menuPage.classList.remove('hidden');
};

async function enterRoom(code) {
  const inputName = prompt('给自己取个名字吧（随便取）：', myNickname || '');
  myNickname = (inputName || '').trim() || ('书友' + myUserId.slice(-4).toUpperCase());

  loadProgress();

  currentRoom = code;
  menuPage.classList.add('hidden');
  roomView.classList.remove('hidden');
  roomCode.textContent = code;

  if (myBookName) {
    myStatus = 'reading';
    readingSince = new Date().toISOString();
  }

  loadMessages();
  subscribeMessages();
  updatePresence();
  subscribePresence();
}

function exitRoom() {
  currentRoom = '';
  roomView.classList.add('hidden');
  pixelRoom.classList.remove('hidden');
  readerArea.classList.add('hidden');
  timerArea.classList.add('hidden');
  menuPage.classList.add('hidden');
  coverPage.classList.remove('hidden');
  clearInterval(timerInterval);
  timerRunning = false;
  startTimerBtn.textContent = '开始';
  timerRemaining = 25 * 60;
  updateTimerDisplay();
  myStatus = 'idle';
  updatePresence();
}

exitRoomBtn.onclick = exitRoom;

async function loadMessages() {
  const { data } = await supabaseClient
    .from('messages')
    .select('*')
    .eq('room_code', currentRoom)
    .order('created_at', { ascending: true });

  chatBox.innerHTML = '';
  if (data) data.forEach(appendMessage);
}

function subscribeMessages() {
  supabaseClient
    .channel('room-' + currentRoom)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_code=eq.${currentRoom}` },
      payload => appendMessage(payload.new)
    )
    .subscribe();
}

function appendMessage(msg) {
  const div = document.createElement('div');
  const isMe = msg.sender === myUserId;
  div.className = isMe ? 'msg me' : 'msg other';

  if (isMe) {
    div.textContent = msg.content;
  } else {
    const senderName = msg.sender_name || ('书友' + String(msg.sender).slice(-4).toUpperCase());
    div.textContent = `${senderName}：${msg.content}`;
  }

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

createBtn.onclick = () => {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  enterRoom(code);
};

joinBtn.onclick = () => {
  const code = prompt('输入房间码');
  if (code) enterRoom(code.toUpperCase());
};

soloBtn.onclick = () => {
  menuPage.classList.add('hidden');
  soloView.classList.remove('hidden');
};

exitSoloBtn.onclick = () => {
  soloView.classList.add('hidden');
  menuPage.classList.add('hidden');
  coverPage.classList.remove('hidden');
  clearInterval(soloTimerInterval);
  soloTimerRunning = false;
  soloStartTimerBtn.textContent = '开始';
  soloTimerRemaining = 25 * 60;
  updateSoloTimerDisplay();
};

async function sendMessage() {
  const text = msgInput.value.trim();
  if (!text) return;
  await supabaseClient.from('messages').insert({
    room_code: currentRoom,
    content: text,
    sender: myUserId,
    sender_name: myNickname
  });
  msgInput.value = '';
}

sendBtn.onclick = sendMessage;
msgInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendMessage();
});

shelfSpot.onclick = () => {
  fileInput.click();
};

seatSpot.onclick = () => {
  if (!myBookName) {
    alert('先去书架选一本 TXT 小说吧~');
    return;
  }
  pixelRoom.classList.add('hidden');
  timerArea.classList.add('hidden');
  readerArea.classList.remove('hidden');
  myStatus = 'reading';
  updatePresence();
};

clockSpot.onclick = () => {
  pixelRoom.classList.add('hidden');
  readerArea.classList.add('hidden');
  timerArea.classList.remove('hidden');
  myStatus = timerRunning ? 'timer' : 'idle';
  updatePresence();
};

backToRoom.onclick = () => {
  saveProgress();
  readerArea.classList.add('hidden');
  pixelRoom.classList.remove('hidden');
  myStatus = 'idle';
  updatePresence();
};

backFromTimer.onclick = () => {
  timerArea.classList.add('hidden');
  pixelRoom.classList.remove('hidden');
  if (!timerRunning) myStatus = 'idle';
  updatePresence();
};

function decodeText(bytes) {
  let text = '';
  let badCount = 0;

  try {
    text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    badCount = (text.match(/\uFFFD/g) || []).length;
  } catch (err) {
    text = '';
    badCount = 1;
  }

  const sampleLen = Math.min(text.length, 2000);
  const weirdCount = (text.slice(0, sampleLen).match(/[ÃÂéêëìíîïñòóôõöøùúûüýþÿÐð]/g) || []).length;

  if (badCount > 0 || weirdCount > 3) {
    try {
      text = new TextDecoder('gb18030').decode(bytes);
    } catch (err) {}
  }

  return text;
}

fileInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  myBookName = file.name;
  readingSince = new Date().toISOString();

  const bufferReader = new FileReader();
  bufferReader.onload = ev => {
    const bytes = new Uint8Array(ev.target.result);
    const text = decodeText(bytes);

    reader.textContent = text;
    reader.scrollTop = 0;
    pixelRoom.classList.add('hidden');
    timerArea.classList.add('hidden');
    readerArea.classList.remove('hidden');
    myStatus = 'reading';
    saveProgress();
    updatePresence();
  };
  bufferReader.readAsArrayBuffer(file);
});

function updateTimerDisplay() {
  const m = Math.floor(timerRemaining / 60);
  const s = timerRemaining % 60;
  timerDisplay.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

startTimerBtn.onclick = () => {
  if (timerRunning) {
    clearInterval(timerInterval);
    timerRunning = false;
    startTimerBtn.textContent = '继续';
    myStatus = 'idle';
    updatePresence();
    return;
  }
  timerRunning = true;
  myStatus = 'timer';
  startTimerBtn.textContent = '暂停';
  updatePresence();
  timerInterval = setInterval(() => {
    if (timerRemaining > 0) {
      timerRemaining--;
      updateTimerDisplay();
    } else {
      clearInterval(timerInterval);
      timerRunning = false;
      myStatus = 'idle';
      startTimerBtn.textContent = '开始';
      alert('番茄钟时间到！');
      updatePresence();
    }
  }, 1000);
};

resetTimerBtn.onclick = () => {
  clearInterval(timerInterval);
  timerRunning = false;
  timerRemaining = 25 * 60;
  startTimerBtn.textContent = '开始';
  myStatus = 'idle';
  updateTimerDisplay();
  updatePresence();
};

updateTimerDisplay();

function updateSoloTimerDisplay() {
  const m = Math.floor(soloTimerRemaining / 60);
  const s = soloTimerRemaining % 60;
  soloTimerDisplay.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

soloStartTimerBtn.onclick = () => {
  if (soloTimerRunning) {
    clearInterval(soloTimerInterval);
    soloTimerRunning = false;
    soloStartTimerBtn.textContent = '继续';
    return;
  }
  soloTimerRunning = true;
  soloStartTimerBtn.textContent = '暂停';
  soloTimerInterval = setInterval(() => {
    if (soloTimerRemaining > 0) {
      soloTimerRemaining--;
      updateSoloTimerDisplay();
    } else {
      clearInterval(soloTimerInterval);
      soloTimerRunning = false;
      soloStartTimerBtn.textContent = '开始';
      alert('番茄钟时间到！');
    }
  }, 1000);
};

soloResetTimerBtn.onclick = () => {
  clearInterval(soloTimerInterval);
  soloTimerRunning = false;
  soloTimerRemaining = 25 * 60;
  soloStartTimerBtn.textContent = '开始';
  updateSoloTimerDisplay();
};

soloFileInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const bufferReader = new FileReader();
  bufferReader.onload = ev => {
    const bytes = new Uint8Array(ev.target.result);
    const text = decodeText(bytes);
    soloReader.textContent = text;
    soloReader.scrollTop = 0;
  };
  bufferReader.readAsArrayBuffer(file);
});

updateSoloTimerDisplay();

async function updatePresence() {
  if (!currentRoom) return;
  await supabaseClient.from('presence').upsert({
    room_code: currentRoom,
    user_id: myUserId,
    nickname: myNickname,
    book_name: myBookName || '未选择',
    reading_since: readingSince || new Date().toISOString(),
    status: myStatus
  });
}

function schedulePresenceRefresh() {
  clearTimeout(presenceRefreshTimer);
  presenceRefreshTimer = setTimeout(() => {
    refreshPresence();
  }, 300);
}

function subscribePresence() {
  supabaseClient
    .channel('presence-' + currentRoom)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'presence', filter: `room_code=eq.${currentRoom}` },
      () => schedulePresenceRefresh()
    )
    .subscribe();

  refreshPresence();
}

async function refreshPresence() {
  if (!currentRoom) return;
  const { data } = await supabaseClient
    .from('presence')
    .select('*')
    .eq('room_code', currentRoom);

  if (!data || data.length === 0) {
    presenceBox.textContent = '等待对方加入…';
    return;
  }

  const others = data.filter(p => p.user_id !== myUserId);
  if (others.length === 0) {
    presenceBox.textContent = '等待对方加入…';
    return;
  }

  presenceBox.textContent = others.map(p => {
    const mins = p.reading_since ? Math.max(0, Math.floor((Date.now() - new Date(p.reading_since).getTime()) / 60000)) : 0;
    const statusText = p.status === 'timer' ? ' · 正在番茄钟' : (p.status === 'reading' ? ' · 正在阅读' : '');
    return `${p.nickname || '对方'}：${p.book_name}，已读 ${mins} 分钟${statusText}`;
  }).join(' | ');
}

setInterval(() => {
  if (currentRoom) schedulePresenceRefresh();
}, 60000);

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    document.documentElement.style.setProperty('--vh', window.visualViewport.height * 0.01 + 'px');
  });
}