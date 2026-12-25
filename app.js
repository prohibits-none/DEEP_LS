require('dotenv').config();

const express = require('express')
const app = express()
const usermodel = require('./models/user')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const JWT_SECRET = process.env.JWT_SECRET 
const JWT_MAX_AGE = 7 * 24 * 60 * 60 * 1000

const path = require('path');

app.use('/qr-library', express.static(
    path.join(__dirname, 'node_modules/qrcode/build')
));

app.set('view engine','ejs')
app.use(express.urlencoded({extended:true}))

// Google Tag Manager
app.use((req, res, next) => {
    const originalSend = res.send;

    res.send = function (body) {
        if (
            typeof body === 'string' &&
            body.includes('</head>') &&
            body.includes('<body') &&
            !body.includes('GTM-PDXFDR29')
        ) {
            // Add GTM script inside <head>
            body = body.replace(
                '</head>',
                `
                <script>
                    (function(w,d,s,l,i){
                        w[l]=w[l]||[];
                        w[l].push({'gtm.start': new Date().getTime(),event:'gtm.js'});
                        var f=d.getElementsByTagName(s)[0],
                        j=d.createElement(s),
                        dl=l!='dataLayer'?'&l='+l:'';
                        j.async=true;
                        j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
                        f.parentNode.insertBefore(j,f);
                    })(window,document,'script','dataLayer','GTM-PDXFDR29');
                </script>
                </head>
                `
            );

            // Add GTM fallback immediately after <body>
            body = body.replace(
                /<body([^>]*)>/i,
                `$&<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PDXFDR29"
                height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`
            );
        }

        return originalSend.call(this, body);
    };

    next();
});

function getToken(req){
    const cookieHeader = req.headers.cookie
    if(!cookieHeader) return null

    const tokenCookie = cookieHeader.split(';').find(cookie => cookie.trim().startsWith('token='))
    if(!tokenCookie) return null

    return decodeURIComponent(tokenCookie.trim().slice('token='.length))
}

function verifyToken(req){
    const token = getToken(req)
    if(!token) return null

    try{
        return jwt.verify(token, JWT_SECRET)
    }catch(error){
        return null
    }
}

function setAuthCookie(res, user){
    const token = jwt.sign(
        { userId: user._id, email: user.email },
        JWT_SECRET,
        { expiresIn:'7d' }
    )

    res.cookie('token', token, {
        httpOnly:true,
        maxAge:JWT_MAX_AGE,
        sameSite:'lax'
    })
}

function requireAuth(req,res,next){
    const user = verifyToken(req)
    if(!user){
        res.clearCookie('token')
        return res.redirect('/login')
    }

    req.user = user
    next()
}

app.get('/',(req,res)=>{
    if(verifyToken(req)){
        return res.redirect('/profile')
    }

    res.render('home')
})

app.get('/signup',(req,res)=>{
    res.render('signup')
})

app.post('/signup', async (req,res)=>{
    let hashedPassword = await bcrypt.hash(req.body.password, 10)

    let user = await usermodel.create({
        username:req.body.name,
        email:req.body.email,
        password:hashedPassword
    })

    setAuthCookie(res, user)
    res.redirect('/profile')
})

app.get('/profile', requireAuth, async (req, res) => {
    const user = await usermodel.findById(req.user.userId)

    if (!user) {
        res.clearCookie('token')
        return res.redirect('/login')
    }

    res.render('profile', { user })
})

app.get('/login',(req,res)=>{
    res.render("login")
})

app.post('/login', async (req,res)=>{
    let user = await usermodel.findOne({
        email:req.body.email
    })

    if(!user){
        return res.redirect("/login/?notification=on")
    }

    let isMatch = await bcrypt.compare(req.body.password, user.password)

    if(isMatch){
        setAuthCookie(res, user)
        return res.redirect('/profile')
    }

    res.redirect('/login/?notification=on')
})

app.get('/logout',(req,res)=>{
    res.clearCookie('token')
    res.redirect('/?logout=on')
})

app.get('/gamehub',requireAuth,(req,res)=>{
    res.render('gamehub')
})

app.get('/gamehub/snake',(req,res)=>{
    res.render('games/snake')
})

app.get('/gamehub/tetris',(req,res)=>{
    res.render('games/tetris')
})

app.get('/gamehub/pong',(req,res)=>{
    res.render('games/ping-pong')
})

app.get('/gamehub/breakout',(req,res)=>{
    res.render('games/breakout')
})

app.get('/gamehub/space-invaders',(req,res)=>{
    res.render('games/space-invaders')
})

app.get('/gamehub/asteroids',(req,res)=>{
    res.render('games/asteroids')
})

app.get('/gamehub/flappy-bird',(req,res)=>{
    res.render('games/flappy-bird')
})

app.get('/gamehub/2048',(req,res)=>{
    res.render('games/2048')
})

app.get('/gamehub/minesweeper',(req,res)=>{
    res.render('games/minesweeper')
})

app.get('/gamehub/sudoku',(req,res)=>{
    res.render('games/sudoku')
})

app.get('/gamehub/memory-match',(req,res)=>{
    res.render('games/memory-match')
})

app.get('/gamehub/connect-four',(req,res)=>{
    res.render('games/connect-four')
})

app.get('/gamehub/connect-four',(req,res)=>{
    res.render('games/connect-four')
})

app.get('/gamehub/tic-tac-toe',(req,res)=>{
    res.render('games/tic-tac-toe')
})

app.get('/gamehub/hangman',(req,res)=>{
    res.render('games/hangman')
})

app.get('/gamehub/word-search',(req,res)=>{
    res.render('games/word-search')
})

app.get('/gamehub/maze-runner',(req,res)=>{
    res.render('games/maze-runner')
})

app.get('/gamehub/platformer',(req,res)=>{
    res.render('games/platformer')
})

app.get('/gamehub/racing',(req,res)=>{
    res.render('games/racing')
})

app.get('/gamehub/basketball',(req,res)=>{
    res.render('games/basketball')
})

app.get('/gamehub/chess',(req,res)=>{
    res.render('games/chess')
})

app.get('/toolshub',(req,res)=>{
    res.render('toolshub')
})

app.get('/toolshub/calculator',(req,res)=>{
    res.render('tools/calculator')
})

app.get('/toolshub/unit-converter',(req,res)=>{
    res.render('tools/unit-converter')
})

app.get('/toolshub/password-generator',(req,res)=>{
    res.render('tools/password-generator')
})

app.get('/toolshub/qr-generator',(req,res)=>{
    res.render('tools/qr-generator')
})

app.get('/toolshub/text-tools',(req,res)=>{
    res.render('tools/text-tools')
})

app.get('/toolshub/color-picker',(req,res)=>{
    res.render('tools/color-picker')
})

app.get('/toolshub/timer',(req,res)=>{
    res.render('tools/timer')
})

app.get('/toolshub/date-calculator',(req,res)=>{
    res.render('tools/date-calculator')
})

app.get('/toolshub/json-formatter',(req,res)=>{
    res.render('tools/json-formatter')
})

app.get('/toolshub/base64-encoder',(req,res)=>{
    res.render('tools/base64-encoder')
})

app.get('/toolshub/image-tools',(req,res)=>{
    res.render('tools/image-tools')
})


const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server started on port ${PORT}`);
});