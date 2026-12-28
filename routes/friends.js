const router = require('express').Router()
const mongoose = require('mongoose')
const User = require('../models/user')
const Friend = require('../models/friend')

const back = (res, msg) => res.redirect('/profile?msg=' + msg)

router.post('/request', async (req, res) => {
    const username = String(req.body.username || '').trim()
    const target = await User.findOne({ username })
    if (!target) return back(res, 'notfound')
    if (String(target._id) === req.user.userId) return back(res, 'self')

    const pair = [req.user.userId, String(target._id)].sort().join(':')
    try {
        await Friend.create({ from: req.user.userId, to: target._id, pair })
    } catch (err) {
        if (err.code === 11000) return back(res, 'exists')
        throw err
    }
    back(res, 'sent')
})

// only the person who received the request can accept it
router.post('/:id/accept', async (req, res) => {
    if (mongoose.isValidObjectId(req.params.id)) {
        await Friend.updateOne(
            { _id: req.params.id, to: req.user.userId, status: 'pending' },
            { status: 'accepted' }
        )
    }
    back(res, 'accepted')
})

// decline, cancel and unfriend all delete the record
router.post('/:id/remove', async (req, res) => {
    if (mongoose.isValidObjectId(req.params.id)) {
        await Friend.deleteOne({
            _id: req.params.id,
            $or: [{ from: req.user.userId }, { to: req.user.userId }]
        })
    }
    back(res, 'removed')
})

async function getFriendData(userId) {
    const links = await Friend.find({ $or: [{ from: userId }, { to: userId }] })
        .populate('from to', 'username')
    const data = { friends: [], incoming: [], outgoing: [] }

    for (const link of links) {
        if (!link.from || !link.to) continue // deleted account
        const mine = String(link.from._id) === String(userId)
        const item = { id: link._id, username: (mine ? link.to : link.from).username }
        if (link.status === 'accepted') data.friends.push(item)
        else if (mine) data.outgoing.push(item)
        else data.incoming.push(item)
    }
    return data
}

module.exports = { router, getFriendData }