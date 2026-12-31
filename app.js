const SUPABASE_URL = 'https://dnxtfykpkgrczvubskhj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_VHEhWE7d8OiQwPaQ6A0BVw_RjBKgCgU';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const createBtn = document.getElementById('createBtn');
const joinBtn = document.getElementById('joinBtn');
const roomView = document.getElementById('roomView');
const roomCode = document.getElementById('roomCode');
const chatBox = document.getElementById('chatBox');
const msgInput = document.getElementById('msgInput');
const sendBtn = document.getElementById('sendBtn');
const buttons = document.getElementById('menuButtons');

let currentRoom = '';

function enterRoom(code) {
  currentRoom = code;
  buttons.classList.add('hidden');
  roomView.classList.remove('hidden');
  roomCode.textContent = code;
  loadMessages();
  subscribeMessages();
}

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
  div.className = 'msg other';
  div.textContent = msg.content;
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

async function sendMessage() {
  const text = msgInput.value.trim();
  if (!text) return;
  await supabaseClient.from('messages').insert({
    room_code: currentRoom,
    content: text,
    sender: 'me'
  });
  msgInput.value = '';
}

sendBtn.onclick = sendMessage;
msgInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendMessage();
});
