const mongoose = require('mongoose')
const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }

const friendSchema = new mongoose.Schema({
    from: userRef,
    to: userRef,
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
    pair: { type: String, required: true, unique: true } // blocks duplicates both ways
})

module.exports = mongoose.model('Friend', friendSchema)