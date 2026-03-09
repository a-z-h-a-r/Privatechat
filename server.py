from flask import Flask, render_template, request
from flask_socketio import SocketIO, emit
import eventlet

eventlet.monkey_patch()

app = Flask(__name__)
app.config['SECRET_KEY'] = 'replace-with-secure-key'
socketio = SocketIO(app, cors_allowed_origins='*', async_mode='eventlet')

# Simple in-memory map: username -> sid
users = {}


@app.route('/')
def index():
    return render_template('index.html')


@socketio.on('connect')
def handle_connect():
    print('Client connected', request.sid)


@socketio.on('register')
def handle_register(data):
    username = data.get('username')
    if not username:
        emit('register_response', {'success': False, 'error': 'Username required'})
        return
    # save/replace existing mapping
    users[username] = request.sid
    emit('register_response', {'success': True, 'users': list(users.keys())})
    socketio.emit('user_list', list(users.keys()))


@socketio.on('disconnect')
def handle_disconnect():
    sid = request.sid
    name = None
    for u, s in list(users.items()):
        if s == sid:
            name = u
            del users[u]
            break
    if name:
        socketio.emit('user_list', list(users.keys()))
    print('Client disconnected', sid)


@socketio.on('private_message')
def handle_private_message(data):
    to = data.get('to')
    msg = data.get('message')
    frm = data.get('from')
    if not to or not msg or not frm:
        emit('message_sent', {'success': False, 'error': 'Invalid payload'})
        return
    sid = users.get(to)
    if sid:
        socketio.emit('new_private_message', {'from': frm, 'message': msg}, room=sid)
        emit('message_sent', {'success': True})
    else:
        emit('message_sent', {'success': False, 'error': 'User offline'})


if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000)
