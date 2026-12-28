const router = require('express').Router()
const mongoose = require('mongoose')
const Friend = require('../models/friend')
const Message = require('../models/message')
const { getFriendData } = require('./friends')

router.get('/', async (req, res) => {
    const { friends } = await getFriendData(req.user.userId)
    res.render('chat', { friends, active: null, messages: [], me: req.user.userId })
})

router.get('/:id', async (req, res) => {
    const { id } = req.params
    const link = mongoose.isValidObjectId(id) && await Friend.findOne({
        _id: id,
        status: 'accepted',
        $or: [{ from: req.user.userId }, { to: req.user.userId }]
    })
    if (!link) return res.redirect('/chat')

    const { friends } = await getFriendData(req.user.userId)
    const active = friends.find(f => String(f.id) === id)
    if (!active) return res.redirect('/chat')

    const latest = await Message.find({ chat: link.pair }).sort({ createdAt: -1 }).limit(50)
    res.render('chat', { friends, active, messages: latest.reverse(), me: req.user.userId })
})

module.exports = router