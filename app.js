const createBtn = document.getElementById('createBtn');
const joinBtn = document.getElementById('joinBtn');
const roomView = document.getElementById('roomView');
const roomCode = document.getElementById('roomCode');
const chatBox = document.getElementById('chatBox');
const msgInput = document.getElementById('msgInput');
const sendBtn = document.getElementById('sendBtn');
const buttons = document.querySelector('.buttons');

function enterRoom(code) {
  buttons.classList.add('hidden');
  roomView.classList.remove('hidden');
  roomCode.textContent = code;
}

createBtn.onclick = () => {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  enterRoom(code);
};

joinBtn.onclick = () => {
  const code = prompt('输入房间码');
  if (code) enterRoom(code.toUpperCase());
};

function sendMessage() {
  const text = msgInput.value.trim();
  if (!text) return;
  const div = document.createElement('div');
  div.className = 'msg me';
  div.textContent = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  msgInput.value = '';
}

sendBtn.onclick = sendMessage;
msgInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') sendMessage();
});