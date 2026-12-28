const mongoose = require('mongoose')
const Friend = require('./models/friend')
const Message = require('./models/message')

module.exports = function setupChat(io, verifyToken) {
    // only logged-in users can connect (same cookie as the website)
    io.use((socket, next) => {
        const user = verifyToken(socket.request)
        if (!user) return next(new Error('Not logged in'))
        socket.userId = user.userId
        next()
    })

    io.on('connection', (socket) => {
        socket.join('user:' + socket.userId) // all of this user's tabs

        socket.on('dm', async (data) => {
            try {
                const chatId = String(data?.chatId || '')
                const text = String(data?.text || '').trim()
                if (!text || text.length > 2000 || !mongoose.isValidObjectId(chatId)) return

                // checked on every message, so unfriending stops the chat
                const link = await Friend.findOne({
                    _id: chatId,
                    status: 'accepted',
                    $or: [{ from: socket.userId }, { to: socket.userId }]
                })
                if (!link) return

                const msg = await Message.create({ chat: link.pair, from: socket.userId, text })
                io.to(['user:' + link.from, 'user:' + link.to]).emit('dm', {
                    chatId,
                    from: socket.userId,
                    text: msg.text,
                    time: msg.createdAt
                })
            } catch (err) {
                console.log(err)
            }
        })
    })
}